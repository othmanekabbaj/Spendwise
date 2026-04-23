import apiClient from "./client";

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  target_amount_centimes: number;
  current_amount_centimes: number;
  deadline?: string;
  status: "active" | "completed" | "paused";
  projected_completion_date?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateGoalPayload {
  title: string;
  target_amount_centimes: number;
  deadline?: string;
}

export const goalsApi = {
  list: () => apiClient.get<Goal[]>("/goals"),
  get: (id: string) => apiClient.get<Goal>(`/goals/${id}`),
  create: (payload: CreateGoalPayload) =>
    apiClient.post<Goal>("/goals", payload),
  update: (id: string, payload: Partial<CreateGoalPayload>) =>
    apiClient.put<Goal>(`/goals/${id}`, payload),
  delete: (id: string) => apiClient.delete(`/goals/${id}`),
  contribute: (id: string, amount_centimes: number) =>
    apiClient.post<Goal>(`/goals/${id}/contribute`, { amount_centimes }),
};