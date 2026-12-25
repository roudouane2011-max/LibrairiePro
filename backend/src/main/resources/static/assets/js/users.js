/* Users management page */

let USERS = [];
let ROLES = [];
let EDITING_ID = null;

const ROLE_LABELS = {
  "ROLE_ADMIN":      "مدير النظام",
  "ROLE_MANAGER":    "مدير",
  "ROLE_ACCOUNTANT": "محاسب",
  "ROLE_CASHIER":    "أمين صندوق"
};

function roleLabel(r) { return ROLE_LABELS[r] || r; }

async function loadRoles() {
  ROLES = await Api.get("/api/users/roles");
}

async function loadUsers() {
  const q = document.getElementById("searchInput").value.trim();
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("size", "500");
  const result = await Api.get("/api/users?" + params);
  USERS = result.content || [];
  renderUsersTable(USERS);
}

function renderUsersTable(list) {
  const c = document.getElementById("tableArea");
  if (!list.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>لا يوجد مستخدمون</h3></div></div>`;
    return;
  }

  const rows = list.map(u => `
    <tr>
      <td>${u.id}</td>
      <td><strong>${escapeHtml(u.username)}</strong></td>
      <td>${escapeHtml(u.fullName || "—")}</td>
      <td>${escapeHtml(u.email || "—")}</td>
      <td>${escapeHtml(u.phone || "—")}</td>
      <td>${(u.roles || []).map(r => `<span class="badge badge-muted">${roleLabel(r)}</span>`).join(" ")}</td>
      <td>${u.enabled ? '<span class="badge badge-success">نشط</span>' : '<span class="badge badge-danger">معطل</span>'}</td>
      <td>
        <button class="btn btn-outline" data-action="menu" data-id="${u.id}" title="تخصيص القائمة">🎨</button>
        <button class="btn btn-outline" data-action="edit" data-id="${u.id}">تعديل</button>
        <button class="btn btn-outline" data-action="pwd" data-id="${u.id}">كلمة المرور</button>
        <button class="btn btn-danger" data-action="delete" data-id="${u.id}">حذف</button>
      </td>
    </tr>`).join("");

  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>#</th><th>اسم المستخدم</th><th>الاسم الكامل</th><th>البريد</th><th>الهاتف</th><th>الأدوار</th><th>الحالة</th><th>إجراءات</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;

  c.querySelectorAll("[data-action='menu']").forEach(b =>
    b.addEventListener("click", () => { window.location.href = "/menu-settings.html?user=" + b.dataset.id; }));
  c.querySelectorAll("[data-action='edit']").forEach(b =>
    b.addEventListener("click", () => openEditModal(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='pwd']").forEach(b =>
    b.addEventListener("click", () => openResetPwd(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='delete']").forEach(b =>
    b.addEventListener("click", () => handleDelete(Number(b.dataset.id))));
}

function renderRoleCheckboxes(containerId, selected = []) {
  const el = document.getElementById(containerId);
  el.innerHTML = ROLES.map(r => `
    <label style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
      <input type="checkbox" value="${r.name}" ${selected.includes(r.name) ? "checked" : ""}>
      <span>${roleLabel(r.name)}</span>
    </label>`).join("");
}

function getCheckedRoles(containerId) {
  const el = document.getElementById(containerId);
  return Array.from(el.querySelectorAll("input[type=checkbox]:checked")).map(c => c.value);
}

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "مستخدم جديد";
  document.getElementById("userForm").reset();
  document.getElementById("formUsername").disabled = false;
  document.getElementById("formPassword").required = true;
  document.getElementById("formPasswordGroup").style.display = "";
  document.getElementById("formEnabled").checked = true;
  renderRoleCheckboxes("roleCheckboxes", ["ROLE_CASHIER"]);

  // Default: cashier template
  applyTemplate("cashier");

  showModal();
}

async function openEditModal(id) {
  const u = USERS.find(x => x.id === id);
  if (!u) return;
  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "تعديل مستخدم #" + id;
  document.getElementById("formUsername").value = u.username;
  document.getElementById("formUsername").disabled = true;
  document.getElementById("formFullName").value = u.fullName || "";
  document.getElementById("formEmail").value = u.email || "";
  document.getElementById("formPhone").value = u.phone || "";
  document.getElementById("formPassword").required = false;
  document.getElementById("formPasswordGroup").style.display = "none";
  document.getElementById("formEnabled").checked = !!u.enabled;
  renderRoleCheckboxes("roleCheckboxes", u.roles || []);

  // Load existing page permissions
  await loadUserPages(id);
  renderPagesList();

  showModal();
}

async function openResetPwd(id) {
  const u = USERS.find(x => x.id === id);
  if (!u) return;
  const newPwd = prompt(`كلمة مرور جديدة للمستخدم "${u.username}":`);
  if (!newPwd || newPwd.length < 4) {
    if (newPwd) toast("كلمة المرور قصيرة جدًا (4 على الأقل)", "error");
    return;
  }
  try {
    await Api.post(`/api/users/${id}/reset-password`, { newPassword: newPwd });
    toast("تم تغيير كلمة المرور", "success");
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

function showModal() { document.getElementById("modalBackdrop").classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();
  const roles = getCheckedRoles("roleCheckboxes");

  try {
    let userId = EDITING_ID;

    if (EDITING_ID) {
      // Update existing user
      await Api.put("/api/users/" + EDITING_ID, {
        fullName: document.getElementById("formFullName").value.trim() || null,
        email:    document.getElementById("formEmail").value.trim() || null,
        phone:    document.getElementById("formPhone").value.trim() || null,
        roles:    roles,
        enabled:  document.getElementById("formEnabled").checked
      });
      toast("تم تحديث المستخدم", "success");
    } else {
      // Create new user
      const created = await Api.post("/api/users", {
        username: document.getElementById("formUsername").value.trim(),
        password: document.getElementById("formPassword").value,
        fullName: document.getElementById("formFullName").value.trim() || null,
        email:    document.getElementById("formEmail").value.trim() || null,
        phone:    document.getElementById("formPhone").value.trim() || null,
        roles:    roles,
        enabled:  document.getElementById("formEnabled").checked
      });
      userId = created.id;
      toast("تم إنشاء المستخدم", "success");
    }

    // Save page permissions
    if (userId && Object.keys(SELECTED_PAGES).length > 0) {
      try {
        await saveUserPages(userId);
        toast("تم حفظ صلاحيات الصفحات", "success");
      } catch (err) {
        toast("تنبيه: فشل حفظ الصفحات — " + err.message, "warning");
      }
    }

    hideModal();
    await loadUsers();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

async function handleDelete(id) {
  const u = USERS.find(x => x.id === id);
  if (!u) return;
  if (!confirm(`حذف المستخدم "${u.username}"؟`)) return;
  try {
    await Api.del("/api/users/" + id);
    toast("تم الحذف", "success");
    await loadUsers();
  } catch (err) {
    toast("تعذّر الحذف: " + err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("المستخدمون");

  // Load master page list (for permission checkboxes)
  await loadAllPages();

  document.getElementById("pageContent").innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <input class="form-control" id="searchInput" placeholder="بحث بالاسم..." style="min-width:280px;">
      </div>
      <div class="toolbar-right">
        <button class="btn btn-outline" id="refreshBtn">تحديث</button>
        <button class="btn btn-primary" id="newBtn">+ مستخدم جديد</button>
      </div>
    </div>
    <div id="tableArea"></div>`;

  document.getElementById("newBtn").addEventListener("click", openCreateModal);
  document.getElementById("refreshBtn").addEventListener("click", loadUsers);
  document.getElementById("searchInput").addEventListener("input", debounce(loadUsers, 300));

  try {
    await loadRoles();
    await loadUsers();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
});

// ═══════════════════════════════════════════════════════════
//   User page permissions
// ═══════════════════════════════════════════════════════════

let ALL_PAGES = [];        // from server default menu
let SELECTED_PAGES = {};   // {pageHref: true/false}

const PAGE_TEMPLATES = {
  cashier: ["/pos.html", "/sales.html", "/customers.html"],
  accountant: [
    "/dashboard.html", "/reports.html", "/zakat.html",
    "/accounting.html", "/accounting-scf.html", "/accounting-reports.html",
    "/suppliers.html", "/customers.html", "/purchases.html", "/sales.html"
  ],
  manager: [
    "/dashboard.html", "/status.html",
    "/categories.html", "/units.html", "/brands.html", "/products.html",
    "/pos.html", "/sales.html", "/purchases.html", "/returns.html",
    "/inventory.html", "/customers.html", "/suppliers.html",
    "/reports.html", "/zakat.html"
  ],
  all: null,   // special: all pages
  none: []     // special: no pages
};

/** Load master page list from server */
async function loadAllPages() {
  try {
    const pages = await Api.get("/api/menu/my");
    ALL_PAGES = pages.map(p => ({
      pageHref: p.pageHref || p.href,
      label: p.label,
      icon: p.icon,
      adminOnly: p.adminOnly || false,
      sortOrder: p.sortOrder || 999
    })).sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    console.error("Failed to load pages:", err);
    ALL_PAGES = [];
  }
}

/** Render pages with checkboxes */
function renderPagesList() {
  const list = document.getElementById("pagesList");
  if (!list) return;

  if (!ALL_PAGES.length) {
    list.innerHTML = '<div style="text-align:center; color:var(--text-muted);">لا توجد صفحات</div>';
    return;
  }

  // Hide admin-only pages (cashiers shouldn't have them)
  const isAdminRole = getSelectedRoles().includes("ROLE_ADMIN");

  const visiblePages = ALL_PAGES.filter(p => !p.adminOnly || isAdminRole);

  list.innerHTML = visiblePages.map(p => {
    const href = p.pageHref;
    const checked = SELECTED_PAGES[href] !== false ? "checked" : "";
    return `
      <label style="
        display: flex;
        align-items: center;
        padding: 8px 10px;
        border-radius: 6px;
        cursor: pointer;
        margin-bottom: 2px;
        transition: background 0.15s;
      " onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='transparent'">
        <input type="checkbox" data-page="${href}" ${checked}
               style="margin-inline-end: 10px; width: 18px; height: 18px; cursor: pointer;">
        <span style="font-size: 16px; margin-inline-end: 8px;">${p.icon || "📄"}</span>
        <span style="flex: 1; font-size: 14px;">${escapeHtml(p.label)}</span>
        ${p.adminOnly ? '<span class="badge badge-muted" style="font-size:10px;">إدارة</span>' : ""}
      </label>`;
  }).join("");

  // Attach listeners
  list.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener("change", (e) => {
      SELECTED_PAGES[e.target.dataset.page] = e.target.checked;
    });
  });
}

