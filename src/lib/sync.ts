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
        account_id: a.accountId,
        provider_code: a.providerCode,
        account_name: a.accountName,
        account_type: a.accountType,
        account_subtype: a.accountSubtype,
        balance: a.accountBalance,
        currency_code: a.accountCurrencyCode,
        marketing_name: a.accountMarketingName,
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

  // Sync transactions (last 6 months)
  try {
    const endDate = format(new Date(), "yyyy-MM-dd");
    const startDate = format(
      new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
      "yyyy-MM-dd"
    );
    const transactions = await pierre.getTransactions({ startDate, endDate });
    for (const tx of transactions) {
      db.upsertTransaction({
        id: tx.id,
        description: tx.description,
        category: tx.category,
        currency_code: tx.currency_code,
        amount: tx.amount,
        balance: tx.balance,
        date: tx.date,
        type: tx.type,
        status: tx.status,
        account_name: tx.account_name,
        account_type: tx.account_type,
        account_subtype: tx.account_subtype,
        account_marketing_name: tx.account_marketing_name,
      });
      results.transactions++;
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
      balance.totalBalance,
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
