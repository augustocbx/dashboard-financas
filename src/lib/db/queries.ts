import { getDb } from "./schema";

// ── Accounts ──

export function upsertAccount(account: {
  account_id: string;
  provider_code: string;
  account_name: string;
  account_type: string;
  account_subtype: string;
  balance: number;
  currency_code: string;
  marketing_name: string;
  extra_data?: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO accounts (account_id, provider_code, account_name, account_type, account_subtype, balance, currency_code, marketing_name, extra_data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(account_id) DO UPDATE SET
       provider_code = excluded.provider_code,
       account_name = excluded.account_name,
       account_type = excluded.account_type,
       account_subtype = excluded.account_subtype,
       balance = excluded.balance,
       currency_code = excluded.currency_code,
       marketing_name = excluded.marketing_name,
       extra_data = excluded.extra_data,
       updated_at = datetime('now')`
  ).run(
    account.account_id,
    account.provider_code,
    account.account_name,
    account.account_type,
    account.account_subtype,
    account.balance,
    account.currency_code,
    account.marketing_name,
    account.extra_data ?? null
  );
}

export function getAllAccounts() {
  return getDb()
    .prepare("SELECT * FROM accounts ORDER BY account_type, account_name")
    .all() as Array<{
    account_id: string;
    provider_code: string;
    account_name: string;
    account_type: string;
    account_subtype: string;
    balance: number;
    currency_code: string;
    marketing_name: string;
    extra_data: string | null;
    updated_at: string;
  }>;
}

export function getAccountsByType(type: string) {
  return getDb()
    .prepare("SELECT * FROM accounts WHERE account_type = ? ORDER BY account_name")
    .all(type) as ReturnType<typeof getAllAccounts>;
}

// ── Transactions ──

export function upsertTransaction(tx: {
  id: string;
  description: string;
  category: string;
  currency_code: string;
  amount: number;
  balance: number;
  date: string;
  type: string;
  status: string;
  account_name: string;
  account_type: string;
  account_subtype: string;
  account_marketing_name: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO transactions (id, description, category, currency_code, amount, balance, date, type, status, account_name, account_type, account_subtype, account_marketing_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       description = excluded.description,
       category = excluded.category,
       amount = excluded.amount,
       balance = excluded.balance,
       status = excluded.status`
  ).run(
    tx.id,
    tx.description,
    tx.category,
    tx.currency_code,
    tx.amount,
    tx.balance,
    tx.date,
    tx.type,
    tx.status,
    tx.account_name,
    tx.account_type,
    tx.account_subtype,
    tx.account_marketing_name
  );
}

export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  category?: string;
  accountName?: string;
  type?: string;
  excludeCategories?: string[];
  limit?: number;
  offset?: number;
}

