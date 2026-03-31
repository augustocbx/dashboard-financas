import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";

let testDb: Database.Database;

function initTestDb() {
  testDb = new Database(":memory:");
  testDb.pragma("journal_mode = WAL");
  testDb.pragma("foreign_keys = ON");

  testDb.exec(`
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

    CREATE TABLE IF NOT EXISTS excluded_categories (
      category TEXT PRIMARY KEY
    );
  `);
}

vi.mock("@/lib/db/schema", () => ({
  getDb: () => testDb,
}));

vi.mock("@/lib/db/queries", () => ({
  getExcludedCategories: () => {
    const rows = testDb
      .prepare("SELECT category FROM excluded_categories ORDER BY category")
      .all() as Array<{ category: string }>;
    return rows.map((r: { category: string }) => r.category);
  },
}));

import { generateInsights } from "@/lib/insights";

function insertTransaction(overrides: Record<string, unknown> = {}) {
  const defaults = {
    id: `tx-${Math.random().toString(36).slice(2)}`,
    description: "Test Transaction",
    category: "General",
    currency_code: "BRL",
    amount: -100,
    balance: 0,
    date: new Date().toISOString().slice(0, 10),
    type: "DEBIT",
    status: "POSTED",
    account_name: "Test Account",
    account_type: "BANK",
    account_subtype: "CHECKING",
    account_marketing_name: "Test",
  };
  const tx = { ...defaults, ...overrides };
  testDb
    .prepare(
      `INSERT INTO transactions (id, description, category, currency_code, amount, balance, date, type, status, account_name, account_type, account_subtype, account_marketing_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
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

function thisMonthDate(day = 10): string {
  // Get start of current month then add days
  const row = testDb
    .prepare(`SELECT date('now', 'start of month', '+' || ? || ' days') as d`)
    .get(day - 1) as { d: string };
  return row.d;
}

function lastMonthDate(day = 10): string {
  const row = testDb
    .prepare(`SELECT date('now', 'start of month', '-1 month', '+' || ? || ' days') as d`)
    .get(day - 1) as { d: string };
  return row.d;
}

function twoMonthsAgoDate(day = 10): string {
  const row = testDb
    .prepare(`SELECT date('now', 'start of month', '-2 months', '+' || ? || ' days') as d`)
    .get(day - 1) as { d: string };
  return row.d;
}

beforeEach(() => {
  initTestDb();
});

afterEach(() => {
  testDb.close();
});

describe("generateInsights", () => {
  it("returns an empty array when there are no transactions", () => {
    const insights = generateInsights();
    expect(insights).toEqual([]);
  });

  it("returns 'Gastos aumentaram' warning when expenses increase > 10%", () => {
    // Previous month: 1000 in expenses
    for (let i = 0; i < 10; i++) {
      insertTransaction({
        id: `prev-${i}`,
        amount: -100,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Food",
      });
    }
    // Current month: 1500 in expenses (50% increase)
    for (let i = 0; i < 15; i++) {
      insertTransaction({
        id: `curr-${i}`,
        amount: -100,
        type: "DEBIT",
        date: thisMonthDate(i + 1),
        category: "Food",
      });
    }

    const insights = generateInsights();
    const warning = insights.find((i) => i.title === "Gastos aumentaram");
    expect(warning).toBeDefined();
    expect(warning!.type).toBe("warning");
    expect(warning!.value).toContain("+");
  });

  it("returns 'Gastos diminuiram' success when expenses decrease > 10%", () => {
    // Previous month: 2000 in expenses
    for (let i = 0; i < 20; i++) {
      insertTransaction({
        id: `prev-${i}`,
        amount: -100,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Food",
      });
    }
    // Current month: 500 in expenses (75% decrease)
    for (let i = 0; i < 5; i++) {
      insertTransaction({
        id: `curr-${i}`,
        amount: -100,
        type: "DEBIT",
        date: thisMonthDate(i + 1),
        category: "Food",
      });
    }

    const insights = generateInsights();
    const success = insights.find((i) => i.title === "Gastos diminuíram");
    expect(success).toBeDefined();
    expect(success!.type).toBe("success");
  });

  it("returns 'Gastos estaveis' when change is within 10%", () => {
    // Both months roughly equal
    for (let i = 0; i < 10; i++) {
      insertTransaction({
        id: `prev-${i}`,
        amount: -100,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Food",
      });
    }
    for (let i = 0; i < 10; i++) {
      insertTransaction({
        id: `curr-${i}`,
        amount: -100,
        type: "DEBIT",
        date: thisMonthDate(i + 1),
        category: "Food",
      });
    }

    const insights = generateInsights();
    const stable = insights.find((i) => i.title === "Gastos estáveis");
    expect(stable).toBeDefined();
    expect(stable!.type).toBe("info");
  });

  it("returns top spending categories insight", () => {
    insertTransaction({
      id: "food-1",
      amount: -500,
      type: "DEBIT",
      date: thisMonthDate(5),
      category: "Alimentacao",
    });
    insertTransaction({
      id: "transport-1",
      amount: -200,
      type: "DEBIT",
      date: thisMonthDate(5),
      category: "Transporte",
    });

    const insights = generateInsights();
    const topCat = insights.find((i) => i.title === "Categorias com mais gastos");
    expect(topCat).toBeDefined();
    expect(topCat!.type).toBe("info");
    expect(topCat!.description).toContain("Alimentacao");
  });

  it("excludes categories from month-over-month and top categories queries", () => {
    testDb
      .prepare("INSERT INTO excluded_categories (category) VALUES (?)")
      .run("Excluded");

    // Insert excluded category data in both months - should be ignored by MoM and top categories
    for (let i = 0; i < 5; i++) {
      insertTransaction({
        id: `excl-prev-${i}`,
        amount: -100,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Excluded",
      });
    }
    for (let i = 0; i < 5; i++) {
      insertTransaction({
        id: `excl-curr-${i}`,
        amount: -200,
        type: "DEBIT",
        date: thisMonthDate(i + 1),
        category: "Excluded",
      });
    }

    const insights = generateInsights();
    // "Excluded" category should not appear in any insight
    const hasExcluded = insights.some(
      (i) => i.title.includes("Excluded") || i.description.includes("Excluded")
    );
    expect(hasExcluded).toBe(false);
  });

  it("detects unusual spending (> 3x category average)", () => {
    // Create enough historical transactions (>= 5) in the last 3 months
    for (let i = 0; i < 6; i++) {
      insertTransaction({
        id: `hist-${i}`,
        amount: -50,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Compras",
        description: `Small purchase ${i}`,
      });
    }
    // One large transaction this month (> 3x the average of ~50)
    insertTransaction({
      id: "unusual-1",
      amount: -500,
      type: "DEBIT",
      date: thisMonthDate(5),
      category: "Compras",
      description: "Huge purchase",
    });

    const insights = generateInsights();
    const unusual = insights.find((i) => i.title === "Gasto incomum detectado");
    expect(unusual).toBeDefined();
    expect(unusual!.type).toBe("warning");
    expect(unusual!.description).toContain("Huge purchase");
  });

  it("returns growing categories trend when expenses increase 3 consecutive months", () => {
    // Use exact SQLite month calculations to ensure our dates land in the right months
    // The growing categories query uses strftime('%Y-%m', 'now'), strftime('%Y-%m', 'now', '-1 month'),
    // and strftime('%Y-%m', 'now', '-2 months') to bucket months. On certain days (e.g., 31st),
    // '-1 month' may not give the expected previous calendar month in SQLite.
    const currentMonth = (testDb.prepare("SELECT strftime('%Y-%m', 'now') as m").get() as { m: string }).m;
    const prevMonth = (testDb.prepare("SELECT strftime('%Y-%m', 'now', '-1 month') as m").get() as { m: string }).m;
    const twoMonthsAgo = (testDb.prepare("SELECT strftime('%Y-%m', 'now', '-2 months') as m").get() as { m: string }).m;

    // Skip test if SQLite date math produces overlapping months (e.g., on the 31st)
    if (currentMonth === prevMonth || prevMonth === twoMonthsAgo) {
      // Can't reliably test 3 distinct months with today's date
      return;
    }

    insertTransaction({
      id: "g1",
      amount: -200,
      type: "DEBIT",
      date: `${twoMonthsAgo}-05`,
      category: "Streaming",
    });
    insertTransaction({
      id: "g2",
      amount: -400,
      type: "DEBIT",
      date: `${prevMonth}-05`,
      category: "Streaming",
    });
    insertTransaction({
      id: "g3",
      amount: -600,
      type: "DEBIT",
      date: `${currentMonth}-05`,
      category: "Streaming",
    });

    const insights = generateInsights();
    const trend = insights.find(
      (i) => i.type === "trend" && i.title.includes("Streaming")
    );
    expect(trend).toBeDefined();
    expect(trend!.description).toContain("3 meses consecutivos");
  });

  it("does not return growing category trend when current month amount is below 100", () => {
    insertTransaction({
      id: "s1",
      amount: -10,
      type: "DEBIT",
      date: twoMonthsAgoDate(5),
      category: "Small",
    });
    insertTransaction({
      id: "s2",
      amount: -20,
      type: "DEBIT",
      date: lastMonthDate(5),
      category: "Small",
    });
    insertTransaction({
      id: "s3",
      amount: -30,
      type: "DEBIT",
      date: thisMonthDate(5),
      category: "Small",
    });

    const insights = generateInsights();
    const trend = insights.find(
      (i) => i.type === "trend" && i.title.includes("Small")
    );
    expect(trend).toBeUndefined();
  });

  it("returns multiple insight types together", () => {
    // Set up data for month-over-month + top categories
    for (let i = 0; i < 5; i++) {
      insertTransaction({
        id: `prev-multi-${i}`,
        amount: -100,
        type: "DEBIT",
        date: lastMonthDate(i + 1),
        category: "Food",
      });
    }
    for (let i = 0; i < 5; i++) {
      insertTransaction({
        id: `curr-multi-${i}`,
        amount: -100,
        type: "DEBIT",
        date: thisMonthDate(i + 1),
        category: "Food",
      });
    }

    const insights = generateInsights();
    // Should have at least month-over-month and top categories
    expect(insights.length).toBeGreaterThanOrEqual(2);
    const types = insights.map((i) => i.type);
    expect(types).toContain("info");
  });
});
