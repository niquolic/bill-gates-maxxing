import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { enableBanking } from "@/lib/banking/enable-banking";
import { encryptSecret } from "@/lib/encryption";
import { getOwnerSession } from "@/lib/auth/owner";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const owner = await getOwnerSession();
    if (!owner) return NextResponse.redirect(new URL("/auth/sign-in", request.url));

    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    if (!code || !state) {
      return NextResponse.json({ error: "The bank callback is missing its code or state." }, { status: 400 });
    }

    const stateHash = createHash("sha256").update(state).digest("hex");
    const pending = await prisma.pendingBankAuthorization.findUnique({ where: { stateHash } });
    if (!pending || pending.expiresAt <= new Date()) {
      return NextResponse.json({ error: "This bank authorization has expired or was already used. Please try again." }, { status: 400 });
    }

    const consumed = await prisma.pendingBankAuthorization.deleteMany({
      where: { id: pending.id, stateHash, expiresAt: { gt: new Date() } },
    });
    if (consumed.count !== 1) {
      return NextResponse.json({ error: "This bank authorization has already been used." }, { status: 409 });
    }

    const session = await enableBanking.completeAuthorization(code);
    const user = await prisma.user.upsert({
      where: { email: owner.email },
      update: { name: owner.name || undefined },
      create: { email: owner.email, name: owner.name || "Owner" },
    });

    const connection = await prisma.bankConnection.create({
      data: {
        userId: user.id,
        provider: "ENABLE_BANKING",
        providerConnectionId: session.session_id,
        institutionName: pending.institutionName,
        status: "ACTIVE",
        encryptedAccessToken: encryptSecret(session.session_id),
        consentExpiresAt: session.access?.valid_until ? new Date(session.access.valid_until) : null,
        lastSyncedAt: new Date(),
      },
    });

    for (const bankAccount of session.accounts ?? []) {
      const account = await prisma.financialAccount.create({
        data: {
          userId: user.id,
          connectionId: connection.id,
          providerAccountId: bankAccount.uid,
          institutionName: pending.institutionName,
          name: bankAccount.name || bankAccount.details || "Compte bancaire",
          type: bankAccount.cash_account_type || "UNKNOWN",
          currency: bankAccount.currency || "EUR",
        },
      });

      const balances = await enableBanking.getBalances(bankAccount.uid);
      const currentBalance = balances.balances?.find((balance) =>
        ["CLBD", "ITBD", "ITAV"].includes(balance.balance_type),
      ) ?? balances.balances?.[0];
      if (currentBalance) {
        await prisma.balanceSnapshot.create({
          data: {
            userId: user.id,
            accountId: account.id,
            amount: currentBalance.balance_amount.amount,
            currency: currentBalance.balance_amount.currency,
            observedAt: currentBalance.reference_date ? new Date(currentBalance.reference_date) : new Date(),
          },
        });
      }
    }

    return NextResponse.redirect(new URL("/?bank=connected", request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to complete bank authorization.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
