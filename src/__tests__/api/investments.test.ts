import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db/queries", () => ({
  getTotalInvested: vi.fn(),
  getInvestmentBreakdown: vi.fn(),
}));

import { GET } from "@/app/api/investments/route";
import * as db from "@/lib/db/queries";

const mockedDb = vi.mocked(db);

describe("GET /api/investments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns investments and totalInvested", async () => {
    mockedDb.getTotalInvested.mockReturnValue(50000);
    mockedDb.getInvestmentBreakdown.mockReturnValue([
      { category: "Renda fixa", applied: 30000, redeemed: 5000, balance: 25000 },
      { category: "Fundos", applied: 25000, redeemed: 0, balance: 25000 },
    ]);

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.totalInvested).toBe(50000);
    expect(json.data.investments).toHaveLength(2);
    expect(json.data.investments[0].category).toBe("Renda fixa");
  });

  it("returns zero totalInvested when no investments exist", async () => {
    mockedDb.getTotalInvested.mockReturnValue(0);
    mockedDb.getInvestmentBreakdown.mockReturnValue([]);

    const response = await GET();
    const json = await response.json();

    expect(json.data.totalInvested).toBe(0);
    expect(json.data.investments).toEqual([]);
  });

  it("returns 500 with error message when query throws", async () => {
    mockedDb.getTotalInvested.mockImplementation(() => {
      throw new Error("DB error");
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "DB error" });
  });

  it("returns 500 with generic message for non-Error throws", async () => {
    mockedDb.getTotalInvested.mockImplementation(() => {
      throw "unexpected";
    });

    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Failed to load investments" });
  });
});
