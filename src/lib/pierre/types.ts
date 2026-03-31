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
  accountId: string;
  providerCode: string;
  accountName: string;
  accountType: "BANK" | "CREDIT" | "INVESTMENT" | "LOAN";
  accountSubtype:
    | "CHECKING_ACCOUNT"
    | "SAVINGS_ACCOUNT"
    | "CREDIT_CARD"
    | "PAYMENT_ACCOUNT";
  accountBalance: number;
  accountCurrencyCode: string;
  accountMarketingName: string;
  bankData?: {
    availableBalance?: number;
    blockedBalance?: number;
    overdraftLimit?: number;
  };
  creditData?: {
    creditLimit?: number;
    availableCreditLimit?: number;
    usedCreditLimit?: number;
    billDueDate?: string;
    billMinimumAmount?: number;
    billTotalAmount?: number;
  };
}

// Balance
export interface PierreBalance {
  totalBalance: number;
  currency: string;
  accounts: Array<{
    accountId: string;
    accountName: string;
    balance: number;
    providerCode: string;
  }>;
}

// Transactions
export interface PierreTransaction {
  id: string;
  description: string;
  category: string;
  currency_code: string;
  amount: number;
  balance: number;
  date: string;
  type: "DEBIT" | "CREDIT";
  status: "POSTED" | "PENDING";
  account_name: string;
  account_type: string;
  account_subtype: string;
  account_marketing_name: string;
}

export interface PierreTransactionsResponse {
  transactions: PierreTransaction[];
  summary?: {
    total_spent: number;
    total_received: number;
    by_category: Record<string, number>;
    top_transactions: PierreTransaction[];
  };
}

// Categories
export interface PierreExpensiveCategory {
  category: string;
  totalAmount: number;
  formattedAmount: string;
}

export interface PierreCategoriesResponse {
  summary: {
    top3Categories: PierreExpensiveCategory[];
    totalExpenses: number;
  };
}

// Bills
export interface PierreBill {
  dueDate: string;
  totalAmount: number;
  minimumPaymentAmount: number;
  allowsInstallments: boolean;
}

// Installments
export interface PierreInstallment {
  description: string;
  amount: number;
  installmentNumber: number;
  totalInstallments: number;
  dueDate: string;
  category: string;
  status: string;
}

export interface PierrePurchase {
  purchaseDate: string;
  totalAmount: number;
  installments: PierreInstallment[];
}

// Sync
export interface PierreSyncResult {
  details: {
    completed: { count: number; items: unknown[] };
    inProgress: { count: number; items: unknown[] };
    needsUserInput: { count: number; items: unknown[] };
    loginErrors: { count: number; items: unknown[] };
    outdated: { count: number; items: unknown[] };
    partialSuccess: { count: number; items: unknown[] };
    failed: { count: number; items: unknown[] };
  };
}
