import "server-only";

import { auth } from "@/lib/auth/server";

export async function getOwnerSession() {
  const { data, error } = await auth.getSession();
  if (error || !data?.user) return null;

  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!ownerEmail || data.user.email.toLowerCase() !== ownerEmail) return null;

  return data.user;
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof Error && error.message === "Unauthorized";
}