/** Get current user's selected roles */
function getSelectedRoles() {
  const el = document.getElementById("roleCheckboxes");
  if (!el) return [];
  return Array.from(el.querySelectorAll("input[type=checkbox]:checked")).map(c => c.value);
}

/** Apply template to page checkboxes */
function applyTemplate(templateName) {
  let allowed = PAGE_TEMPLATES[templateName];

  SELECTED_PAGES = {};

  if (templateName === "all") {
    ALL_PAGES.forEach(p => SELECTED_PAGES[p.pageHref] = true);
  } else if (templateName === "none") {
    ALL_PAGES.forEach(p => SELECTED_PAGES[p.pageHref] = false);
  } else {
    const allowedSet = new Set(allowed || []);
    ALL_PAGES.forEach(p => {
      SELECTED_PAGES[p.pageHref] = allowedSet.has(p.pageHref);
    });
  }

  renderPagesList();
}

/** Load existing user's prefs into SELECTED_PAGES */
async function loadUserPages(userId) {
  try {
    const prefs = await Api.get("/api/menu/user/" + userId);
    SELECTED_PAGES = {};
    prefs.forEach(p => {
      const href = p.pageHref || p.href;
      SELECTED_PAGES[href] = p.visible !== false;
    });
  } catch (err) {
    console.error("Failed to load user pages:", err);
    SELECTED_PAGES = {};
  }
}

/** Save current selections to server */
async function saveUserPages(userId) {
  const items = ALL_PAGES.map(p => ({
    pageHref: p.pageHref,
    label: p.label,
    icon: p.icon,
    visible: SELECTED_PAGES[p.pageHref] !== false,
    sortOrder: p.sortOrder || 999,
    adminOnly: p.adminOnly || false
  }));

  await Api.put("/api/menu/user/" + userId, { items });
}










