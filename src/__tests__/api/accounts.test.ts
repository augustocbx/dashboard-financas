import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/queries", () => ({
  getAllAccounts: vi.fn(),
}));

import { GET } from "@/app/api/accounts/route";
import * as db from "@/lib/db/queries";

const mockedDb = vi.mocked(db);

const sampleAccounts = [
  {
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
  },
  {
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
  },
];

describe("GET /api/accounts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns all accounts", async () => {
    mockedDb.getAllAccounts.mockReturnValue(sampleAccounts);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ success: true, data: { accounts: sampleAccounts } });
    expect(mockedDb.getAllAccounts).toHaveBeenCalledOnce();
  });

  it("returns empty array when no accounts exist", async () => {
    mockedDb.getAllAccounts.mockReturnValue([]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.accounts).toEqual([]);
  });

  it("returns 500 with error message when getAllAccounts throws", async () => {
    mockedDb.getAllAccounts.mockImplementation(() => {
      throw new Error("DB connection lost");
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "DB connection lost" });
  });

  it("returns 500 with generic message for non-Error throws", async () => {
    mockedDb.getAllAccounts.mockImplementation(() => {
      throw null;
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Failed to load accounts" });
  });
});
