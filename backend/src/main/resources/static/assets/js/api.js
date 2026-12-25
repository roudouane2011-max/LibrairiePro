/* LibrairiePro - API helper */

const TOKEN_KEY = "librairiepro.token";
const USER_KEY  = "librairiepro.user";

const Auth = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },
  setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  setUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  isLoggedIn() {
    return !!this.getToken();
  },
  hasRole(role) {
    const user = this.getUser();
    if (!user || !user.roles) return false;
    return user.roles.includes(role);
  },
  hasAnyRole(...roles) {
    const user = this.getUser();
    if (!user || !user.roles) return false;
    const flat = roles.flat();
    return flat.some(r => user.roles.includes(r));
  },
  hasPermission(permission) {
    const user = this.getUser();
    if (!user) return false;
    const roles = user.roles || [];
    if (roles.includes("ROLE_ADMIN")) return true;
    let perms = user.permissions;
    if (!perms || !Array.isArray(perms) || perms.length === 0) {
      if (roles.includes("ROLE_MANAGER")) {
        perms = [
          "SALES_POS_VIEW", "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT", "SALES_CANCEL_RETURN",
          "PRODUCTS_VIEW", "PRODUCTS_MANAGE", "PRICES_MANAGE", "STOCK_VIEW", "PURCHASES_MANAGE", "STOCK_ADJUST",
          "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
          "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
          "REGISTERS_MANAGE", "TEMPLATES_MANAGE", "PRINT_SETTINGS_MANAGE", "SETTINGS_MANAGE",
          "VIEW_REPORTS", "MANAGE_SETTINGS", "DEVICE_VIEW", "EXPORT_DATA"
        ];
      } else if (roles.includes("ROLE_ACCOUNTANT")) {
        perms = [
          "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
          "PRODUCTS_VIEW", "STOCK_VIEW", "PURCHASES_MANAGE",
          "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
          "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
          "PRINT_SETTINGS_MANAGE", "VIEW_REPORTS", "EXPORT_DATA"
        ];
      } else {
        perms = [
          "SALES_POS_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
          "PRODUCTS_VIEW", "STOCK_VIEW"
        ];
      }
    }
    if (Array.isArray(permission)) {
      return permission.some(p => perms.includes(p));
    }
    return perms.includes(permission);
  },
  hasAnyPermission(...permissions) {
    return this.hasPermission(permissions.flat());
  },
  logout() {
    this.clear();
    window.location.href = "/login.html";
  }
};

async function apiFetch(path, options = {}) {
  const headers = options.headers || {};
  headers["Content-Type"] = headers["Content-Type"] || "application/json";

  const token = Auth.getToken();
  if (token) headers["Authorization"] = "Bearer " + token;

  const response = await fetch(path, { ...options, headers });

  if (response.status === 401) {
    Auth.clear();
    if (!window.location.pathname.endsWith("login.html")) {
      window.location.href = "/login.html";
    }
    throw new Error("Unauthorized");
  }

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = (body && body.message) || body || ("HTTP " + response.status);
    throw new Error(message);
  }
  return body;
}

const Api = {
  get:   (path)       => apiFetch(path),
  post:  (path, body) => apiFetch(path, { method: "POST",   body: JSON.stringify(body) }),
  put:   (path, body) => apiFetch(path, { method: "PUT",    body: JSON.stringify(body) }),
  patch: (path, body) => apiFetch(path, { method: "PATCH",  body: JSON.stringify(body) }),
  del:   (path)       => apiFetch(path, { method: "DELETE" })
};
