import { describe, it, expect, beforeEach, vi } from "vitest";
import type {
  PierreAccount,
  PierreBalance,
  PierreTransaction,
  PierreSyncResult,
} from "@/lib/pierre/types";

// Mock the pierre client module
vi.mock("@/lib/pierre/client", () => ({
  getAccounts: vi.fn(),
  getBalance: vi.fn(),
  getTransactions: vi.fn(),
  triggerManualSync: vi.fn(),
}));

// Mock the db queries module
vi.mock("@/lib/db/queries", () => ({
  upsertAccount: vi.fn(),
  upsertTransaction: vi.fn(),
  upsertBalanceHistory: vi.fn(),
  logSync: vi.fn(),
}));

import * as pierre from "@/lib/pierre/client";
import * as db from "@/lib/db/queries";
import { syncAll, triggerPierreSync } from "@/lib/sync";

const mockPierre = pierre as {
  getAccounts: ReturnType<typeof vi.fn>;
  getBalance: ReturnType<typeof vi.fn>;
  getTransactions: ReturnType<typeof vi.fn>;
  triggerManualSync: ReturnType<typeof vi.fn>;
};
const mockDb = db as {
  upsertAccount: ReturnType<typeof vi.fn>;
  upsertTransaction: ReturnType<typeof vi.fn>;
  upsertBalanceHistory: ReturnType<typeof vi.fn>;
  logSync: ReturnType<typeof vi.fn>;
};

function makePierreAccount(overrides: Partial<PierreAccount> = {}): PierreAccount {
  return {
    id: "acc-1",
    name: "Nubank",
    type: "BANK",
    subtype: "CHECKING_ACCOUNT",
    number: "12345",
    currencyCode: "BRL",
    balance: "1000.50",
    owner: "User",
    marketingName: "Nu Conta",
    customName: "My Nubank",
    bankData: null,
    creditData: null,
    createdAt: "2024-01-01",
    updatedAt: "2024-06-01",
    ...overrides,
  };
}

