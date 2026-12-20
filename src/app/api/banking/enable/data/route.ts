import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth/owner";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const owner = await getOwnerSession();
    if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { email: owner.email },
      include: {
        connections: {
          where: { provider: "ENABLE_BANKING", status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            institutionName: true,
            status: true,
            lastSyncedAt: true,
            consentExpiresAt: true,
            createdAt: true,
          },
        },
        accounts: {
          include: {
            balances: { orderBy: { observedAt: "desc" }, take: 1 },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ connections: [], accounts: [], transactions: [] }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { account: { select: { name: true, institutionName: true } } },
      orderBy: [{ bookingDate: "desc" }, { createdAt: "desc" }],
      take: 100,
    });

    return NextResponse.json({
      connections: user.connections,
      accounts: user.accounts.map((account) => ({
        id: account.id,
        connectionId: account.connectionId,
        bank: account.institutionName,
        name: account.name,
        type: account.type,
        currency: account.currency,
        balance: account.balances[0] ? Number(account.balances[0].amount) : null,
        balanceObservedAt: account.balances[0]?.observedAt ?? null,
      })),
      transactions: transactions.map((transaction) => ({
        id: transaction.id,
        accountId: transaction.accountId,
        accountName: transaction.account.name,
        bank: transaction.account.institutionName,
        date: transaction.bookingDate,
        label: transaction.label,
        amount: Number(transaction.amount),
        currency: transaction.currency,
        category: transaction.category,
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load your financial data." }, { status: 500 });
  }
}
