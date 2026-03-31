import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db/queries", () => ({
  getTransactions: vi.fn(),
  getCategories: vi.fn(),
  getAccountNames: vi.fn(),
}));

import { GET } from "@/app/api/transactions/route";
import * as db from "@/lib/db/queries";

const mockedDb = vi.mocked(db);

function makeRequest(params: Record<string, string> = {}): NextRequest {
  const url = new URL("http://localhost:3000/api/transactions");
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return new NextRequest(url);
}

const sampleTransaction = {
  id: "tx-1",
  description: "Supermarket",
  category: "Food",
  currency_code: "BRL",
  amount: -150.0,
  balance: 4850.0,
  date: "2024-01-15",
  type: "DEBIT",
  status: "POSTED",
  account_name: "Checking",
  account_type: "BANK",
  account_subtype: "CHECKING",
  account_marketing_name: "Conta Corrente",
  created_at: "2024-01-15T12:00:00Z",
};

describe("GET /api/transactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedDb.getCategories.mockReturnValue(["Food", "Transport", "Health"]);
    mockedDb.getAccountNames.mockReturnValue(["Checking", "Savings"]);
  });

  it("returns transactions with default pagination", async () => {
    mockedDb.getTransactions.mockReturnValue({
      transactions: [sampleTransaction],
      total: 1,
    });

    const response = await GET(makeRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.transactions).toHaveLength(1);
    expect(json.data.total).toBe(1);
    expect(json.data.categories).toEqual(["Food", "Transport", "Health"]);
    expect(json.data.accountNames).toEqual(["Checking", "Savings"]);

    // Verify default limit/offset
    expect(mockedDb.getTransactions).toHaveBeenCalledWith({
      startDate: undefined,
      endDate: undefined,
      category: undefined,
      accountName: undefined,
      type: undefined,
      limit: 50,
      offset: 0,
    });
  });

  it("passes all query parameters as filters", async () => {
    mockedDb.getTransactions.mockReturnValue({ transactions: [], total: 0 });

    const response = await GET(
      makeRequest({
        startDate: "2024-01-01",
        endDate: "2024-01-31",
        category: "Food",
        accountName: "Checking",
        type: "DEBIT",
        limit: "20",
        offset: "10",
      })
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockedDb.getTransactions).toHaveBeenCalledWith({
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      category: "Food",
      accountName: "Checking",
      type: "DEBIT",
      limit: 20,
      offset: 10,
    });
  });

  it("returns empty results when no transactions match", async () => {
    mockedDb.getTransactions.mockReturnValue({ transactions: [], total: 0 });

    const response = await GET(
      makeRequest({ category: "NonExistent" })
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.data.transactions).toEqual([]);
    expect(json.data.total).toBe(0);
    // categories and accountNames should still be present
    expect(json.data.categories).toBeDefined();
    expect(json.data.accountNames).toBeDefined();
  });

  it("spreads transaction result alongside categories and accountNames", async () => {
    mockedDb.getTransactions.mockReturnValue({
      transactions: [sampleTransaction],
      total: 100,
    });

    const response = await GET(makeRequest());
    const json = await response.json();

    // The data should have transactions, total (from spread), categories, accountNames
    expect(json.data).toHaveProperty("transactions");
    expect(json.data).toHaveProperty("total");
    expect(json.data).toHaveProperty("categories");
    expect(json.data).toHaveProperty("accountNames");
  });

  it("returns 500 with error message when getTransactions throws", async () => {
    mockedDb.getTransactions.mockImplementation(() => {
      throw new Error("Query failed");
    });

    const response = await GET(makeRequest());
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Query failed" });
  });

  it("returns 500 with generic message for non-Error throws", async () => {
    mockedDb.getTransactions.mockImplementation(() => {
      throw 42;
    });

    const response = await GET(makeRequest());
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({
      success: false,
      error: "Failed to load transactions",
    });
  });
});
