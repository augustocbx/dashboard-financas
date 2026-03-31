import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "financas.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  initSchema(db);
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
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

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      domain TEXT,
      keywords TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS investment_categories (
      category TEXT PRIMARY KEY
    );
  `);

  // Seed default investment categories
  const investDefaults = [
    "Renda fixa",
    "Investimentos",
    "Fundos multimercado",
    "Investimento automático",
  ];
  const insertInv = db.prepare(
    "INSERT OR IGNORE INTO investment_categories (category) VALUES (?)"
  );
  for (const cat of investDefaults) {
    insertInv.run(cat);
  }

  // Seed default excluded categories
  const defaults = [
    "Renda fixa",
    "Pagamento de cartão de crédito",
    "Transferência mesma titularidade",
    "Transferências",
    "Investimentos",
    "Aplicação",
    "Resgate",
    "Fundos multimercado",
    "Financiamento imobiliário",
    "DINHEIRO GENY",
  ];
  const insert = db.prepare(
    "INSERT OR IGNORE INTO excluded_categories (category) VALUES (?)"
  );
  for (const cat of defaults) {
    insert.run(cat);
  }
}
