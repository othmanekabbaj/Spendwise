import apiClient from "./client";

export type CategoryType = "expense" | "income" | "both";

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon?: string;
  description?: string;
  type: CategoryType;
  created_at: string;
  updated_at: string;
}

export interface CreateCategoryPayload {
  name: string;
  color?: string;
  icon?: string;
  description?: string;
  type?: CategoryType;
}

export interface CategorySuggestion {
  category: string;
  confidence: number;
}

export const categoriesApi = {
  list: async (type?: CategoryType) =>
    (
      await apiClient.get<Category[]>("/categories", {
        params: type ? { type } : undefined,
      })
    ).data,

  create: async (payload: CreateCategoryPayload) =>
    (await apiClient.post<Category>("/categories", payload)).data,

  get: async (id: string) =>
    (await apiClient.get<Category>(`/categories/${id}`)).data,

  update: async (id: string, payload: Partial<CreateCategoryPayload>) =>
    (await apiClient.put<Category>(`/categories/${id}`, payload)).data,

  delete: async (id: string) =>
    (await apiClient.delete(`/categories/${id}`)).data,

  suggest: async (query: string) =>
    (
      await apiClient.get<CategorySuggestion>(
        `/categories/suggest?q=${encodeURIComponent(query)}`,
      )
    ).data,
};