function makePierreTransaction(overrides: Partial<PierreTransaction> = {}): PierreTransaction {
  return {
    id: "tx-1",
    account_id: "acc-1",
    description: "Supermercado",
    category: "Food",
    currency_code: "BRL",
    amount: "-100.00",
    date: "2024-06-15T00:00:00Z",
    type: "DEBIT",
    status: "POSTED",
    account_name: "Nubank",
    account_type: "BANK",
    account_subtype: "CHECKING",
    item_bank_name: "Nu Pagamentos",
    payment_data: null,
    merchant: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("syncAll", () => {
  it("syncs accounts, transactions, and balance successfully", async () => {
    const accounts = [makePierreAccount()];
    const transactions = [makePierreTransaction()];
    const balance: PierreBalance = {
      total_balance: 50000,
      accounts: [{ name: "Nubank", balance: "50000", account_type: "BANK", account_subtype: "CHECKING" }],
    };

    mockPierre.getAccounts.mockResolvedValue(accounts);
    mockPierre.getTransactions.mockResolvedValue(transactions);
    mockPierre.getBalance.mockResolvedValue(balance);

    const result = await syncAll();

    expect(result.accounts).toBe(1);
    // Transactions are fetched in yearly chunks (5 years), so 1 tx * 5 chunks = 5
    expect(result.transactions).toBe(5);
    expect(result.balance).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("calls upsertAccount with correct mapped fields", async () => {
    const account = makePierreAccount({
      id: "a-123",
      name: "Itau",
      customName: "My Itau",
      type: "CREDIT",
      subtype: "CREDIT_CARD",
      balance: "5000.00",
      currencyCode: "BRL",
      marketingName: "Itaucard",
      bankData: { foo: "bar" },
      creditData: { limit: 10000 },
    });

    mockPierre.getAccounts.mockResolvedValue([account]);
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertAccount).toHaveBeenCalledWith({
      account_id: "a-123",
      provider_code: "Itau",
      account_name: "My Itau",
      account_type: "CREDIT",
      account_subtype: "CREDIT_CARD",
      balance: 5000,
      currency_code: "BRL",
      marketing_name: "Itaucard",
      extra_data: JSON.stringify({ bankData: { foo: "bar" }, creditData: { limit: 10000 } }),
    });
  });

  it("uses account.name when customName is null", async () => {
    const account = makePierreAccount({ name: "Banco X", customName: null });

    mockPierre.getAccounts.mockResolvedValue([account]);
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertAccount).toHaveBeenCalledWith(
      expect.objectContaining({ account_name: "Banco X" })
    );
  });

  it("calls upsertTransaction with correct mapped fields", async () => {
    const tx = makePierreTransaction({
      id: "t-456",
      description: "Amazon",
      category: "Shopping",
      currency_code: "BRL",
      amount: "-250.99",
      date: "2024-06-20T12:30:00Z",
      type: "DEBIT",
      status: "POSTED",
      account_name: "Nubank",
      account_type: "BANK",
      account_subtype: "CHECKING",
      item_bank_name: "Nu Pagamentos",
    });

    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockResolvedValue([tx]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertTransaction).toHaveBeenCalledWith({
      id: "t-456",
      description: "Amazon",
      category: "Shopping",
      currency_code: "BRL",
      amount: -250.99,
      balance: 0,
      date: "2024-06-20",
      type: "DEBIT",
      status: "POSTED",
      account_name: "Nubank",
      account_type: "BANK",
      account_subtype: "CHECKING",
      account_marketing_name: "Nu Pagamentos",
    });
  });

  it("slices date to first 10 characters", async () => {
    const tx = makePierreTransaction({ date: "2024-12-31T23:59:59.999Z" });

    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockResolvedValue([tx]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2024-12-31" })
    );
  });

  it("calls upsertBalanceHistory with correct data", async () => {
    const balance: PierreBalance = {
      total_balance: 75000,
      accounts: [
        { name: "Nubank", balance: "50000", account_type: "BANK", account_subtype: "CHECKING" },
        { name: "Itau", balance: "25000", account_type: "BANK", account_subtype: "SAVINGS" },
      ],
    };

    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue(balance);

    await syncAll();

    expect(mockDb.upsertBalanceHistory).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      75000,
      JSON.stringify(balance.accounts)
    );
  });

  it("logs successful syncs", async () => {
    mockPierre.getAccounts.mockResolvedValue([makePierreAccount()]);
    mockPierre.getTransactions.mockResolvedValue([makePierreTransaction()]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 100, accounts: [] });

    await syncAll();

    expect(mockDb.logSync).toHaveBeenCalledWith("accounts", "success", 1);
    expect(mockDb.logSync).toHaveBeenCalledWith("transactions", "success", 5);
    expect(mockDb.logSync).toHaveBeenCalledWith("balance", "success", 1);
  });

  // ── Error handling ──

  it("continues syncing when accounts sync fails", async () => {
    mockPierre.getAccounts.mockRejectedValue(new Error("Network error"));
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    const result = await syncAll();

    expect(result.accounts).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("Accounts sync failed");
    expect(result.errors[0]).toContain("Network error");
    // Transactions and balance should still be attempted
    expect(result.balance).toBe(true);
    expect(mockDb.logSync).toHaveBeenCalledWith("accounts", "error", 0, "Network error");
  });

  it("continues syncing when transactions sync fails", async () => {
    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockRejectedValue(new Error("Timeout"));
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    const result = await syncAll();

    expect(result.transactions).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("Transactions sync failed");
    expect(mockDb.logSync).toHaveBeenCalledWith("transactions", "error", 0, "Timeout");
  });

  it("continues syncing when balance sync fails", async () => {
    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockRejectedValue(new Error("API down"));

    const result = await syncAll();

    expect(result.balance).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("Balance sync failed");
    expect(mockDb.logSync).toHaveBeenCalledWith("balance", "error", 0, "API down");
  });

  it("handles all three syncs failing", async () => {
    mockPierre.getAccounts.mockRejectedValue(new Error("fail 1"));
    mockPierre.getTransactions.mockRejectedValue(new Error("fail 2"));
    mockPierre.getBalance.mockRejectedValue(new Error("fail 3"));

    const result = await syncAll();

    expect(result.accounts).toBe(0);
    expect(result.transactions).toBe(0);
    expect(result.balance).toBe(false);
    expect(result.errors).toHaveLength(3);
  });

  it("handles non-Error thrown values", async () => {
    mockPierre.getAccounts.mockRejectedValue("string error");
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    const result = await syncAll();

    expect(result.errors[0]).toContain("Unknown error");
    expect(mockDb.logSync).toHaveBeenCalledWith("accounts", "error", 0, "Unknown error");
  });

  it("syncs multiple accounts and transactions", async () => {
    const accounts = [
      makePierreAccount({ id: "a1", name: "Bank A" }),
      makePierreAccount({ id: "a2", name: "Bank B" }),
      makePierreAccount({ id: "a3", name: "Bank C" }),
    ];
    const transactions = [
      makePierreTransaction({ id: "t1" }),
      makePierreTransaction({ id: "t2" }),
    ];

    mockPierre.getAccounts.mockResolvedValue(accounts);
    mockPierre.getTransactions.mockResolvedValue(transactions);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    const result = await syncAll();

    expect(result.accounts).toBe(3);
    // 2 transactions * 5 yearly chunks = 10
    expect(result.transactions).toBe(10);
    expect(mockDb.upsertAccount).toHaveBeenCalledTimes(3);
    expect(mockDb.upsertTransaction).toHaveBeenCalledTimes(10);
  });

  it("uses empty string for marketing_name when null", async () => {
    const account = makePierreAccount({ marketingName: null });
    mockPierre.getAccounts.mockResolvedValue([account]);
    mockPierre.getTransactions.mockResolvedValue([]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertAccount).toHaveBeenCalledWith(
      expect.objectContaining({ marketing_name: "" })
    );
  });

  it("uses empty string for account_marketing_name when item_bank_name is falsy", async () => {
    const tx = makePierreTransaction({ item_bank_name: "" as unknown as string });
    mockPierre.getAccounts.mockResolvedValue([]);
    mockPierre.getTransactions.mockResolvedValue([tx]);
    mockPierre.getBalance.mockResolvedValue({ total_balance: 0, accounts: [] });

    await syncAll();

    expect(mockDb.upsertTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ account_marketing_name: "" })
    );
  });
});

describe("triggerPierreSync", () => {
  it("delegates to pierre.triggerManualSync", async () => {
    const mockResult: PierreSyncResult = {
      details: { accounts: { count: 3, items: [] } },
    };
    mockPierre.triggerManualSync.mockResolvedValue(mockResult);

    const result = await triggerPierreSync();

    expect(mockPierre.triggerManualSync).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockResult);
  });
});
