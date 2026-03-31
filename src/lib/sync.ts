"use server";

import * as pierre from "./pierre/client";
import * as db from "./db/queries";
import { format } from "date-fns";

export async function syncAll() {
  const results = {
    accounts: 0,
    transactions: 0,
    balance: false,
    errors: [] as string[],
  };

  // Sync accounts
  try {
    const accounts = await pierre.getAccounts();
    for (const a of accounts) {
      db.upsertAccount({
        account_id: a.id,
        provider_code: a.name,
        account_name: a.customName || a.name,
        account_type: a.type,
        account_subtype: a.subtype,
        balance: parseFloat(a.balance),
        currency_code: a.currencyCode,
        marketing_name: a.marketingName ?? "",
        extra_data: JSON.stringify({
          bankData: a.bankData,
          creditData: a.creditData,
        }),
      });
      results.accounts++;
    }
    db.logSync("accounts", "success", results.accounts);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    results.errors.push(`Accounts sync failed: ${msg}`);
    db.logSync("accounts", "error", 0, msg);
  }

  // Sync transactions in yearly chunks (up to 5 years back)
  try {
    const now = new Date();
    const YEARS_BACK = 5;

    for (let i = 0; i < YEARS_BACK; i++) {
      const chunkEnd = i === 0
        ? format(now, "yyyy-MM-dd")
        : format(new Date(now.getFullYear() - i, 11, 31), "yyyy-MM-dd");
      const chunkStart = format(new Date(now.getFullYear() - i, 0, 1), "yyyy-MM-dd");

      const transactions = await pierre.getTransactions({
        startDate: chunkStart,
        endDate: chunkEnd,
      });

      for (const tx of transactions) {
        db.upsertTransaction({
          id: tx.id,
          description: tx.description,
          category: tx.category,
          currency_code: tx.currency_code,
          amount: parseFloat(tx.amount),
          balance: 0,
          date: tx.date.slice(0, 10),
          type: tx.type,
          status: tx.status,
          account_name: tx.account_name,
          account_type: tx.account_type,
          account_subtype: tx.account_subtype,
          account_marketing_name: tx.item_bank_name ?? "",
        });
        results.transactions++;
      }
    }
    db.logSync("transactions", "success", results.transactions);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    results.errors.push(`Transactions sync failed: ${msg}`);
    db.logSync("transactions", "error", 0, msg);
  }

  // Sync balance snapshot
  try {
    const balance = await pierre.getBalance();
    const today = format(new Date(), "yyyy-MM-dd");
    db.upsertBalanceHistory(
      today,
      balance.total_balance,
      JSON.stringify(balance.accounts)
    );
    results.balance = true;
    db.logSync("balance", "success", 1);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    results.errors.push(`Balance sync failed: ${msg}`);
    db.logSync("balance", "error", 0, msg);
  }

  return results;
}

export async function triggerPierreSync() {
  return pierre.triggerManualSync();
}
