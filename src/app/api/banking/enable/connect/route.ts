import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { enableBanking, type Aspsp } from "@/lib/banking/enable-banking";
import { prisma } from "@/lib/prisma";
import { assertLocalSingleUserMode } from "@/lib/single-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    assertLocalSingleUserMode(request);

    const body = await request.json() as { institution?: Aspsp };
    const institution = body.institution;

    if (!institution?.name || !institution.country) {
      return NextResponse.json({ error: "A valid institution is required." }, { status: 400 });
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
      const authorization = await enableBanking.startAuthorization({
        institution,
        redirectUrl,
        state,
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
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
