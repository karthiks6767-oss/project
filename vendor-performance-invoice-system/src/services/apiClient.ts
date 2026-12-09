/**
 * Spring Boot REST API integration configuration.
 * Currently backed by local sample data and browser persistence;
 * switch USE_REMOTE_API to true and set VITE_API_BASE_URL when connecting
 * to the Spring Boot backend (e.g., http://localhost:8080/api/v1).
 */
export const API_CONFIG = {
  USE_REMOTE_API: false,
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  TIMEOUT_MS: 10000,
} as const;

export const API_ENDPOINTS = {
  AUTH_LOGIN: '/auth/login',
  VENDORS: '/vendors',
  PURCHASE_ORDERS: '/purchase-orders',
  DELIVERIES: '/deliveries',
  GOODS_RECEIPTS: '/goods-receipts',
  INVOICES: '/invoices',
  PAYMENTS: '/payments',
  ANALYTICS: '/analytics/summary',
} as const;

export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit,
  fallbackFn?: () => T
): Promise<T> {
  if (!API_CONFIG.USE_REMOTE_API && fallbackFn) {
    return Promise.resolve(fallbackFn());
  }

  const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error (${response.status}): ${response.statusText}`);
  }

  return (await response.json()) as T;
}
