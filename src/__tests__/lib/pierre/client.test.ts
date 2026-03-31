import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const MOCK_API_KEY = "test-api-key-123";

describe("pierre client", () => {
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    vi.stubEnv("PIERRE_API_KEY", MOCK_API_KEY);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  function mockFetch(body: unknown, status = 200) {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(body),
      text: () => Promise.resolve(JSON.stringify(body)),
    });
  }

  async function getClient() {
    return await import("@/lib/pierre/client");
  }

  // ── getAccounts ──

  describe("getAccounts", () => {
    it("returns accounts from the API", async () => {
      const mockAccounts = [
        { id: "acc-1", name: "Nubank", type: "BANK", balance: "1000" },
      ];
      mockFetch({ success: true, data: mockAccounts, timestamp: "2024-01-01" });

      const client = await getClient();
      const accounts = await client.getAccounts();
      expect(accounts).toEqual(mockAccounts);
    });

    it("calls the correct endpoint with auth header", async () => {
      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getAccounts();

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      const [url, options] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("/get-accounts");
      expect(options.headers.Authorization).toBe(`Bearer ${MOCK_API_KEY}`);
      expect(options.method).toBe("GET");
    });
  });

  // ── getBalance ──

  describe("getBalance", () => {
    it("returns balance data", async () => {
      const mockBalance = { total_balance: 50000, accounts: [] };
      mockFetch({ success: true, data: mockBalance, timestamp: "2024-01-01" });

      const client = await getClient();
      const balance = await client.getBalance();
      expect(balance).toEqual(mockBalance);
    });

    it("calls the correct endpoint", async () => {
      mockFetch({ success: true, data: { total_balance: 0, accounts: [] }, timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getBalance();

      const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("/get-balance");
    });
  });

  // ── getTransactions ──

  describe("getTransactions", () => {
    it("returns transactions from the API", async () => {
      const mockTx = [{ id: "tx-1", description: "Test", amount: "-100" }];
      mockFetch({ success: true, data: mockTx, timestamp: "2024-01-01" });

      const client = await getClient();
      const txs = await client.getTransactions();
      expect(txs).toEqual(mockTx);
    });

    it("passes query parameters when provided", async () => {
      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getTransactions({
        startDate: "2024-01-01",
        endDate: "2024-06-30",
        categories: "Food",
        accountType: "BANK",
      });

      const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("startDate=2024-01-01");
      expect(url).toContain("endDate=2024-06-30");
      expect(url).toContain("categories=Food");
      expect(url).toContain("accountType=BANK");
    });

    it("omits undefined query parameters", async () => {
      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getTransactions({ startDate: "2024-01-01" });

      const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("startDate=2024-01-01");
      expect(url).not.toContain("endDate");
      expect(url).not.toContain("categories");
      expect(url).not.toContain("accountType");
    });

    it("works without params", async () => {
      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getTransactions();

      const [url] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("/get-transactions");
      expect(url).not.toContain("?");
    });
  });

  // ── triggerManualSync ──

  describe("triggerManualSync", () => {
    it("sends a POST request", async () => {
      mockFetch({ success: true, data: { details: {} }, timestamp: "2024-01-01" });

      const client = await getClient();
      await client.triggerManualSync();

      const [url, options] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain("/manual-update");
      expect(options.method).toBe("POST");
    });

    it("returns sync result", async () => {
      const mockResult = { details: { accounts: { count: 5, items: [] } } };
      mockFetch({ success: true, data: mockResult, timestamp: "2024-01-01" });

      const client = await getClient();
      const result = await client.triggerManualSync();
      expect(result).toEqual(mockResult);
    });
  });

  // ── Error handling ──

  describe("error handling", () => {
    it("throws when PIERRE_API_KEY is not set", async () => {
      vi.stubEnv("PIERRE_API_KEY", "");
      // Need to reset modules to get a fresh import where env is empty
      vi.resetModules();

      // Override process.env directly since stubEnv with empty string may still be truthy
      const origKey = process.env.PIERRE_API_KEY;
      delete process.env.PIERRE_API_KEY;

      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await expect(client.getAccounts()).rejects.toThrow("PIERRE_API_KEY");

      // Restore
      if (origKey !== undefined) {
        process.env.PIERRE_API_KEY = origKey;
      }
    });

    it("throws on HTTP error response", async () => {
      mockFetch({ error: "Unauthorized" }, 401);

      const client = await getClient();
      await expect(client.getAccounts()).rejects.toThrow("Pierre API error 401");
    });

    it("throws on non-success API response", async () => {
      mockFetch({
        success: false,
        data: null,
        message: "Invalid request",
        timestamp: "2024-01-01",
      });

      const client = await getClient();
      await expect(client.getAccounts()).rejects.toThrow("Invalid request");
    });

    it("throws with error field when message is not present", async () => {
      mockFetch({
        success: false,
        data: null,
        error: "Something went wrong",
        timestamp: "2024-01-01",
      });

      const client = await getClient();
      await expect(client.getAccounts()).rejects.toThrow("Something went wrong");
    });

    it("includes Content-Type header in requests", async () => {
      mockFetch({ success: true, data: [], timestamp: "2024-01-01" });

      const client = await getClient();
      await client.getAccounts();

      const [, options] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(options.headers["Content-Type"]).toBe("application/json");
    });
  });
});
