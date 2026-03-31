import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/sync", () => ({
  syncAll: vi.fn(),
}));

import { POST } from "@/app/api/sync/route";
import { syncAll } from "@/lib/sync";

const mockedSyncAll = vi.mocked(syncAll);

describe("POST /api/sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success with sync results", async () => {
    const mockResults = {
      accounts: 3,
      transactions: 42,
      balance: true,
      errors: [],
    };
    mockedSyncAll.mockResolvedValue(mockResults);

    const response = await POST();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ success: true, data: mockResults });
    expect(mockedSyncAll).toHaveBeenCalledOnce();
  });

  it("returns success even when results have errors array", async () => {
    const mockResults = {
      accounts: 1,
      transactions: 0,
      balance: false,
      errors: ["Failed to fetch transactions"],
    };
    mockedSyncAll.mockResolvedValue(mockResults);

    const response = await POST();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.errors).toEqual(["Failed to fetch transactions"]);
  });

  it("returns 500 with error message when syncAll throws an Error", async () => {
    mockedSyncAll.mockRejectedValue(new Error("Connection timeout"));

    const response = await POST();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Connection timeout" });
  });

  it("returns 500 with generic message when syncAll throws a non-Error", async () => {
    mockedSyncAll.mockRejectedValue("something broke");

    const response = await POST();
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json).toEqual({ success: false, error: "Sync failed" });
  });
});
