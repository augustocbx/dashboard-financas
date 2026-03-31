import type {
  PierreResponse,
  PierreAccount,
  PierreBalance,
  PierreTransaction,
  PierreSyncResult,
} from "./types";

const BASE_URL = "https://www.pierre.finance/tools/api";

function getApiKey(): string {
  const key = process.env.PIERRE_API_KEY;
  if (!key) throw new Error("PIERRE_API_KEY environment variable is not set");
  return key;
}

async function pierreRequest<T>(
  endpoint: string,
  params?: Record<string, string>,
  options?: { method?: string }
): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
  }

  const res = await fetch(url.toString(), {
    method: options?.method || "GET",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Pierre API error ${res.status}: ${body}`);
  }

  const json = (await res.json()) as PierreResponse<T>;
  if (!json.success) {
    throw new Error(`Pierre API error: ${json.message || json.error}`);
  }

  return json.data;
}

export async function getAccounts(): Promise<PierreAccount[]> {
  return pierreRequest<PierreAccount[]>("/get-accounts");
}

export async function getBalance(): Promise<PierreBalance> {
  return pierreRequest<PierreBalance>("/get-balance");
}

export async function getTransactions(params?: {
  startDate?: string;
  endDate?: string;
  categories?: string;
  accountType?: string;
}): Promise<PierreTransaction[]> {
  const queryParams: Record<string, string> = {};
  if (params?.startDate) queryParams.startDate = params.startDate;
  if (params?.endDate) queryParams.endDate = params.endDate;
  if (params?.categories) queryParams.categories = params.categories;
  if (params?.accountType) queryParams.accountType = params.accountType;

  return pierreRequest<PierreTransaction[]>("/get-transactions", queryParams);
}

export async function triggerManualSync(): Promise<PierreSyncResult> {
  return pierreRequest<PierreSyncResult>("/manual-update", undefined, {
    method: "POST",
  });
}
