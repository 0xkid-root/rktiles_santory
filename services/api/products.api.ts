import { apiClient } from "@/lib/axios";
import type { ApiProduct, ApiProductResponse, ApiProductsResponse } from "@/types/product.types";

/**
 * Products API module (shared Axios client). Reuses `apiClient`; no duplicate HTTP.
 * - GET /api/v1/products                       (all public products)
 * - GET /api/v1/products/category/:categoryId  (category `_id`, NOT slug)
 * - GET /api/v1/products/slug/:slug            (product by slug)
 * No other products endpoints in this phase.
 */
function toList(data: ApiProductsResponse | undefined): ApiProduct[] {
  const list = Array.isArray(data?.data) ? data.data : [];
  return list.filter((product): product is ApiProduct => !!product && typeof product.name === "string");
}

export async function getAllProducts(): Promise<ApiProduct[]> {
  const { data } = await apiClient.get<ApiProductsResponse>("/products");
  return toList(data);
}

export async function getProductsByCategory(categoryId: string): Promise<ApiProduct[]> {
  const { data } = await apiClient.get<ApiProductsResponse>(`/products/category/${encodeURIComponent(categoryId)}`);
  return toList(data);
}

export async function getProductBySlug(slug: string): Promise<ApiProduct | null> {
  const { data } = await apiClient.get<ApiProductResponse>(`/products/slug/${encodeURIComponent(slug)}`);
  const product = data?.data;
  return product && typeof product.name === "string" ? product : null;
}
