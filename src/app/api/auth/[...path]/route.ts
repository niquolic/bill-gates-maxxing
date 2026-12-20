import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = auth.handler();

export const GET = handlers.GET;
export const PUT = handlers.PUT;
export const DELETE = handlers.DELETE;
export const PATCH = handlers.PATCH;

type AuthRouteContext = { params: Promise<{ path: string[] }> };

export async function POST(request: NextRequest, context: AuthRouteContext) {
  if (new URL(request.url).pathname.endsWith("/sign-up/email")) {
    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
    const expectedToken = process.env.OWNER_SIGNUP_TOKEN;
    if (!ownerEmail || !expectedToken) {
      return NextResponse.json({ error: "Owner sign-up is not configured." }, { status: 503 });
    }

    let body: { email?: string; signupToken?: string; password?: string; name?: string };
    try {
      body = await request.clone().json();
    } catch {
      return NextResponse.json({ error: "Invalid sign-up request." }, { status: 400 });
    }

    const requestedEmail = body.email?.trim().toLowerCase() ?? "";
    const providedToken = body.signupToken ?? "";
    const expected = Buffer.from(expectedToken);
    const provided = Buffer.from(providedToken);
    const validToken = expected.length === provided.length && timingSafeEqual(expected, provided);

    if (requestedEmail !== ownerEmail || !validToken) {
      return NextResponse.json({ error: "This private sign-up link is invalid." }, { status: 403 });
    }

    const headers = new Headers(request.headers);
    headers.delete("content-length");
    headers.set("content-type", "application/json");
    request = new NextRequest(request.url, {
      method: "POST",
      headers,
      body: JSON.stringify({ email: body.email, password: body.password, name: body.name }),
    });
  }

  return handlers.POST(request, context);
}