export function getTransactions(filters: TransactionFilters = {}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.startDate) {
    conditions.push("date >= ?");
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push("date <= ?");
    params.push(filters.endDate);
  }
  if (filters.category) {
    conditions.push("category = ?");
    params.push(filters.category);
  }
  if (filters.accountName) {
    conditions.push("account_name = ?");
    params.push(filters.accountName);
  }
  if (filters.type) {
    conditions.push("type = ?");
    params.push(filters.type);
  }
  if (filters.excludeCategories && filters.excludeCategories.length > 0) {
    const placeholders = filters.excludeCategories.map(() => "?").join(", ");
    conditions.push(`category NOT IN (${placeholders})`);
    params.push(...filters.excludeCategories);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  const rows = getDb()
    .prepare(
      `SELECT * FROM transactions ${where} ORDER BY date DESC, id LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  const countRow = getDb()
    .prepare(`SELECT COUNT(*) as total FROM transactions ${where}`)
    .get(...params) as { total: number };

  return { transactions: rows as TransactionRow[], total: countRow.total };
}

export type TransactionRow = {
  id: string;
  description: string;
  category: string;
  currency_code: string;
  amount: number;
  balance: number;
  date: string;
  type: string;
  status: string;
  account_name: string;
  account_type: string;
  account_subtype: string;
  account_marketing_name: string;
  created_at: string;
};

export function getCategories(): string[] {
  const rows = getDb()
    .prepare(
      "SELECT DISTINCT category FROM transactions WHERE category IS NOT NULL ORDER BY category"
    )
    .all() as Array<{ category: string }>;
  return rows.map((r) => r.category);
}

export function getAccountNames(): string[] {
  const rows = getDb()
    .prepare(
      "SELECT DISTINCT account_name FROM transactions WHERE account_name IS NOT NULL ORDER BY account_name"
    )
    .all() as Array<{ account_name: string }>;
  return rows.map((r) => r.account_name);
}

// ── Excluded Categories ──

export function getExcludedCategories(): string[] {
  const rows = getDb()
    .prepare("SELECT category FROM excluded_categories ORDER BY category")
    .all() as Array<{ category: string }>;
  return rows.map((r) => r.category);
}

export function addExcludedCategory(category: string) {
  getDb()
    .prepare("INSERT OR IGNORE INTO excluded_categories (category) VALUES (?)")
    .run(category);
}

export function removeExcludedCategory(category: string) {
  getDb()
    .prepare("DELETE FROM excluded_categories WHERE category = ?")
    .run(category);
}

// ── Investment Categories ──

export function getInvestmentCategories(): string[] {
  const rows = getDb()
    .prepare("SELECT category FROM investment_categories ORDER BY category")
    .all() as Array<{ category: string }>;
  return rows.map((r) => r.category);
}

export function getTotalInvested(): number {
  const cats = getInvestmentCategories();
  if (cats.length === 0) return 0;
  const placeholders = cats.map(() => "?").join(", ");

  // Net invested = total applications (DEBIT to investment categories)
  // minus redemptions (CREDIT from investment categories)
  const row = getDb()
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'DEBIT' THEN ABS(amount) ELSE 0 END), 0) as applied,
         COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) as redeemed
       FROM transactions
       WHERE category IN (${placeholders})`
    )
    .get(...cats) as { applied: number; redeemed: number };

  return Math.max(0, row.applied - row.redeemed);
}

export function getInvestmentBreakdown() {
  const cats = getInvestmentCategories();
  if (cats.length === 0) return [];
  const placeholders = cats.map(() => "?").join(", ");

  const rows = getDb()
    .prepare(
      `SELECT category,
        COALESCE(SUM(CASE WHEN type = 'DEBIT' THEN ABS(amount) ELSE 0 END), 0) as applied,
        COALESCE(SUM(CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END), 0) as redeemed
       FROM transactions
       WHERE category IN (${placeholders})
       GROUP BY category
       ORDER BY applied DESC`
    )
    .all(...cats) as Array<{ category: string; applied: number; redeemed: number }>;

  return rows.map((r) => ({
    category: r.category,
    applied: r.applied,
    redeemed: r.redeemed,
    balance: r.applied - r.redeemed,
  }));
}

// ── Aggregations ──

function expenseCategoryFilter(): { sql: string; params: string[] } {
  const excluded = getExcludedCategories();
  if (excluded.length === 0) return { sql: "1=1", params: [] };
  const placeholders = excluded.map(() => "?").join(", ");
  return { sql: `category NOT IN (${placeholders})`, params: excluded };
}

export function getExpensesByCategory(startDate?: string, endDate?: string) {
  const ecf = expenseCategoryFilter();
  const conditions = ["type = 'DEBIT'", ecf.sql];
  const params: string[] = [...ecf.params];

  if (startDate) {
    conditions.push("date >= ?");
    params.push(startDate);
  }
  if (endDate) {
    conditions.push("date <= ?");
    params.push(endDate);
  }

  return getDb()
    .prepare(
      `SELECT category, SUM(ABS(amount)) as total, COUNT(*) as count
       FROM transactions
       WHERE ${conditions.join(" AND ")}
       GROUP BY category
       ORDER BY total DESC`
    )
    .all(...params) as Array<{ category: string; total: number; count: number }>;
}

