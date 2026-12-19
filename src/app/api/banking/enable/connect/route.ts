import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { enableBanking } from "@/lib/banking/enable-banking";
import { prisma } from "@/lib/prisma";
import { assertLocalSingleUserMode } from "@/lib/single-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertLocalSingleUserMode(request);

    const body = await request.json() as { institution?: { name?: string; country?: string } };
    const requestedInstitution = body.institution;

    if (!requestedInstitution?.name || !requestedInstitution.country) {
      return NextResponse.json({ error: "A valid institution is required." }, { status: 400 });
    }

    const country = requestedInstitution.country.toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) {
      return NextResponse.json({ error: "Invalid institution country." }, { status: 400 });
    }

    // Never trust institution metadata supplied by the browser. Resolve it against the provider catalogue.
    const catalogue = await enableBanking.listAspsps(country, "personal");
    const institution = catalogue.aspsps.find((candidate) =>
      candidate.name === requestedInstitution.name &&
      candidate.country === country &&
      candidate.psu_types?.includes("personal"),
    );

    if (!institution) {
      return NextResponse.json({
        error: "This institution is not available for personal account-information access in the current Enable Banking environment.",
      }, { status: 400 });
    }

    const redirectUrl = process.env.ENABLE_BANKING_REDIRECT_URL;
    if (!redirectUrl) {
      return NextResponse.json({ error: "ENABLE_BANKING_REDIRECT_URL is not configured." }, { status: 503 });
    }

    const state = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.pendingBankAuthorization.create({
      data: {
        stateHash: createHash("sha256").update(state).digest("hex"),
        institutionName: institution.name,
        country: institution.country,
        expiresAt,
      },
    });

    try {
      const maximumConsentValidity = institution.maximum_consent_validity;
      const requestedValiditySeconds = 90 * 24 * 60 * 60;
      const validitySeconds = maximumConsentValidity
        ? Math.min(requestedValiditySeconds, maximumConsentValidity)
        : requestedValiditySeconds;

      const authorization = await enableBanking.startAuthorization({
        institution,
        redirectUrl,
        state,
        validUntil: new Date(Date.now() + validitySeconds * 1000).toISOString(),
      });

      return NextResponse.json({
        authorizationUrl: authorization.url,
      }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      await prisma.pendingBankAuthorization.deleteMany({
        where: { stateHash: createHash("sha256").update(state).digest("hex") },
      });
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start bank authorization.";
    const status = message.includes("local development server") ? 403 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
