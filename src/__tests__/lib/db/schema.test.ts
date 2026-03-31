import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Database from "better-sqlite3";

describe("schema - getDb", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(":memory:");
  });

  afterEach(() => {
    db.close();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  async function importGetDb() {
    // Mock better-sqlite3 as a constructor that returns our in-memory DB
    vi.doMock("better-sqlite3", () => {
      // Return a function that acts as a constructor
      const MockDatabase = function () {
        return db;
      };
      MockDatabase.prototype = Database.prototype;
      return { default: MockDatabase };
    });
    vi.doMock("fs", () => ({
      default: { mkdirSync: vi.fn() },
    }));

    const { getDb } = await import("@/lib/db/schema");
    return getDb;
  }

  it("creates accounts table with correct columns", async () => {
    const getDb = await importGetDb();
    getDb();

    const tableInfo = db
      .prepare("PRAGMA table_info(accounts)")
      .all() as Array<{ name: string }>;
    const columnNames = tableInfo.map((c) => c.name);

    expect(columnNames).toContain("account_id");
    expect(columnNames).toContain("provider_code");
    expect(columnNames).toContain("account_name");
    expect(columnNames).toContain("account_type");
    expect(columnNames).toContain("account_subtype");
    expect(columnNames).toContain("balance");
    expect(columnNames).toContain("currency_code");
    expect(columnNames).toContain("marketing_name");
    expect(columnNames).toContain("extra_data");
    expect(columnNames).toContain("updated_at");
  });

  it("creates transactions table with correct columns", async () => {
    const getDb = await importGetDb();
    getDb();

    const tableInfo = db
      .prepare("PRAGMA table_info(transactions)")
      .all() as Array<{ name: string }>;
    const columnNames = tableInfo.map((c) => c.name);

    expect(columnNames).toContain("id");
    expect(columnNames).toContain("description");
    expect(columnNames).toContain("category");
    expect(columnNames).toContain("currency_code");
    expect(columnNames).toContain("amount");
    expect(columnNames).toContain("balance");
    expect(columnNames).toContain("date");
    expect(columnNames).toContain("type");
    expect(columnNames).toContain("status");
    expect(columnNames).toContain("account_name");
    expect(columnNames).toContain("account_type");
    expect(columnNames).toContain("account_subtype");
    expect(columnNames).toContain("account_marketing_name");
    expect(columnNames).toContain("created_at");
  });

  it("creates sync_log table", async () => {
    const getDb = await importGetDb();
    getDb();

    const tableInfo = db
      .prepare("PRAGMA table_info(sync_log)")
      .all() as Array<{ name: string }>;
    const columnNames = tableInfo.map((c) => c.name);

    expect(columnNames).toContain("id");
    expect(columnNames).toContain("sync_type");
    expect(columnNames).toContain("status");
    expect(columnNames).toContain("records_synced");
    expect(columnNames).toContain("error_message");
    expect(columnNames).toContain("started_at");
    expect(columnNames).toContain("completed_at");
  });

  it("creates balance_history table", async () => {
    const getDb = await importGetDb();
    getDb();

    const tableInfo = db
      .prepare("PRAGMA table_info(balance_history)")
      .all() as Array<{ name: string }>;
    const columnNames = tableInfo.map((c) => c.name);

    expect(columnNames).toContain("id");
    expect(columnNames).toContain("date");
    expect(columnNames).toContain("total_balance");
    expect(columnNames).toContain("snapshot_data");
    expect(columnNames).toContain("created_at");
  });

  it("creates excluded_categories table with default seeds", async () => {
    const getDb = await importGetDb();
    getDb();

    const rows = db
      .prepare("SELECT category FROM excluded_categories ORDER BY category")
      .all() as Array<{ category: string }>;

    expect(rows.length).toBeGreaterThanOrEqual(10);
    const categories = rows.map((r) => r.category);
    expect(categories).toContain("Renda fixa");
    expect(categories).toContain("Investimentos");
    expect(categories).toContain("Transferências");
  });

  it("creates indexes on transactions table", async () => {
    const getDb = await importGetDb();
    getDb();

    const indexes = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'transactions'"
      )
      .all() as Array<{ name: string }>;
    const indexNames = indexes.map((i) => i.name);

    expect(indexNames).toContain("idx_transactions_date");
    expect(indexNames).toContain("idx_transactions_category");
    expect(indexNames).toContain("idx_transactions_account");
    expect(indexNames).toContain("idx_transactions_type");
  });

  it("returns the same instance on subsequent calls (singleton)", async () => {
    const getDb = await importGetDb();
    const first = getDb();
    const second = getDb();
    expect(first).toBe(second);
  });
});