export function getMonthlyTotals(months = 12) {
  const ecf = expenseCategoryFilter();
  return getDb()
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(CASE WHEN type = 'CREDIT' AND ${ecf.sql} THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'DEBIT' AND ${ecf.sql} THEN ABS(amount) ELSE 0 END) as expenses
       FROM transactions
       WHERE date >= date('now', ?)
       GROUP BY month
       ORDER BY month`
    )
    .all(...ecf.params, ...ecf.params, `-${months} months`) as Array<{
    month: string;
    income: number;
    expenses: number;
  }>;
}

export function getTotalExpenses(startDate?: string, endDate?: string): number {
  const ecf = expenseCategoryFilter();
  const conditions = ["type = 'DEBIT'", ecf.sql];
  const params: string[] = [...ecf.params];

  if (startDate) {
    conditions.push("date >= ?");
    params.push(startDate);
  }
  if (endDate) {
    conditions.push("date <= ?");
    params.push(endDate);
  }

  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(ABS(amount)), 0) as total FROM transactions WHERE ${conditions.join(" AND ")}`
    )
    .get(...params) as { total: number };

  return row.total;
}

export function getTotalIncome(startDate?: string, endDate?: string): number {
  const ecf = expenseCategoryFilter();
  const conditions = ["type = 'CREDIT'", ecf.sql];
  const params: string[] = [...ecf.params];

  if (startDate) {
    conditions.push("date >= ?");
    params.push(startDate);
  }
  if (endDate) {
    conditions.push("date <= ?");
    params.push(endDate);
  }

  const row = getDb()
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE ${conditions.join(" AND ")}`
    )
    .get(...params) as { total: number };

  return row.total;
}

// ── Balance History ──

export function upsertBalanceHistory(date: string, totalBalance: number, snapshotData?: string) {
  getDb()
    .prepare(
      `INSERT INTO balance_history (date, total_balance, snapshot_data)
       VALUES (?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET total_balance = excluded.total_balance, snapshot_data = excluded.snapshot_data`
    )
    .run(date, totalBalance, snapshotData ?? null);
}

export function getBalanceHistory(months = 12) {
  // Build balance history from current balance + monthly net flows
  // This reconstructs past balances by working backwards from today
  const accounts = getAllAccounts();
  const currentBalance = accounts
    .filter((a) => a.account_type === "BANK")
    .reduce((sum, a) => sum + a.balance, 0);

  const monthlyFlows = getDb()
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(amount) as net_flow
       FROM transactions
       WHERE account_type = 'BANK'
         AND date >= date('now', ?)
       GROUP BY month
       ORDER BY month DESC`
    )
    .all(`-${months} months`) as Array<{ month: string; net_flow: number }>;

  if (monthlyFlows.length === 0) return [];

  // Work backwards from current balance
  const history: Array<{ date: string; total_balance: number }> = [];
  let balance = currentBalance;

  for (const flow of monthlyFlows) {
    history.unshift({
      date: `${flow.month}-01`,
      total_balance: Math.round(balance * 100) / 100,
    });
    balance -= flow.net_flow;
  }

  return history;
}

// ── Sync Log ──

export function logSync(syncType: string, status: string, recordsSynced: number, errorMessage?: string) {
  getDb()
    .prepare(
      `INSERT INTO sync_log (sync_type, status, records_synced, error_message, completed_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    )
    .run(syncType, status, recordsSynced, errorMessage ?? null);
}

export function getLastSync() {
  return getDb()
    .prepare(
      "SELECT * FROM sync_log WHERE status = 'success' ORDER BY completed_at DESC LIMIT 1"
    )
    .get() as { id: number; sync_type: string; status: string; records_synced: number; completed_at: string } | undefined;
}
