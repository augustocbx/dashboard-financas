import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/queries", () => ({
  getAccountsByType: vi.fn(),
}));

import { GET } from "@/app/api/investments/route";
import * as db from "@/lib/db/queries";

const mockedDb = vi.mocked(db);

const sampleInvestments = [
  {
    account_id: "inv-1",
    provider_code: "broker-a",
    account_name: "CDB",
    account_type: "INVESTMENT",
    account_subtype: "FIXED_INCOME",
    balance: 10000,
    currency_code: "BRL",
    marketing_name: "CDB 120%",
    extra_data: null,
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    account_id: "inv-2",
    provider_code: "broker-a",
    account_name: "Stocks",
    account_type: "INVESTMENT",
    account_subtype: "EQUITY",
    balance: 15000,
    currency_code: "BRL",
    marketing_name: "Carteira Acoes",
    extra_data: null,
    updated_at: "2024-01-01T00:00:00Z",
  },
];

describe("GET /api/investments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns investments and totalInvested", async () => {
    mockedDb.getAccountsByType.mockReturnValue(sampleInvestments);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.investments).toHaveLength(2);
    expect(json.data.totalInvested).toBe(25000);
    expect(mockedDb.getAccountsByType).toHaveBeenCalledWith("INVESTMENT");
  });

  it("returns zero totalInvested when no investments exist", async () => {
    mockedDb.getAccountsByType.mockReturnValue([]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.data.investments).toEqual([]);
    expect(json.data.totalInvested).toBe(0);
  });

  it("correctly sums balances of multiple investments", async () => {
    const threeInvestments = [
      ...sampleInvestments,
      {
        account_id: "inv-3",
        provider_code: "broker-b",
        account_name: "Fund",
        account_type: "INVESTMENT",
        account_subtype: "MUTUAL_FUND",
        balance: 5000,
        currency_code: "BRL",
        marketing_name: "Fundo Multi",
        extra_data: null,
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];
    mockedDb.getAccountsByType.mockReturnValue(threeInvestments);

    const response = await GET();
    const json = await response.json();

    expect(json.data.totalInvested).toBe(30000);
  });

  it("returns 500 with error message when query throws", async () => {
    mockedDb.getAccountsByType.mockImplementation(() => {
      throw new Error("Table not found");
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Table not found" });
  });

  it("returns 500 with generic message for non-Error throws", async () => {
    mockedDb.getAccountsByType.mockImplementation(() => {
      throw undefined;
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({
      success: false,
      error: "Failed to load investments",
    });
  });
});
