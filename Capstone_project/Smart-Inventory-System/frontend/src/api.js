import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

const API = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Attach JWT Bearer token to every request when signed in
API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("stockflow_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Notify app on 401 Unauthorized (token expired / invalid)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthEndpoint = error.config?.url?.includes("/auth/login") || error.config?.url?.includes("/auth/register");
    if (status === 401 && !isAuthEndpoint) {
      sessionStorage.removeItem("stockflow_token");
      window.dispatchEvent(new CustomEvent("stockflow:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error.response) {
    return "Cannot reach backend server. Ensure MySQL and the Spring Boot API are running on port 8080.";
  }
  const data = error.response.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return Array.isArray(data.message) ? data.message.join("; ") : data.message;
  if (data?.error) return data.error;
  return fallback;
};

// Auth & Users
export const loginApi = (payload) => API.post("/auth/login", payload);
export const registerApi = (payload) => API.post("/auth/register", payload);
export const getMeApi = () => API.get("/auth/me");
export const updateProfileApi = (payload) => API.put("/auth/profile", payload);
export const changePasswordApi = (payload) => API.put("/auth/change-password", payload);
export const getUsersApi = () => API.get("/auth/users");
export const updateUserRoleApi = (id, role) => API.put(`/auth/users/${id}/role`, null, { params: { role } });
export const updateUserStatusApi = (id, active) => API.put(`/auth/users/${id}/status`, null, { params: { active } });

// Dashboard & Reports
export const getDashboardSummary = () => API.get("/dashboard/summary");
export const getReportsOverview = () => API.get("/reports/overview");

// Products & Categories
export const getProducts = () => API.get("/products");
export const getProductsPaged = (params) => API.get("/products/paged", { params });
export const getProductById = (id) => API.get(`/products/${id}`);
export const createProduct = (data) => API.post("/products", data);
export const updateProduct = (id, data) => API.put(`/products/${id}`, data);
export const deleteProduct = (id) => API.delete(`/products/${id}`);
export const getLowStockProducts = () => API.get("/products/low-stock");

export const getCategories = () => API.get("/categories");
export const createCategory = (data) => API.post("/categories", data);
export const updateCategory = (id, data) => API.put(`/categories/${id}`, data);
export const deleteCategory = (id) => API.delete(`/categories/${id}`);

// Suppliers
export const getSuppliers = () => API.get("/suppliers");
export const searchSuppliers = (name) => API.get("/suppliers/search", { params: { name } });
export const createSupplier = (data) => API.post("/suppliers", data);
export const updateSupplier = (id, data) => API.put(`/suppliers/${id}`, data);
export const deleteSupplier = (id) => API.delete(`/suppliers/${id}`);

// Warehouses & Inventory
export const getWarehouses = () => API.get("/warehouses");
export const searchWarehousesByLocation = (location) =>
  API.get("/warehouses/search/location", { params: { location } });
export const createWarehouse = (data) => API.post("/warehouses", data);
export const updateWarehouse = (id, data) => API.put(`/warehouses/${id}`, data);
export const deleteWarehouse = (id) => API.delete(`/warehouses/${id}`);
export const getInventoryByWarehouse = (warehouseId) => API.get(`/inventory/warehouse/${warehouseId}`);
export const getInventoryByProduct = (productId) => API.get(`/inventory/product/${productId}`);

// Stock Movements
export const getStockMovementViews = () => API.get("/stock/views");
export const getStockMovementsByProduct = (productId) => API.get(`/stock/product/${productId}`);
export const recordStockMovement = (payload) => API.post("/stock/movement", payload);

// Purchase Orders
export const getPurchaseOrders = () => API.get("/purchase-orders");
export const getPurchaseOrderViews = () => API.get("/purchase-orders/views");
export const createPurchaseOrder = (data) => API.post("/purchase-orders", data);
export const approvePurchaseOrder = (id) => API.put(`/purchase-orders/${id}/approve`);
export const cancelPurchaseOrder = (id) => API.put(`/purchase-orders/${id}/cancel`);
export const receivePurchaseOrder = (id) => API.put(`/purchase-orders/${id}/receive`);
export const deletePurchaseOrder = (id) => API.delete(`/purchase-orders/${id}`);

// Notifications & Alerts
export const getNotifications = () => API.get("/notifications");
export const getActiveAlerts = () => API.get("/notifications/alerts/active");
export const getResolvedAlerts = () => API.get("/notifications/alerts/resolved");
export const getNotificationCounts = () => API.get("/notifications/counts");
export const markNotificationRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.put("/notifications/read-all");
export const resolveAlert = (id) => API.put(`/notifications/${id}/resolve`);
export const deleteNotification = (id) => API.delete(`/notifications/${id}`);

export default API;
