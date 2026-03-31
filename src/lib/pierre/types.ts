// Pierre API response envelope
export interface PierreResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
  error?: string;
  message?: string;
}

// Accounts
export interface PierreAccount {
  id: string;
  name: string;
  type: "BANK" | "CREDIT" | "INVESTMENT" | "LOAN";
  subtype: string;
  number: string;
  currencyCode: string;
  balance: string;
  owner: string;
  marketingName: string | null;
  customName: string | null;
  bankData: Record<string, unknown> | null;
  creditData: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

// Balance
export interface PierreBalance {
  total_balance: number;
  accounts: Array<{
    name: string;
    balance: string;
    account_type: string;
    account_subtype: string;
  }>;
}

// Transactions
export interface PierreTransaction {
  id: string;
  account_id: string;
  description: string;
  category: string;
  currency_code: string;
  amount: string;
  date: string;
  type: "DEBIT" | "CREDIT";
  status: "POSTED" | "PENDING";
  account_name: string;
  account_type: string;
  account_subtype: string;
  item_bank_name: string;
  payment_data: unknown;
  merchant: { name: string | null; category: string | null } | null;
}

// Sync
export interface PierreSyncResult {
  details: Record<string, { count: number; items: unknown[] }>;
}
