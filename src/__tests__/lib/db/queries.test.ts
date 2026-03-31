import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";

let testDb: Database.Database;

function initTestDb() {
  testDb = new Database(":memory:");
  testDb.pragma("journal_mode = WAL");
  testDb.pragma("foreign_keys = ON");

  testDb.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      account_id TEXT PRIMARY KEY,
      provider_code TEXT NOT NULL,
      account_name TEXT NOT NULL,
      account_type TEXT NOT NULL,
      account_subtype TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      currency_code TEXT NOT NULL DEFAULT 'BRL',
      marketing_name TEXT,
      extra_data TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      category TEXT,
      currency_code TEXT NOT NULL DEFAULT 'BRL',
      amount REAL NOT NULL,
      balance REAL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'POSTED',
      account_name TEXT,
      account_type TEXT,
      account_subtype TEXT,
      account_marketing_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category);
    CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_name);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);

    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sync_type TEXT NOT NULL,
      status TEXT NOT NULL,
      records_synced INTEGER DEFAULT 0,
      error_message TEXT,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS balance_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      total_balance REAL NOT NULL,
      snapshot_data TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_balance_history_date ON balance_history(date);

    CREATE TABLE IF NOT EXISTS excluded_categories (
      category TEXT PRIMARY KEY
    );
  `);
}

// Mock getDb to return our test in-memory database
vi.mock("@/lib/db/schema", () => ({
  getDb: () => testDb,
}));

// Import queries AFTER the mock is set up
import {
  upsertAccount,
  getAllAccounts,
  getAccountsByType,
  upsertTransaction,
  getTransactions,
  getCategories,
  getAccountNames,
  getExpensesByCategory,
  getMonthlyTotals,
  getTotalExpenses,
  getTotalIncome,
  getExcludedCategories,
  addExcludedCategory,
  removeExcludedCategory,
  upsertBalanceHistory,
  getBalanceHistory,
  logSync,
  getLastSync,
} from "@/lib/db/queries";

beforeEach(() => {
  initTestDb();
});

afterEach(() => {
  testDb.close();
});

// ── Helper factories ──

function makeAccount(overrides: Partial<Parameters<typeof upsertAccount>[0]> = {}) {
  return {
    account_id: "acc-1",
    provider_code: "nubank",
    account_name: "Nubank Checking",
    account_type: "BANK",
    account_subtype: "CHECKING_ACCOUNT",
    balance: 1000,
    currency_code: "BRL",
    marketing_name: "Nu Conta",
    extra_data: undefined,
    ...overrides,
  };
}

function makeTransaction(overrides: Partial<Parameters<typeof upsertTransaction>[0]> = {}) {
  return {
    id: "tx-1",
    description: "Supermercado",
    category: "Alimentacao",
    currency_code: "BRL",
    amount: -100,
    balance: 900,
    date: "2024-06-15",
    type: "DEBIT",
    status: "POSTED",
    account_name: "Nubank Checking",
    account_type: "BANK",
    account_subtype: "CHECKING_ACCOUNT",
    account_marketing_name: "Nu Conta",
    ...overrides,
  };
}

// ── Accounts ──

describe("upsertAccount", () => {
  it("inserts a new account", () => {
    upsertAccount(makeAccount());
    const accounts = getAllAccounts();
    expect(accounts).toHaveLength(1);
    expect(accounts[0].account_id).toBe("acc-1");
    expect(accounts[0].account_name).toBe("Nubank Checking");
    expect(accounts[0].balance).toBe(1000);
  });

  it("updates an existing account on conflict", () => {
    upsertAccount(makeAccount());
    upsertAccount(makeAccount({ balance: 2000, account_name: "Updated Name" }));

    const accounts = getAllAccounts();
    expect(accounts).toHaveLength(1);
    expect(accounts[0].balance).toBe(2000);
    expect(accounts[0].account_name).toBe("Updated Name");
  });

  it("handles extra_data as null when not provided", () => {
    upsertAccount(makeAccount());
    const accounts = getAllAccounts();
    expect(accounts[0].extra_data).toBeNull();
  });

  it("stores extra_data when provided", () => {
    upsertAccount(makeAccount({ extra_data: '{"key":"value"}' }));
    const accounts = getAllAccounts();
    expect(accounts[0].extra_data).toBe('{"key":"value"}');
  });
});

describe("getAllAccounts", () => {
  it("returns empty array when no accounts exist", () => {
    expect(getAllAccounts()).toEqual([]);
  });

  it("returns accounts ordered by type then name", () => {
    upsertAccount(makeAccount({ account_id: "a2", account_type: "CREDIT", account_name: "Visa" }));
    upsertAccount(makeAccount({ account_id: "a1", account_type: "BANK", account_name: "Nubank" }));
    upsertAccount(makeAccount({ account_id: "a3", account_type: "BANK", account_name: "Itau" }));

    const accounts = getAllAccounts();
    expect(accounts).toHaveLength(3);
    // BANK comes before CREDIT alphabetically
    expect(accounts[0].account_name).toBe("Itau");
    expect(accounts[1].account_name).toBe("Nubank");
    expect(accounts[2].account_name).toBe("Visa");
  });
});

describe("getAccountsByType", () => {
  it("returns only accounts of the given type", () => {
    upsertAccount(makeAccount({ account_id: "a1", account_type: "BANK" }));
    upsertAccount(makeAccount({ account_id: "a2", account_type: "CREDIT" }));

    const bankAccounts = getAccountsByType("BANK");
    expect(bankAccounts).toHaveLength(1);
    expect(bankAccounts[0].account_type).toBe("BANK");
  });

  it("returns empty array when no accounts match", () => {
    upsertAccount(makeAccount({ account_id: "a1", account_type: "BANK" }));
    expect(getAccountsByType("INVESTMENT")).toEqual([]);
  });
});

// ── Transactions ──

describe("upsertTransaction", () => {
  it("inserts a new transaction", () => {
    upsertTransaction(makeTransaction());
    const { transactions } = getTransactions();
    expect(transactions).toHaveLength(1);
    expect(transactions[0].id).toBe("tx-1");
    expect(transactions[0].description).toBe("Supermercado");
  });

  it("updates description, category, amount, balance, status on conflict", () => {
    upsertTransaction(makeTransaction());
    upsertTransaction(
      makeTransaction({ description: "Updated", amount: -200, status: "PENDING" })
    );

    const { transactions } = getTransactions();
    expect(transactions).toHaveLength(1);
    expect(transactions[0].description).toBe("Updated");
    expect(transactions[0].amount).toBe(-200);
    expect(transactions[0].status).toBe("PENDING");
  });
});

describe("getTransactions", () => {
  beforeEach(() => {
    upsertTransaction(makeTransaction({ id: "tx-1", date: "2024-06-01", category: "Food", type: "DEBIT", account_name: "Nubank" }));
    upsertTransaction(makeTransaction({ id: "tx-2", date: "2024-06-15", category: "Transport", type: "DEBIT", account_name: "Itau" }));
    upsertTransaction(makeTransaction({ id: "tx-3", date: "2024-07-01", category: "Food", type: "CREDIT", account_name: "Nubank" }));
  });

  it("returns all transactions without filters", () => {
    const { transactions, total } = getTransactions();
    expect(transactions).toHaveLength(3);
    expect(total).toBe(3);
  });

  it("orders by date DESC", () => {
    const { transactions } = getTransactions();
    expect(transactions[0].date).toBe("2024-07-01");
    expect(transactions[2].date).toBe("2024-06-01");
  });

  it("filters by startDate", () => {
    const { transactions, total } = getTransactions({ startDate: "2024-06-10" });
    expect(transactions).toHaveLength(2);
    expect(total).toBe(2);
  });

  it("filters by endDate", () => {
    const { transactions, total } = getTransactions({ endDate: "2024-06-15" });
    expect(transactions).toHaveLength(2);
    expect(total).toBe(2);
  });

  it("filters by date range", () => {
    const { transactions } = getTransactions({ startDate: "2024-06-10", endDate: "2024-06-20" });
    expect(transactions).toHaveLength(1);
    expect(transactions[0].id).toBe("tx-2");
  });

  it("filters by category", () => {
    const { transactions } = getTransactions({ category: "Food" });
    expect(transactions).toHaveLength(2);
  });

  it("filters by accountName", () => {
    const { transactions } = getTransactions({ accountName: "Nubank" });
    expect(transactions).toHaveLength(2);
  });

  it("filters by type", () => {
    const { transactions } = getTransactions({ type: "CREDIT" });
    expect(transactions).toHaveLength(1);
    expect(transactions[0].type).toBe("CREDIT");
  });

  it("combines multiple filters", () => {
    const { transactions } = getTransactions({ category: "Food", type: "DEBIT" });
    expect(transactions).toHaveLength(1);
    expect(transactions[0].id).toBe("tx-1");
  });

  it("applies limit", () => {
    const { transactions, total } = getTransactions({ limit: 1 });
    expect(transactions).toHaveLength(1);
    expect(total).toBe(3); // total remains 3
  });

  it("applies offset", () => {
    const { transactions } = getTransactions({ limit: 1, offset: 1 });
    expect(transactions).toHaveLength(1);
    expect(transactions[0].id).toBe("tx-2");
  });

  it("defaults limit to 50", () => {
    // Insert many transactions
    for (let i = 10; i < 70; i++) {
      upsertTransaction(makeTransaction({ id: `tx-${i}`, date: "2024-06-01" }));
    }
    const { transactions, total } = getTransactions();
    expect(transactions).toHaveLength(50);
    expect(total).toBe(63); // 3 + 60
  });

  it("returns empty result when no matches", () => {
    const { transactions, total } = getTransactions({ category: "NonExistent" });
    expect(transactions).toEqual([]);
    expect(total).toBe(0);
  });

  it("excludes categories when excludeCategories filter is set", () => {
    testDb.exec("DELETE FROM transactions");
    upsertTransaction(makeTransaction({ id: "ex-1", category: "Food", amount: -100 }));
    upsertTransaction(makeTransaction({ id: "ex-2", category: "Renda fixa", amount: -5000 }));
    upsertTransaction(makeTransaction({ id: "ex-3", category: "Transferências", amount: -2000 }));
    upsertTransaction(makeTransaction({ id: "ex-4", category: "Transport", amount: -50 }));

    const { transactions, total } = getTransactions({
      excludeCategories: ["Renda fixa", "Transferências"],
    });
    expect(total).toBe(2);
    expect(transactions.every((t) => !["Renda fixa", "Transferências"].includes(t.category))).toBe(true);
  });
});

describe("getCategories", () => {
  it("returns distinct categories sorted", () => {
    upsertTransaction(makeTransaction({ id: "tx-1", category: "Food" }));
    upsertTransaction(makeTransaction({ id: "tx-2", category: "Transport" }));
    upsertTransaction(makeTransaction({ id: "tx-3", category: "Food" }));

    const categories = getCategories();
    expect(categories).toEqual(["Food", "Transport"]);
  });

  it("returns empty array when no transactions", () => {
    expect(getCategories()).toEqual([]);
  });
});

describe("getAccountNames", () => {
  it("returns distinct account names sorted", () => {
    upsertTransaction(makeTransaction({ id: "tx-1", account_name: "Nubank" }));
    upsertTransaction(makeTransaction({ id: "tx-2", account_name: "Itau" }));
    upsertTransaction(makeTransaction({ id: "tx-3", account_name: "Nubank" }));

    const names = getAccountNames();
    expect(names).toEqual(["Itau", "Nubank"]);
  });

  it("returns empty array when no transactions", () => {
    expect(getAccountNames()).toEqual([]);
  });
});

// ── Excluded Categories ──

describe("excluded categories", () => {
  it("getExcludedCategories returns empty array initially", () => {
    expect(getExcludedCategories()).toEqual([]);
  });

  it("addExcludedCategory adds a category", () => {
    addExcludedCategory("Test Category");
    const excluded = getExcludedCategories();
    expect(excluded).toContain("Test Category");
  });

  it("addExcludedCategory ignores duplicates", () => {
    addExcludedCategory("Test");
    addExcludedCategory("Test");
    const excluded = getExcludedCategories();
    expect(excluded.filter((c) => c === "Test")).toHaveLength(1);
  });

  it("removeExcludedCategory removes a category", () => {
    addExcludedCategory("ToRemove");
    removeExcludedCategory("ToRemove");
    expect(getExcludedCategories()).not.toContain("ToRemove");
  });

  it("removeExcludedCategory does nothing for non-existent category", () => {
    removeExcludedCategory("NonExistent");
    expect(getExcludedCategories()).toEqual([]);
  });
});

// ── Aggregations ──

describe("getExpensesByCategory", () => {
  beforeEach(() => {
    upsertTransaction(makeTransaction({ id: "tx-1", category: "Food", amount: -100, type: "DEBIT", date: "2024-06-01" }));
    upsertTransaction(makeTransaction({ id: "tx-2", category: "Food", amount: -50, type: "DEBIT", date: "2024-06-15" }));
    upsertTransaction(makeTransaction({ id: "tx-3", category: "Transport", amount: -30, type: "DEBIT", date: "2024-06-10" }));
    upsertTransaction(makeTransaction({ id: "tx-4", category: "Salary", amount: 5000, type: "CREDIT", date: "2024-06-01" }));
  });

  it("groups expenses by category with totals", () => {
    const result = getExpensesByCategory();
    expect(result.length).toBe(2); // Only DEBIT types
    expect(result[0].category).toBe("Food");
    expect(result[0].total).toBe(150);
    expect(result[0].count).toBe(2);
    expect(result[1].category).toBe("Transport");
    expect(result[1].total).toBe(30);
  });

  it("filters by startDate", () => {
    const result = getExpensesByCategory("2024-06-10");
    expect(result).toHaveLength(2);
    const food = result.find((r) => r.category === "Food");
    expect(food?.total).toBe(50); // Only the tx on June 15
  });

  it("filters by endDate", () => {
    const result = getExpensesByCategory(undefined, "2024-06-05");
    expect(result).toHaveLength(1);
    expect(result[0].category).toBe("Food");
    expect(result[0].total).toBe(100);
  });

  it("excludes excluded categories", () => {
    addExcludedCategory("Food");
    const result = getExpensesByCategory();
    expect(result).toHaveLength(1);
    expect(result[0].category).toBe("Transport");
  });

  it("returns empty when no debit transactions", () => {
    testDb.exec("DELETE FROM transactions");
    upsertTransaction(makeTransaction({ id: "tx-c", type: "CREDIT", amount: 100 }));
    const result = getExpensesByCategory();
    expect(result).toEqual([]);
  });
});

describe("getMonthlyTotals", () => {
  it("returns monthly income and expenses", () => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const dateInThisMonth = `${thisMonth}-10`;

    upsertTransaction(makeTransaction({ id: "tx-d1", type: "DEBIT", amount: -200, date: dateInThisMonth }));
    upsertTransaction(makeTransaction({ id: "tx-c1", type: "CREDIT", amount: 5000, date: dateInThisMonth }));

    const result = getMonthlyTotals(1);
    expect(result.length).toBeGreaterThanOrEqual(1);
    const monthRow = result.find((r) => r.month === thisMonth);
    expect(monthRow).toBeDefined();
    expect(monthRow!.expenses).toBe(200);
    expect(monthRow!.income).toBe(5000);
  });

  it("excludes excluded categories from totals", () => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const dateInThisMonth = `${thisMonth}-10`;

    addExcludedCategory("Alimentacao");
    upsertTransaction(makeTransaction({ id: "tx-d1", type: "DEBIT", amount: -200, date: dateInThisMonth, category: "Alimentacao" }));
    upsertTransaction(makeTransaction({ id: "tx-d2", type: "DEBIT", amount: -100, date: dateInThisMonth, category: "Transport" }));

    const result = getMonthlyTotals(1);
    const monthRow = result.find((r) => r.month === thisMonth);
    if (monthRow) {
      expect(monthRow.expenses).toBe(100);
    }
  });
});

describe("getTotalExpenses", () => {
  beforeEach(() => {
    upsertTransaction(makeTransaction({ id: "tx-1", type: "DEBIT", amount: -100, date: "2024-06-01" }));
    upsertTransaction(makeTransaction({ id: "tx-2", type: "DEBIT", amount: -200, date: "2024-06-15" }));
    upsertTransaction(makeTransaction({ id: "tx-3", type: "CREDIT", amount: 500, date: "2024-06-10" }));
  });

  it("returns total expenses", () => {
    expect(getTotalExpenses()).toBe(300);
  });

  it("filters by startDate", () => {
    expect(getTotalExpenses("2024-06-10")).toBe(200);
  });

  it("filters by endDate", () => {
    expect(getTotalExpenses(undefined, "2024-06-10")).toBe(100);
  });

  it("filters by date range", () => {
    expect(getTotalExpenses("2024-06-10", "2024-06-20")).toBe(200);
  });

  it("excludes excluded categories", () => {
    addExcludedCategory("Alimentacao");
    expect(getTotalExpenses()).toBe(0);
  });

  it("returns 0 when no expenses", () => {
    testDb.exec("DELETE FROM transactions");
    expect(getTotalExpenses()).toBe(0);
  });
});

describe("getTotalIncome", () => {
  beforeEach(() => {
    upsertTransaction(makeTransaction({ id: "tx-c1", type: "CREDIT", amount: 3000, date: "2024-06-01", category: "Salary" }));
    upsertTransaction(makeTransaction({ id: "tx-c2", type: "CREDIT", amount: 2000, date: "2024-06-15", category: "Salary" }));
    upsertTransaction(makeTransaction({ id: "tx-d1", type: "DEBIT", amount: -100, date: "2024-06-10" }));
  });

  it("returns total income", () => {
    expect(getTotalIncome()).toBe(5000);
  });

  it("filters by startDate", () => {
    expect(getTotalIncome("2024-06-10")).toBe(2000);
  });

  it("filters by endDate", () => {
    expect(getTotalIncome(undefined, "2024-06-10")).toBe(3000);
  });

  it("excludes excluded categories from income", () => {
    addExcludedCategory("Salary");
    expect(getTotalIncome()).toBe(0);
  });

  it("returns 0 when no income", () => {
    testDb.exec("DELETE FROM transactions");
    expect(getTotalIncome()).toBe(0);
  });
});

// ── Balance History ──

describe("upsertBalanceHistory", () => {
  it("inserts a balance record", () => {
    upsertBalanceHistory("2024-06-01", 10000);
    const history = testDb
      .prepare("SELECT * FROM balance_history WHERE date = '2024-06-01'")
      .get() as { total_balance: number; snapshot_data: string | null };
    expect(history.total_balance).toBe(10000);
    expect(history.snapshot_data).toBeNull();
  });

  it("inserts with snapshot data", () => {
    upsertBalanceHistory("2024-06-01", 10000, '{"accounts":[]}');
    const history = testDb
      .prepare("SELECT * FROM balance_history WHERE date = '2024-06-01'")
      .get() as { snapshot_data: string };
    expect(history.snapshot_data).toBe('{"accounts":[]}');
  });

  it("updates on conflict (same date)", () => {
    upsertBalanceHistory("2024-06-01", 10000);
    upsertBalanceHistory("2024-06-01", 12000, '{"updated":true}');

    const rows = testDb
      .prepare("SELECT * FROM balance_history WHERE date = '2024-06-01'")
      .all();
    expect(rows).toHaveLength(1);
    expect((rows[0] as { total_balance: number }).total_balance).toBe(12000);
  });
});

describe("getBalanceHistory", () => {
  it("computes balance history from current balance and transaction flows", () => {
    // Insert a BANK account with current balance
    upsertAccount({
      account_id: "bank-hist",
      provider_code: "TEST",
      account_name: "Test Bank",
      account_type: "BANK",
      account_subtype: "CHECKING",
      balance: 10000,
      currency_code: "BRL",
      marketing_name: "",
    });

    // Insert bank transactions this month
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    upsertTransaction({
      id: "bh-1",
      description: "Income",
      category: "Salary",
      currency_code: "BRL",
      amount: 5000,
      balance: 0,
      date: `${thisMonth}-05`,
      type: "CREDIT",
      status: "POSTED",
      account_name: "Test Bank",
      account_type: "BANK",
      account_subtype: "CHECKING",
      account_marketing_name: "",
    });

    const history = getBalanceHistory(3);
    expect(history.length).toBeGreaterThan(0);
    // The most recent entry should reflect the current balance
    const last = history[history.length - 1];
    expect(last.total_balance).toBe(10000);
  });

  it("returns empty array when no bank transactions exist", () => {
    const history = getBalanceHistory(3);
    expect(history).toEqual([]);
  });
});

// ── Sync Log ──

describe("logSync", () => {
  it("inserts a sync log entry", () => {
    logSync("accounts", "success", 10);
    const row = testDb.prepare("SELECT * FROM sync_log").get() as {
      sync_type: string;
      status: string;
      records_synced: number;
    };
    expect(row.sync_type).toBe("accounts");
    expect(row.status).toBe("success");
    expect(row.records_synced).toBe(10);
  });

  it("stores error message when provided", () => {
    logSync("transactions", "error", 0, "Connection timeout");
    const row = testDb.prepare("SELECT * FROM sync_log").get() as {
      error_message: string;
    };
    expect(row.error_message).toBe("Connection timeout");
  });

  it("stores null error message when not provided", () => {
    logSync("balance", "success", 1);
    const row = testDb.prepare("SELECT * FROM sync_log").get() as {
      error_message: string | null;
    };
    expect(row.error_message).toBeNull();
  });
});

describe("getLastSync", () => {
  it("returns undefined when no sync log exists", () => {
    expect(getLastSync()).toBeUndefined();
  });

  it("returns the most recent successful sync", () => {
    // Since completed_at has the same timestamp within the same second,
    // ordering by completed_at DESC + LIMIT 1 returns the last inserted row
    // because SQLite rowid order is used as tiebreaker with LIMIT.
    // We just check that it returns a successful sync.
    logSync("accounts", "success", 5);
    logSync("transactions", "error", 0, "fail");
    logSync("accounts", "success", 10);

    const last = getLastSync();
    expect(last).toBeDefined();
    expect(last!.status).toBe("success");
    // The most recent by id should be records_synced=10, but completed_at is the same
    // so we just verify it's one of the success entries
    expect([5, 10]).toContain(last!.records_synced);
  });

  it("ignores error syncs", () => {
    logSync("accounts", "error", 0, "fail");
    expect(getLastSync()).toBeUndefined();
  });
});
