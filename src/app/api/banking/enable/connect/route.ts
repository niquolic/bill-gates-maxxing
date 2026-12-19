import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { enableBanking, type Aspsp } from "@/lib/banking/enable-banking";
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

    // Temporary bootstrap: durable one-time state validation and callback persistence
    // are intentionally the next step; do not use this endpoint with real accounts yet.
    const state = randomBytes(32).toString("base64url");
    const validUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const authorization = await enableBanking.startAuthorization({
      institution,
      redirectUrl,
      state,
      validUntil,
    });

    return NextResponse.json({
      authorizationUrl: authorization.url,
      authorizationId: authorization.authorization_id,
      state,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start bank authorization.";
    const status = message.includes("local development server") ? 403 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
