/**
 * Core API client for the Asian Food Restaurant frontend.
 * Talks to the existing ASP.NET Core Web API on the SAME origin
 * (this page is served by the API's own wwwroot), so plain relative
 * "/api/..." calls are used — no CORS needed for normal use.
 */
const API_BASE = "/api";

const Auth = {
  TOKEN_KEY: "afr_token",
  USER_KEY: "afr_user",

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  },
  getUser() {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  isLoggedIn() {
    return !!this.getToken();
  },
  hasRole(role) {
    const u = this.getUser();
    return !!u && u.role === role;
  },
  save(authResponse) {
    localStorage.setItem(this.TOKEN_KEY, authResponse.token);
    localStorage.setItem(
      this.USER_KEY,
      JSON.stringify({
        userId: authResponse.userId,
        fullName: authResponse.fullName,
        email: authResponse.email,
        role: authResponse.role, // "Customer" | "Admin" | "Salesman"
        expiresAt: authResponse.expiresAt
      })
    );
  },
  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem("afr_cart_count");
  },
  /** Redirect to login if not authenticated. Returns true if OK to continue. */
  requireLogin(redirectTo) {
    if (!this.isLoggedIn()) {
      const back = encodeURIComponent(redirectTo || location.pathname + location.search);
      location.href = `/login.html?redirect=${back}`;
      return false;
    }
    return true;
  },
  /** Redirect to login (or home) if not the required role. */
  requireRole(role, loginPath) {
    if (!this.isLoggedIn()) {
      location.href = loginPath || "/login.html";
      return false;
    }
    if (!this.hasRole(role)) {
      alert(`This page is only for ${role} accounts.`);
      location.href = "/index.html";
      return false;
    }
    return true;
  }
};

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/**
 * Core request helper.
 * @param {string} path e.g. "/menuitems"
 * @param {object} options { method, body, auth }
 */
async function apiRequest(path, options = {}) {
  const { method = "GET", body, auth = false, query } = options;

  let url = `${API_BASE}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    if (qs) url += (url.includes("?") ? "&" : "?") + qs;
  }

  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = Auth.getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (networkErr) {
    throw new ApiError(
      "Could not reach the server. Is the API running?",
      0,
      null
    );
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      // Token missing/expired/invalid — clear it so the UI reflects reality.
      Auth.logout();
    }
    const message =
      (data && (data.message || data.title)) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }

  return data;
}

const Api = {
  // ---- Auth ----
  register: (dto) => apiRequest("/auth/register", { method: "POST", body: dto }),
  login: (dto) => apiRequest("/auth/login", { method: "POST", body: dto }),

  // ---- Categories ----
  getCategories: () => apiRequest("/categories"),
  createCategory: (dto) => apiRequest("/categories", { method: "POST", body: dto, auth: true }),
  updateCategory: (id, dto) => apiRequest(`/categories/${id}`, { method: "PUT", body: dto, auth: true }),
  deleteCategory: (id) => apiRequest(`/categories/${id}`, { method: "DELETE", auth: true }),

  // ---- Menu items ----
  getMenuItems: (query) => apiRequest("/menuitems", { query }),
  getMenuItem: (id) => apiRequest(`/menuitems/${id}`),
  createMenuItem: (dto) => apiRequest("/menuitems", { method: "POST", body: dto, auth: true }),
  updateMenuItem: (id, dto) => apiRequest(`/menuitems/${id}`, { method: "PUT", body: dto, auth: true }),
  deleteMenuItem: (id) => apiRequest(`/menuitems/${id}`, { method: "DELETE", auth: true }),

  // ---- Cart ----
  getCart: (couponCode) => apiRequest("/cart", { auth: true, query: { couponCode } }),
  addToCart: (dto) => apiRequest("/cart/items", { method: "POST", body: dto, auth: true }),
  updateCartItem: (menuItemId, dto) => apiRequest(`/cart/items/${menuItemId}`, { method: "PUT", body: dto, auth: true }),
  removeCartItem: (menuItemId) => apiRequest(`/cart/items/${menuItemId}`, { method: "DELETE", auth: true }),
  clearCart: () => apiRequest("/cart", { method: "DELETE", auth: true }),

  // ---- Orders ----
  checkout: (dto) => apiRequest("/orders/checkout", { method: "POST", body: dto, auth: true }),
  getMyOrders: () => apiRequest("/orders/mine", { auth: true }),
  trackOrder: (orderNumber) => apiRequest(`/orders/track/${encodeURIComponent(orderNumber)}`, { auth: true }),
  getAllOrders: (query) => apiRequest("/orders", { auth: true, query }),
  updateOrderStatus: (id, dto) => apiRequest(`/orders/${id}/status`, { method: "PUT", body: dto, auth: true }),
  assignSalesman: (id, dto) => apiRequest(`/orders/${id}/assign`, { method: "PUT", body: dto, auth: true }),

  // ---- Reservations ----
  createReservation: (dto) => apiRequest("/reservations", { method: "POST", body: dto, auth: true }),
  getMyReservations: () => apiRequest("/reservations/mine", { auth: true }),
  getAllReservations: () => apiRequest("/reservations", { auth: true }),
  updateReservationStatus: (id, dto) => apiRequest(`/reservations/${id}/status`, { method: "PUT", body: dto, auth: true }),

  // ---- Coupons ----
  getCoupons: () => apiRequest("/coupons", { auth: true }),
  validateCoupon: (dto) => apiRequest("/coupons/validate", { method: "POST", body: dto, auth: true }),
  createCoupon: (dto) => apiRequest("/coupons", { method: "POST", body: dto, auth: true }),
  updateCoupon: (id, dto) => apiRequest(`/coupons/${id}`, { method: "PUT", body: dto, auth: true }),
  deleteCoupon: (id) => apiRequest(`/coupons/${id}`, { method: "DELETE", auth: true }),

  // ---- Reviews ----
  getReviewsForItem: (menuItemId) => apiRequest(`/reviews/menuitem/${menuItemId}`),
  createReview: (dto) => apiRequest("/reviews", { method: "POST", body: dto, auth: true }),

  // ---- Admin ----
  getAdminDashboard: () => apiRequest("/admin/dashboard", { auth: true }),
  getCustomers: () => apiRequest("/admin/customers", { auth: true }),
  getSalesmen: () => apiRequest("/admin/salesmen", { auth: true }),
  createSalesman: (dto) => apiRequest("/admin/salesmen", { method: "POST", body: dto, auth: true }),
  toggleUserActive: (id) => apiRequest(`/admin/users/${id}/toggle-active`, { method: "PUT", auth: true }),

  // ---- Salesman ----
  getSalesmanDashboard: () => apiRequest("/salesman/dashboard", { auth: true }),
  getSalesmanOrders: () => apiRequest("/salesman/orders", { auth: true })
};
