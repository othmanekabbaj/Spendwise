import apiClient from "./client";

export interface Transaction {
  id: string;
  user_id: string;
  amount_centimes: number;
  currency: string;
  type: "expense" | "income";
  category: string;
  subcategory?: string;
  merchant_name: string;
  description?: string;
  date: string;
  emotion_tag?: "planned" | "impulse" | "happy" | "stressed" | "regret";
  is_recurring?: boolean;
  frequency?: "daily" | "weekly" | "monthly" | "yearly" | "custom";
  interval?: number;
  end_date?: string;
  anomaly_score?: number;
  anomaly_explained?: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  total: number;
  has_more: boolean;
}

export interface CreateTransactionPayload {
  amount_centimes: number;
  currency?: string;
  type: "expense" | "income";
  category: string;
  merchant_name: string;
  date: string;
  description?: string;
  emotion_tag?: string;
  is_recurring?: boolean;
  frequency?: string;
  interval?: number;
  end_date?: string;
}

export interface ListTransactionsParams {
  category?: string;
  type?: "expense" | "income";
  limit?: number;
  offset?: number;
  year?: number;
  month?: number;
  day?: number;
}

export interface MonthlyTrendItem {
  month: string;
  expense_centimes: number;
  income_centimes: number;
  category_breakdown: CategoryBreakdownItem[];
}

export interface CategoryBreakdownItem {
  label: string;
  val_centimes: number;
  pct: number;
  color: string;
  icon?: string;
}

export interface TransactionSummaryResponse {
  monthly_trend: MonthlyTrendItem[];
  category_breakdown: CategoryBreakdownItem[];
  current_month_total_expense_centimes: number;
  current_month_total_income_centimes: number;
}

export const transactionsApi = {
  list: (params?: ListTransactionsParams) =>
    apiClient.get<TransactionListResponse>("/transactions", { params }),

  get: (id: string) =>
    apiClient.get<Transaction>(`/transactions/${id}`),

  create: (payload: CreateTransactionPayload) =>
    apiClient.post<Transaction>("/transactions", payload),

  update: (id: string, payload: Partial<CreateTransactionPayload>) =>
    apiClient.put<Transaction>(`/transactions/${id}`, payload),

  delete: (id: string) =>
    apiClient.delete(`/transactions/${id}`),

  getSummary: () =>
    apiClient.get<TransactionSummaryResponse>("/transactions/summary"),
};

/** Convert centimes to display string e.g. 10050 → "100.50" */
export function formatAmount(centimes: number, currency = "MAD"): string {
  return `${(centimes / 100).toFixed(2)} ${currency}`;
}