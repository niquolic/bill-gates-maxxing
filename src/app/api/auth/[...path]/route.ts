import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = auth.handler();

export const GET = handlers.GET;
export const PUT = handlers.PUT;
export const DELETE = handlers.DELETE;
export const PATCH = handlers.PATCH;

export async function POST(request: NextRequest) {
  if (new URL(request.url).pathname.endsWith("/sign-up/email")) {
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
    if (!ownerEmail) {
      return NextResponse.json({ error: "Owner account is not configured." }, { status: 503 });
    }

    let requestedEmail = "";
    try {
      const body = await request.clone().json() as { email?: string };
      requestedEmail = body.email?.trim().toLowerCase() ?? "";
    } catch {
      return NextResponse.json({ error: "Invalid sign-up request." }, { status: 400 });
    }

    if (requestedEmail !== ownerEmail) {
      return NextResponse.json({ error: "This is a private instance. Sign-up is restricted to its owner." }, { status: 403 });
    }
  }

  return handlers.POST(request);
}
