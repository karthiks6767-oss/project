import { API_CONFIG } from './data.js';

const AUTH_STORAGE_KEY = 'vpims_auth_session_v1';

function getAuthToken() {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);
  const token = getAuthToken();

  try {
    const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.message || `API error ${res.status}`);
    }
    if (res.status === 204) return null;
    return res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  auth: {
    login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    registerVendor: (body) =>
      request('/auth/register-vendor', { method: 'POST', body: JSON.stringify(body) }),
  },
  vendors: {
    list: () => request('/vendors'),
    update: (id, body) => request(`/vendors/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => request(`/vendors/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
  purchaseOrders: {
    list: () => request('/purchase-orders'),
    create: (body) => request('/purchase-orders', { method: 'POST', body: JSON.stringify(body) }),
    respond: (id, body) =>
      request(`/purchase-orders/${encodeURIComponent(id)}/respond`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },
  deliveries: {
    list: () => request('/deliveries'),
    update: (poId, body) =>
      request(`/deliveries/${encodeURIComponent(poId)}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
  },
  goodsReceipts: {
    list: () => request('/goods-receipts'),
    create: (body) => request('/goods-receipts', { method: 'POST', body: JSON.stringify(body) }),
  },
  invoices: {
    list: () => request('/invoices'),
    submit: (body) => request('/invoices', { method: 'POST', body: JSON.stringify(body) }),
    review: (id, body) =>
      request(`/invoices/${encodeURIComponent(id)}/review`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },
  payments: {
    list: () => request('/payments'),
    settle: (id, body) =>
      request(`/payments/${encodeURIComponent(id)}/settle`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
  },
  ratings: {
    list: () => request('/ratings'),
    submit: (body) => request('/ratings', { method: 'POST', body: JSON.stringify(body) }),
  },
  comparison: {
    list: () => request('/comparison-profiles'),
    createProfile: (body) =>
      request('/comparison-profiles', { method: 'POST', body: JSON.stringify(body) }),
    addPriorDelivery: (vendorId, body) =>
      request(`/comparison-profiles/${encodeURIComponent(vendorId)}/deliveries`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
  analytics: {
    summary: () => request('/analytics/summary'),
  },
};
