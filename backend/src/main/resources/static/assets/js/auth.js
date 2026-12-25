/* LibrairiePro - Auth helper */

function requireAuth() {
  if (!Auth.isLoggedIn()) {
    window.location.href = "/login.html";
    return false;
  }
  return true;
}

function redirectIfLoggedIn() {
  if (Auth.isLoggedIn()) {
    window.location.href = "/dashboard.html";
  }
}

async function login(username, password) {
  const data = await Api.post("/api/auth/login", { username, password });
  Auth.setToken(data.token);
  Auth.setUser({
    username: data.username,
    fullName: data.fullName,
    roles: data.roles,
    permissions: data.permissions || [],
    mustChangePassword: data.mustChangePassword || false
  });
  return data;
}

function mountUserBadge(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const user = Auth.getUser();
  if (!user) return;
  el.innerHTML = `
    <span class="text-muted" style="font-size:13px;">
      مرحبًا، <strong>${user.fullName || user.username}</strong>
    </span>
  `;
}
