const getApiUrl = () => {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    return `http://${window.location.hostname}:8000/api`;
  }
  return 'http://localhost:8000/api';
};

const API_URL = getApiUrl();

class ApiClient {
  private getToken() {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('erp_token');
    }
    return null;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as any) || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.body instanceof FormData) {
      delete headers['Content-Type'];
    }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        if (response.status === 401 && endpoint !== '/auth/login') {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('erp_token');
            window.location.href = '/login';
          }
        }
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP error ${response.status}`);
      }

      return await response.json().catch(() => ({}));
    } catch (error: any) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  }

  // ── Auth ─────────────────────────────────────────────────────────────────
  async login(formData: FormData) {
    const params = new URLSearchParams();
    formData.forEach((value, key) => {
      params.append(key, value.toString());
    });
    return this.request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });
  }

  async getMe() { return this.request('/auth/me'); }
  async listUsers() { return this.request('/auth/users'); }
  async registerUser(data: any) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(data) });
  }

  // ── Inventory ─────────────────────────────────────────────────────────────
  async getParts(params?: Record<string, any>) {
    const clean: Record<string, string> = {};
    if (params) {
      Object.keys(params).forEach(k => {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          clean[k] = String(params[k]);
        }
      });
    }
    const q = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return this.request(`/inventory/parts${q}`);
  }

  async createPart(data: any) {
    return this.request('/inventory/parts', { method: 'POST', body: JSON.stringify(data) });
  }

  async updatePart(partId: number, data: any) {
    return this.request(`/inventory/parts/${partId}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deletePart(partId: number) {
    return this.request(`/inventory/parts/${partId}`, { method: 'DELETE' });
  }

  async adjustStock(partId: number, data: any) {
    return this.request(`/inventory/parts/${partId}/adjust`, { method: 'POST', body: JSON.stringify(data) });
  }

  async getCategories() { return this.request('/inventory/categories'); }
  async getWarehouses() { return this.request('/inventory/warehouses'); }
  async getMovements() { return this.request('/inventory/movements'); }

  // ── Orders ────────────────────────────────────────────────────────────────
  async getOrders(params?: Record<string, any>) {
    const clean: Record<string, string> = {};
    if (params) {
      Object.keys(params).forEach(k => {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          clean[k] = String(params[k]);
        }
      });
    }
    const q = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return this.request(`/orders${q}`);
  }

  async createOrder(data: any) {
    return this.request('/orders', { method: 'POST', body: JSON.stringify(data) });
  }

  async getOrder(orderId: number) { return this.request(`/orders/${orderId}`); }

  async updateOrderStatus(orderId: number, data: any) {
    return this.request(`/orders/${orderId}/status`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async cancelOrder(orderId: number) {
    return this.request(`/orders/${orderId}`, { method: 'DELETE' });
  }

  // ── Customers ─────────────────────────────────────────────────────────────
  async getCustomers(params?: Record<string, any>) {
    const clean: Record<string, string> = {};
    if (params) {
      Object.keys(params).forEach(k => {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          clean[k] = String(params[k]);
        }
      });
    }
    const q = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return this.request(`/customers${q}`);
  }

  async createCustomer(data: any) {
    return this.request('/customers', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateCustomer(id: number, data: any) {
    return this.request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteCustomer(id: number) {
    return this.request(`/customers/${id}`, { method: 'DELETE' });
  }

  // ── Suppliers ─────────────────────────────────────────────────────────────
  async getSuppliers(params?: Record<string, any>) {
    const clean: Record<string, string> = {};
    if (params) {
      Object.keys(params).forEach(k => {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          clean[k] = String(params[k]);
        }
      });
    }
    const q = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return this.request(`/suppliers${q}`);
  }

  async createSupplier(data: any) {
    return this.request('/suppliers', { method: 'POST', body: JSON.stringify(data) });
  }

  async updateSupplier(id: number, data: any) {
    return this.request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async deleteSupplier(id: number) {
    return this.request(`/suppliers/${id}`, { method: 'DELETE' });
  }

  // ── Dashboard ─────────────────────────────────────────────────────────────
  async getDashboardStats() { return this.request('/dashboard/stats'); }

  // ── Generic ───────────────────────────────────────────────────────────────
  async get(url: string) { return this.request(url); }
  async post(url: string, body: any) {
    return this.request(url, { method: 'POST', body: JSON.stringify(body) });
  }
  async put(url: string, body: any) {
    return this.request(url, { method: 'PUT', body: JSON.stringify(body) });
  }
  async delete(url: string) { return this.request(url, { method: 'DELETE' }); }
}

export const api = new ApiClient();
