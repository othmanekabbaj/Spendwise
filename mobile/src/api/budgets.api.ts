import apiClient from "./client";

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  limit_amount_centimes: number;
  period: "monthly";
  alert_at: number;
  current_spend_centimes: number;
  created_at: string;
  updated_at: string;
}

export interface CreateBudgetPayload {
  category: string;
  limit_amount_centimes: number;
  alert_at?: number;
}

export const budgetsApi = {
  list: () => apiClient.get<Budget[]>("/budgets"),
  create: (payload: CreateBudgetPayload) =>
    apiClient.post<Budget>("/budgets", payload),
  update: (id: string, payload: Partial<CreateBudgetPayload>) =>
    apiClient.put<Budget>(`/budgets/${id}`, payload),
  delete: (id: string) => apiClient.delete(`/budgets/${id}`),
};