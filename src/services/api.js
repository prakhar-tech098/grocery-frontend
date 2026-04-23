import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401 (token expired)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:    (data) => API.post("/api/auth/login", data),
  register: (data) => API.post("/api/auth/register", data),
};

// ─── Products ─────────────────────────────────────────────────────────────────
export const productAPI = {
  getAll:    (params) => API.get("/api/products", { params }),
  getById:   (id)     => API.get(`/api/products/${id}`),
  create:    (data)   => API.post("/api/products", data),
  update:    (id, data) => API.put(`/api/products/${id}`, data),
  delete:    (id)     => API.delete(`/api/products/${id}`),
};

// ─── Inventory ────────────────────────────────────────────────────────────────
export const inventoryAPI = {
  getAll:      ()           => API.get("/api/inventory"),
  getLowStock: ()           => API.get("/api/inventory/low-stock"),
  update:      (id, data)   => API.put(`/api/inventory/product/${id}`, data),
};

// ─── Orders ───────────────────────────────────────────────────────────────────
export const orderAPI = {
  getAll:  ()     => API.get("/api/orders"),
  getById: (id)   => API.get(`/api/orders/${id}`),
  create:  (data) => API.post("/api/orders", data),
  cancel:  (id)   => API.put(`/api/orders/${id}/cancel`),
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats: () => API.get("/api/dashboard/stats"),
};

// ─── Analytics (AI features) ──────────────────────────────────────────────────
export const analyticsAPI = {
  getSalesReport:       (days = 30)    => API.get(`/api/analytics/sales?days=${days}`),
  getDemandForecasts:   ()             => API.get("/api/analytics/demand"),
  getRecommendations:   (productId)    => API.get(`/api/analytics/recommendations/${productId}`),
  getAllRecommendations: ()             => API.get("/api/analytics/recommendations"),
};

export default API;
