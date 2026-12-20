import { NextResponse } from "next/server";
import { decryptSecret } from "@/lib/encryption";
import { enableBanking } from "@/lib/banking/enable-banking";
import { prisma } from "@/lib/prisma";
import { getOwnerSession } from "@/lib/auth/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const owner = await getOwnerSession();
    if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const localUser = await prisma.user.findUnique({ where: { email: owner.email } });
    if (!localUser) return NextResponse.json({ error: "No linked bank accounts found." }, { status: 404 });

    const connections = await prisma.bankConnection.findMany({
      where: { userId: localUser.id, provider: "ENABLE_BANKING", status: "ACTIVE" },
      include: { accounts: true },
    });

    let imported = 0;
    const since = new Date();
    since.setDate(since.getDate() - 90);
    const dateFrom = since.toISOString().slice(0, 10);

    for (const connection of connections) {
      if (!connection.encryptedAccessToken) continue;
      const sessionId = decryptSecret(connection.encryptedAccessToken);
      await enableBanking.getSession(sessionId);

      for (const account of connection.accounts) {
        const response = await enableBanking.getTransactions(account.providerAccountId!, dateFrom);
        for (const transaction of response.transactions ?? []) {
          const providerId = transaction.transaction_id || transaction.entry_reference;
          const amountText = transaction.transaction_amount?.amount;
          const currency = transaction.transaction_amount?.currency || account.currency;
          const bookingDate = transaction.booking_date || transaction.value_date;
          if (!providerId || !amountText || !bookingDate) continue;

          const unsignedAmount = Math.abs(Number(amountText));
          if (!Number.isFinite(unsignedAmount)) continue;
          const amount = transaction.credit_debit_indicator === "DBIT" ? -unsignedAmount : unsignedAmount;
          const label = transaction.remittance_information?.join(" ") ||
            transaction.creditor?.name || transaction.debtor?.name || "Opération bancaire";

          await prisma.transaction.upsert({
            where: { accountId_providerTransactionId: { accountId: account.id, providerTransactionId: providerId } },
            update: {
              bookingDate: new Date(bookingDate),
              valueDate: transaction.value_date ? new Date(transaction.value_date) : null,
              label, amount, currency,
            },
            create: {
              userId: account.userId, accountId: account.id, providerTransactionId: providerId,
              bookingDate: new Date(bookingDate),
              valueDate: transaction.value_date ? new Date(transaction.value_date) : null,
              label, amount, currency,
            },
          });
          imported += 1;
        }

        const balances = await enableBanking.getBalances(account.providerAccountId!);
        const currentBalance = balances.balances?.find((balance) =>
          ["CLBD", "ITBD", "ITAV"].includes(balance.balance_type),
        ) ?? balances.balances?.[0];
        if (currentBalance) {
          await prisma.balanceSnapshot.create({
            data: {
              userId: account.userId, accountId: account.id,
              amount: currentBalance.balance_amount.amount,
              currency: currentBalance.balance_amount.currency,
              observedAt: currentBalance.reference_date ? new Date(currentBalance.reference_date) : new Date(),
            },
          });
        }
      }

      await prisma.bankConnection.update({
        where: { id: connection.id },
        data: { lastSyncedAt: new Date() },
      });
    }

    return NextResponse.json({ syncedConnections: connections.length, importedTransactions: imported }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to synchronize bank accounts.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
