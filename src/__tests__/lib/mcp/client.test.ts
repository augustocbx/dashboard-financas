// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockExecFileAsync = vi.fn();

vi.mock("child_process");
vi.mock("util", async () => {
  return {
    promisify: () => mockExecFileAsync,
  };
});

const { queryPierreMcp } = await import("@/lib/mcp/client");

describe("queryPierreMcp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls claude CLI with correct arguments", async () => {
    mockExecFileAsync.mockResolvedValue({ stdout: "OK\n", stderr: "" });

    await queryPierreMcp("test prompt");

    expect(mockExecFileAsync).toHaveBeenCalledWith(
      "claude",
      ["--print", "--max-turns", "1", "test prompt"],
      expect.objectContaining({ timeout: 60000 })
    );
  });

  it("returns trimmed stdout", async () => {
    mockExecFileAsync.mockResolvedValue({ stdout: '  {"data": true}  \n', stderr: "" });

    const result = await queryPierreMcp("get data");
    expect(result).toBe('{"data": true}');
  });

  it("throws on CLI error", async () => {
    mockExecFileAsync.mockRejectedValue(new Error("command not found"));

    await expect(queryPierreMcp("test")).rejects.toThrow("MCP query failed: command not found");
  });
});
