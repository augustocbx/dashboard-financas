import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/mcp/client", () => ({
  queryPierreMcp: vi.fn(),
}));

import { POST } from "@/app/api/mcp/investments/route";
import { queryPierreMcp } from "@/lib/mcp/client";

const mockedQuery = vi.mocked(queryPierreMcp);

describe("POST /api/mcp/investments", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns parsed investment data from MCP response", async () => {
    mockedQuery.mockResolvedValue(
      '{"totalInvested": 629820.40, "investments": [{"name": "CDB Itau", "type": "CDB", "balance": 96300}]}'
    );

    const res = await POST();
    const json = await res.json();

    expect(json.success).toBe(true);
    expect(json.data.totalInvested).toBe(629820.40);
    expect(json.data.investments).toHaveLength(1);
    expect(json.data.investments[0].name).toBe("CDB Itau");
  });

  it("extracts JSON from mixed text response", async () => {
    mockedQuery.mockResolvedValue(
      'Here is the data:\n{"totalInvested": 100000, "investments": []}\nDone.'
    );

    const res = await POST();
    const json = await res.json();

    expect(json.success).toBe(true);
    expect(json.data.totalInvested).toBe(100000);
  });

  it("returns error when response has no JSON", async () => {
    mockedQuery.mockResolvedValue("I could not find any investment data.");

    const res = await POST();
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).toContain("Could not parse");
  });

  it("returns error when MCP query fails", async () => {
    mockedQuery.mockRejectedValue(new Error("Claude CLI not found"));

    const res = await POST();
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).toContain("Claude CLI not found");
  });
});
