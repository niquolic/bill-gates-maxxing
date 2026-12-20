import { NextRequest, NextResponse } from "next/server";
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
  const pathname = new URL(request.url).pathname;
  if (pathname.includes("/sign-up/")) {
    return NextResponse.json(
      { error: "Sign-up is disabled. Contact the owner if you need access." },
      { status: 403 },
    );
  }

  return handlers.POST(request, context);
}
