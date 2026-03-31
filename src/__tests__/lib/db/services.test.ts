import { describe, it, expect, beforeEach, vi } from "vitest";
import Database from "better-sqlite3";

let testDb: Database.Database;

vi.mock("@/lib/db/schema", () => ({
  getDb: () => testDb,
}));

beforeEach(() => {
  testDb = new Database(":memory:");
  testDb.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      domain TEXT,
      keywords TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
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
  `);
});

import {
  addService,
  removeService,
  getAllServices,
  getServiceSpending,
} from "@/lib/db/services";

describe("services CRUD", () => {
  it("adds a service", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON,AMZN" });
    const services = getAllServices();
    expect(services).toHaveLength(1);
    expect(services[0].name).toBe("Amazon");
    expect(services[0].domain).toBe("amazon.com.br");
    expect(services[0].keywords).toBe("AMAZON,AMZN");
  });

  it("adds multiple services", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    addService({ name: "Mercado Livre", domain: "mercadolivre.com.br", keywords: "MERCADOLIVRE,MERCADO LIVRE,MELI" });
    expect(getAllServices()).toHaveLength(2);
  });

  it("removes a service by id", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    const services = getAllServices();
    removeService(services[0].id);
    expect(getAllServices()).toHaveLength(0);
  });

  it("returns services ordered by name", () => {
    addService({ name: "Mercado Livre", domain: "mercadolivre.com.br", keywords: "MERCADO" });
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    const services = getAllServices();
    expect(services[0].name).toBe("Amazon");
    expect(services[1].name).toBe("Mercado Livre");
  });
});

describe("getServiceSpending", () => {
  function insertTx(id: string, description: string, amount: number, date: string) {
    testDb.prepare(
      `INSERT INTO transactions (id, description, category, currency_code, amount, date, type, status, account_name, account_type, account_subtype, account_marketing_name)
       VALUES (?, ?, 'Compras', 'BRL', ?, ?, 'DEBIT', 'POSTED', 'Banco', 'BANK', 'CHECKING', '')`
    ).run(id, description, amount, date);
  }

  it("matches transactions by keyword (case insensitive)", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON,AMZN" });
    insertTx("t1", "COMPRA Amazon.com.br", -150, "2026-03-10");
    insertTx("t2", "AMZN Marketplace", -80, "2026-03-12");
    insertTx("t3", "Supermercado Extra", -200, "2026-03-11");

    const spending = getServiceSpending();
    expect(spending).toHaveLength(1);
    expect(spending[0].name).toBe("Amazon");
    expect(spending[0].total).toBe(230);
    expect(spending[0].count).toBe(2);
  });

  it("matches multiple services", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    addService({ name: "Mercado Livre", domain: "mercadolivre.com.br", keywords: "MERCADOLIVRE,MERCADO LIVRE" });
    insertTx("t1", "COMPRA Amazon.com.br", -150, "2026-03-10");
    insertTx("t2", "MERCADOLIVRE compra", -300, "2026-03-11");
    insertTx("t3", "MERCADO LIVRE frete", -25, "2026-03-12");

    const spending = getServiceSpending();
    expect(spending).toHaveLength(2);
    const amazon = spending.find((s) => s.name === "Amazon")!;
    const ml = spending.find((s) => s.name === "Mercado Livre")!;
    expect(amazon.total).toBe(150);
    expect(ml.total).toBe(325);
    expect(ml.count).toBe(2);
  });

  it("returns empty array when no services registered", () => {
    insertTx("t1", "COMPRA Amazon", -150, "2026-03-10");
    expect(getServiceSpending()).toEqual([]);
  });

  it("returns zero for a service with no matching transactions", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    insertTx("t1", "Supermercado Extra", -200, "2026-03-10");
    const spending = getServiceSpending();
    expect(spending).toHaveLength(1);
    expect(spending[0].total).toBe(0);
    expect(spending[0].count).toBe(0);
  });

  it("filters by date range", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    insertTx("t1", "COMPRA Amazon", -100, "2026-01-10");
    insertTx("t2", "COMPRA Amazon", -200, "2026-03-10");

    const spending = getServiceSpending("2026-03-01", "2026-03-31");
    expect(spending[0].total).toBe(200);
    expect(spending[0].count).toBe(1);
  });

  it("includes recent transactions for each service", () => {
    addService({ name: "Amazon", domain: "amazon.com.br", keywords: "AMAZON" });
    insertTx("t1", "COMPRA Amazon Livro", -50, "2026-03-10");
    insertTx("t2", "COMPRA Amazon Eletronico", -300, "2026-03-15");

    const spending = getServiceSpending();
    expect(spending[0].recentTransactions).toHaveLength(2);
    expect(spending[0].recentTransactions[0].description).toContain("Amazon");
  });
});
