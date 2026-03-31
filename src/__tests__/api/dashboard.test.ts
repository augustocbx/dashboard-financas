import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/queries", () => ({
  getAllAccounts: vi.fn(),
  getTotalExpenses: vi.fn(),
  getTotalIncome: vi.fn(),
  getExpensesByCategory: vi.fn(),
  getMonthlyTotals: vi.fn(),
  getBalanceHistory: vi.fn(),
  getLastSync: vi.fn(),
}));

vi.mock("@/lib/insights", () => ({
  generateInsights: vi.fn(),
}));

import { GET } from "@/app/api/dashboard/route";
import * as db from "@/lib/db/queries";
import { generateInsights } from "@/lib/insights";

const mockedDb = vi.mocked(db);
const mockedGenerateInsights = vi.mocked(generateInsights);

const bankAccount = {
  account_id: "acc-1",
  provider_code: "bank-a",
  account_name: "Checking",
  account_type: "BANK",
  account_subtype: "CHECKING",
  balance: 5000,
  currency_code: "BRL",
  marketing_name: "Conta Corrente",
  extra_data: null,
  updated_at: "2024-01-01T00:00:00Z",
};

const investmentAccount = {
  account_id: "acc-2",
  provider_code: "broker-a",
  account_name: "Investments",
  account_type: "INVESTMENT",
  account_subtype: "BROKERAGE",
  balance: 20000,
  currency_code: "BRL",
  marketing_name: "Investimentos",
  extra_data: null,
  updated_at: "2024-01-01T00:00:00Z",
};

describe("GET /api/dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns full dashboard data with correct totals", async () => {
    mockedDb.getAllAccounts.mockReturnValue([bankAccount, investmentAccount]);
    mockedDb.getTotalExpenses.mockReturnValue(1500);
    mockedDb.getTotalIncome.mockReturnValue(8000);
    mockedDb.getExpensesByCategory.mockReturnValue([
      { category: "Food", total: 800, count: 20 },
      { category: "Transport", total: 700, count: 15 },
    ]);
    mockedDb.getMonthlyTotals.mockReturnValue([
      { month: "2024-01", income: 8000, expenses: 5000 },
    ]);
    mockedDb.getBalanceHistory.mockReturnValue([
      { date: "2024-01-01", total_balance: 25000 },
    ]);
    mockedGenerateInsights.mockReturnValue([
      { type: "info", title: "Test insight", description: "Description" },
    ]);
    mockedDb.getLastSync.mockReturnValue({
      id: 1,
      sync_type: "full",
      status: "success",
      records_synced: 50,
      completed_at: "2024-01-15T10:00:00Z",
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);

    const data = json.data;
    // totalBalance should only sum BANK accounts
    expect(data.totalBalance).toBe(5000);
    // totalInvested should only sum INVESTMENT accounts
    expect(data.totalInvested).toBe(20000);
    expect(data.totalExpenses).toBe(1500);
    expect(data.totalIncome).toBe(8000);
    expect(data.accounts).toHaveLength(2);
    expect(data.expensesByCategory).toHaveLength(2);
    expect(data.monthlyTotals).toHaveLength(1);
    expect(data.balanceHistory).toHaveLength(1);
    expect(data.insights).toHaveLength(1);
    expect(data.lastSync).toBeDefined();
    expect(data.lastSync.completed_at).toBe("2024-01-15T10:00:00Z");
  });

  it("handles empty accounts gracefully", async () => {
    mockedDb.getAllAccounts.mockReturnValue([]);
    mockedDb.getTotalExpenses.mockReturnValue(0);
    mockedDb.getTotalIncome.mockReturnValue(0);
    mockedDb.getExpensesByCategory.mockReturnValue([]);
    mockedDb.getMonthlyTotals.mockReturnValue([]);
    mockedDb.getBalanceHistory.mockReturnValue([]);
    mockedGenerateInsights.mockReturnValue([]);
    mockedDb.getLastSync.mockReturnValue(undefined);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.totalBalance).toBe(0);
    expect(json.data.totalInvested).toBe(0);
    expect(json.data.accounts).toEqual([]);
    expect(json.data.lastSync).toBeUndefined();
  });

  it("sums multiple bank accounts for totalBalance", async () => {
    const bank2 = { ...bankAccount, account_id: "acc-3", balance: 3000 };
    mockedDb.getAllAccounts.mockReturnValue([bankAccount, bank2, investmentAccount]);
    mockedDb.getTotalExpenses.mockReturnValue(0);
    mockedDb.getTotalIncome.mockReturnValue(0);
    mockedDb.getExpensesByCategory.mockReturnValue([]);
    mockedDb.getMonthlyTotals.mockReturnValue([]);
    mockedDb.getBalanceHistory.mockReturnValue([]);
    mockedGenerateInsights.mockReturnValue([]);
    mockedDb.getLastSync.mockReturnValue(undefined);

    const response = await GET();
    const json = await response.json();

    expect(json.data.totalBalance).toBe(8000);
    expect(json.data.totalInvested).toBe(20000);
  });

  it("returns 500 with error message when a query throws", async () => {
    mockedDb.getAllAccounts.mockImplementation(() => {
      throw new Error("Database is locked");
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Database is locked" });
  });

  it("returns 500 with generic message for non-Error throws", async () => {
    mockedDb.getAllAccounts.mockImplementation(() => {
      throw "unexpected";
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Failed to load dashboard" });
  });
});
