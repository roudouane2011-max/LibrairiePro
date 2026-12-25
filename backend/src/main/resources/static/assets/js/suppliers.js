/* LibrairiePro - Suppliers Management, Profiles & Accounts Ledger
 * EL GOLEA DEV
 */

let SUPPLIERS = [];
let ACTIVE_SUPPLIER_PROFILE = null;
let EDITING_ID = null;
let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;

let IS_SUBMITTING_PAYMENT = false;
let IS_SAVING_SUPPLIER = false;

// Initialize on DOM ready
document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† ÙˆØ§Ù„Ø­Ø³Ø§Ø¨Ø§Øª");
  initSuppliersPage();
  await loadSuppliers();

  // Check URL params for direct profile open
  const urlParams = new URLSearchParams(window.location.search);
  const openSid = urlParams.get("id") || urlParams.get("supplierId");
  if (openSid) {
    openSupplierProfile(Number(openSid));
  }
});

function initSuppliersPage() {
  const content = document.getElementById("pageContent");
  if (!content) return;

  content.innerHTML = `
    <!-- Top KPI Summary Cards -->
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:16px; border-right:4px solid var(--primary); display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">ðŸšš</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† Ø§Ù„Ù…Ø³Ø¬Ù„ÙŠÙ†</div>
          <div style="font-size:22px; font-weight:800; color:var(--text);" id="kpiTotalSuppliers">0</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid #d97706; display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">â³</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø§Ù„Ù…ÙˆØ±Ø¯ÙˆÙ† Ø§Ù„Ù…Ø³ØªØ­Ù‚ÙˆÙ†</div>
          <div style="font-size:22px; font-weight:800; color:#d97706;" id="kpiIndebtedSuppliers">0</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid #b45309; display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">ðŸ’°</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø¯ÙŠÙˆÙ† Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† (Ø§Ù„Ù…Ø³ØªØ­Ù‚Ø§Øª)</div>
          <div style="font-size:20px; font-weight:800; color:#b45309;" id="kpiTotalDebt">0.00 DA</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid var(--success); display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">âœ…</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø§Ù„Ù…ÙˆØ±Ø¯ÙˆÙ† Ø§Ù„Ù†Ø´Ø·ÙˆÙ†</div>
          <div style="font-size:22px; font-weight:800; color:var(--success);" id="kpiActiveSuppliers">0</div>
        </div>
      </div>
    </div>

    <!-- Filter & Toolbar -->
    <div class="card" style="padding:14px 18px; margin-bottom:16px;">
      <div class="toolbar" style="margin-bottom:0;">
        <div class="toolbar-left" style="flex:1; max-width:750px;">
          <input class="form-control" id="searchInput" placeholder="ðŸ” Ø§Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù…ØŒ Ø§Ù„Ù‡Ø§ØªÙØŒ Ø§Ù„Ø±Ù…Ø²ØŒ Ø£Ùˆ Ø±Ù‚Ù… NIF/RC..." style="min-width:260px; flex:1;">
          <select class="form-control" id="filterStatus" style="width:140px;">
            <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ø§Ù„Ø§Øª</option>
            <option value="ACTIVE">Ø§Ù„Ù†Ø´Ø·ÙˆÙ† ÙÙ‚Ø·</option>
            <option value="INACTIVE">Ø§Ù„Ù…Ø¹Ø·Ù„ÙˆÙ† ÙÙ‚Ø·</option>
          </select>
          <select class="form-control" id="filterDebt" style="width:170px;">
            <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø±ØµØ¯Ø©</option>
            <option value="DEBT_ONLY">Ù„Ù‡Ù… Ù…Ø³ØªØ­Ù‚Ø§Øª Ù…Ø§Ù„ÙŠØ©</option>
            <option value="ZERO_DEBT">Ø­Ø³Ø§Ø¨Ø§Øª Ù…Ø³Ø¯Ø¯Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„</option>
          </select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-outline" id="exportExcelBtn" title="ØªØµØ¯ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† Ø¥Ù„Ù‰ Ù…Ù„Ù Excel (.xlsx) Ø£ØµÙ„ÙŠ">ðŸ“Š ØªØµØ¯ÙŠØ± Excel</button>
          <button class="btn btn-outline" id="exportPdfBtn" title="ØªØµØ¯ÙŠØ± ÙˆØ·Ø¨Ø§Ø¹Ø© Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† A4">ðŸ“„ ØªØµØ¯ÙŠØ± PDF</button>
          <button class="btn btn-outline" id="refreshBtn" title="ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
          <button class="btn btn-primary" id="newSupplierBtn">+ Ù…ÙˆØ±Ø¯ Ø¬Ø¯ÙŠØ¯</button>
        </div>
      </div>
    </div>

    <!-- Table Container -->
    <div id="tableArea"></div>
    <div id="paginationArea"></div>
  `;

  document.getElementById("newSupplierBtn")?.addEventListener("click", openCreateModal);
  document.getElementById("refreshBtn")?.addEventListener("click", () => { CURRENT_PAGE = 0; loadSuppliers(); });
  document.getElementById("searchInput")?.addEventListener("input", debounce(() => { CURRENT_PAGE = 0; loadSuppliers(); }, 300));
  document.getElementById("filterStatus")?.addEventListener("change", () => { CURRENT_PAGE = 0; loadSuppliers(); });
  document.getElementById("filterDebt")?.addEventListener("change", () => { CURRENT_PAGE = 0; loadSuppliers(); });
  document.getElementById("exportExcelBtn")?.addEventListener("click", exportSuppliersExcel);
  document.getElementById("exportPdfBtn")?.addEventListener("click", exportSuppliersPdf);

  // Profile tabs event listeners
  document.querySelectorAll("#profileTabs .tab").forEach(t => {
    t.addEventListener("click", () => switchProfileTab(t.dataset.profileTab));
  });
}

// ==========================================
// 1. LOAD & RENDER SUPPLIERS LIST
// ==========================================

async function loadSuppliers() {
  const q = document.getElementById("searchInput")?.value.trim() || "";
  const statusFilter = document.getElementById("filterStatus")?.value || "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (statusFilter === "ACTIVE") params.set("active", "true");
  if (statusFilter === "INACTIVE") params.set("active", "false");
  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  try {
    const result = await Api.get("/api/suppliers?" + params.toString());
    SUPPLIERS = result.content || [];

    // Filter debt in client memory if specified
    const debtFilter = document.getElementById("filterDebt")?.value;
    let displayList = SUPPLIERS;
    if (debtFilter === "DEBT_ONLY") {
      displayList = SUPPLIERS.filter(s => (Number(s.currentDebt) || 0) > 0);
    } else if (debtFilter === "ZERO_DEBT") {
      displayList = SUPPLIERS.filter(s => (Number(s.currentDebt) || 0) <= 0);
    }

    renderSuppliersTable(displayList);
    renderPagination(result);
    updateKpis();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†: " + err.message, "error");
  }
}

async function updateKpis() {
  try {
    const allRes = await Api.get("/api/suppliers?size=500");
    const all = allRes.content || [];

    let totalDebt = 0;
    let indebted = 0;
    let active = 0;

    all.forEach(s => {
      const debt = Number(s.currentDebt) || 0;
      if (debt > 0) {
        totalDebt += debt;
        indebted++;
      }
      if (s.active) active++;
    });

    const elTotal = document.getElementById("kpiTotalSuppliers");
    const elIndebted = document.getElementById("kpiIndebtedSuppliers");
    const elDebt = document.getElementById("kpiTotalDebt");
    const elActive = document.getElementById("kpiActiveSuppliers");

    if (elTotal) elTotal.textContent = all.length;
    if (elIndebted) elIndebted.textContent = indebted;
    if (elDebt) elDebt.textContent = formatCurrency(totalDebt);
    if (elActive) elActive.textContent = active;
  } catch (e) {
    console.warn("KPI calculation error:", e);
  }
}

function renderSuppliersTable(list) {
  const container = document.getElementById("tableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state" style="padding:40px; text-align:center;">
          <div style="font-size:36px; margin-bottom:10px;">ðŸšš</div>
          <h3>Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…ÙˆØ±Ø¯ÙˆÙ† ÙŠØ·Ø§Ø¨Ù‚ÙˆÙ† Ù…Ø¹Ø§ÙŠÙŠØ± Ø§Ù„Ø¨Ø­Ø«</h3>
          <p class="text-muted">Ø£Ø¶Ù Ù…ÙˆØ±Ø¯Ø§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹ Ø£Ùˆ Ø§Ø¶Ø¨Ø· Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„ØªØµÙÙŠØ©.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(s => {
    const debt = Number(s.currentDebt) || 0;
    const debtDisplay = debt > 0
      ? `<span style="color:#b45309; font-weight:800; background:#fffbeb; padding:3px 8px; border-radius:4px; border:1px solid #fde68a;">${formatCurrency(debt)}</span>`
      : `<span style="color:#10b981; font-weight:600;">0.00 DA</span>`;

    return `
      <tr style="cursor:pointer;" data-supplier-row="${s.id}">
        <td><strong>#${s.id}</strong></td>
        <td><code>${escapeHtml(s.code || "â€”")}</code></td>
        <td>
          <div style="font-weight:700; color:var(--text);">${escapeHtml(s.name)}</div>
          ${s.nameAr ? `<div style="font-size:12px; color:var(--text-muted);">${escapeHtml(s.nameAr)}</div>` : ""}
        </td>
        <td>
          <div>${escapeHtml(s.phone || "â€”")}</div>
          ${s.email ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(s.email)}</div>` : ""}
        </td>
        <td>
          <div>${escapeHtml(s.city || "â€”")}</div>
          ${s.address ? `<div style="font-size:11px; color:var(--text-muted); max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(s.address)}</div>` : ""}
        </td>
        <td>
          <div style="font-size:11px; color:var(--text-muted);">NIF: <code>${escapeHtml(s.nif || 'â€”')}</code></div>
          <div style="font-size:11px; color:var(--text-muted);">RC: <code>${escapeHtml(s.rc || 'â€”')}</code></div>
        </td>
        <td>${debtDisplay}</td>
        <td>${s.active ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
        <td onclick="event.stopPropagation();">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" data-action="profile" data-id="${s.id}" title="ÙØªØ­ Ù…Ù„Ù Ø§Ù„Ù…ÙˆØ±Ø¯ Ø§Ù„ÙƒØ§Ù…Ù„">
              ðŸ‘ï¸ Ø§Ù„Ù…Ù„Ù
            </button>
            <button class="btn btn-primary" style="padding:4px 8px; font-size:12px;" data-action="new-po" data-id="${s.id}" title="Ø¥Ù†Ø´Ø§Ø¡ ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡ Ø¬Ø¯ÙŠØ¯Ø© Ù„Ù„Ù…ÙˆØ±Ø¯">
              ðŸ“¥ Ø´Ø±Ø§Ø¡
            </button>
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px; color:#d97706; border-color:#d97706;" data-action="pay" data-id="${s.id}" title="ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯">
              ðŸ’µ ØªØ³Ø¯ÙŠØ¯
            </button>
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" data-action="edit" data-id="${s.id}" title="ØªØ¹Ø¯ÙŠÙ„">
              âœï¸
            </button>
            <button class="btn btn-danger" style="padding:4px 8px; font-size:12px;" data-action="delete" data-id="${s.id}" title="Ø­Ø°Ù">
              ðŸ—‘ï¸
            </button>
          </div>
        </td>
      </tr>`;
  }).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Ø§Ù„Ø±Ù…Ø²</th>
            <th>Ø§Ø³Ù… Ø§Ù„Ù…ÙˆØ±Ø¯ / Ø§Ù„Ø´Ø±ÙƒØ©</th>
            <th>Ø§Ù„Ù‡Ø§ØªÙ</th>
            <th>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„Ø¹Ù†ÙˆØ§Ù†</th>
            <th>Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ ÙˆØ§Ù„ØªØ¬Ø§Ø±ÙŠ</th>
            <th>Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯ (Ø§Ù„Ø¯ÙŠÙ†)</th>
            <th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th style="min-width:210px;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø³Ø±ÙŠØ¹Ø©</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;

  // Row click opens profile
  container.querySelectorAll("[data-supplier-row]").forEach(tr => {
    tr.addEventListener("click", () => openSupplierProfile(Number(tr.dataset.supplierRow)));
  });

  // Action buttons
  container.querySelectorAll("[data-action='profile']").forEach(b =>
    b.addEventListener("click", () => openSupplierProfile(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='new-po']").forEach(b =>
    b.addEventListener("click", () => directPurchase(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='pay']").forEach(b =>
    b.addEventListener("click", () => openSupplierPaymentModal(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='edit']").forEach(b =>
    b.addEventListener("click", () => openEditModal(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='delete']").forEach(b =>
    b.addEventListener("click", () => handleDelete(Number(b.dataset.id))));
}

function renderPagination(result) {
  const el = document.getElementById("paginationArea");
  if (!el) return;
  const total = result.totalPages || 1;
  const cur = result.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }

  let html = '<div style="display:flex; justify-content:center; gap:6px; margin-top:16px; flex-wrap:wrap;">';
  for (let i = 0; i < total; i++) {
    html += `<button class="btn ${i === cur ? 'btn-primary' : 'btn-outline'}" style="padding:6px 12px; font-size:13px;" data-page="${i}">${i+1}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadSuppliers(); }));
}

// ==========================================
// 2. DIRECT PURCHASE INTEGRATION
// ==========================================

function directPurchase(supplierId) {
  if (!supplierId) return;
  // Seamless redirect to Unified Products & Purchases interface with supplier preselected
  window.location.href = `/products.html?supplierId=${supplierId}#new-purchase`;
}

// ==========================================
// 3. COMPREHENSIVE SUPPLIER PROFILE & STATEMENT
// ==========================================

async function openSupplierProfile(id) {
  try {
    const [sup, poRes, payments, returnsRes] = await Promise.all([
      Api.get("/api/suppliers/" + id),
      Api.get(`/api/purchases?supplierId=${id}&size=200`),
      Api.get(`/api/purchases/payments?supplierId=${id}`),
      Api.get("/api/returns/purchases?size=200")
    ]);

    const pos = (poRes && poRes.content) || [];
    const supplierPayments = payments || [];
    const allReturns = (returnsRes && returnsRes.content) || [];
    const supplierReturns = allReturns.filter(r => r.supplierId === id);

    ACTIVE_SUPPLIER_PROFILE = {
      supplier: sup,
      purchases: pos,
      payments: supplierPayments,
      returns: supplierReturns
    };

    renderSupplierProfileModal();
    showProfileModal();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ÙØªØ­ Ù…Ù„Ù Ø§Ù„Ù…ÙˆØ±Ø¯: " + err.message, "error");
  }
}

function renderSupplierProfileModal() {
  if (!ACTIVE_SUPPLIER_PROFILE) return;
  const { supplier, purchases, payments, returns } = ACTIVE_SUPPLIER_PROFILE;

  // Render Header
  const headerEl = document.getElementById("profileHeaderInfo");
  const debt = Number(supplier.currentDebt) || 0;
  const debtBadge = debt > 0
    ? `<span style="background:#fffbeb; color:#92400e; padding:4px 10px; border-radius:12px; font-size:13px; font-weight:800; border:1px solid #fde68a;">Ù…Ø³ØªØ­Ù‚Ø§Øª Ù„Ù„Ù…ÙˆØ±Ø¯: ${formatCurrency(debt)}</span>`
    : `<span style="background:#d1fae5; color:#065f46; padding:4px 10px; border-radius:12px; font-size:13px; font-weight:700;">Ø§Ù„Ø­Ø³Ø§Ø¨ Ø®Ø§Ù„Øµ (0 Ù…Ø³ØªØ­Ù‚Ø§Øª)</span>`;

  headerEl.innerHTML = `
    <div style="font-size:24px;">ðŸšš</div>
    <div>
      <div style="font-size:18px; font-weight:800; color:var(--text); display:flex; align-items:center; gap:8px;">
        ${escapeHtml(supplier.name)}
        ${supplier.nameAr ? `<span style="font-size:14px; color:var(--text-muted); font-weight:500;">(${escapeHtml(supplier.nameAr)})</span>` : ""}
        ${debtBadge}
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
        <span>Ø§Ù„Ø±Ù…Ø²: <strong>${escapeHtml(supplier.code || '#' + supplier.id)}</strong></span> |
        <span>Ø§Ù„Ù‡Ø§ØªÙ: <strong>${escapeHtml(supplier.phone || 'â€”')}</strong></span> |
        <span>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©: <strong>${escapeHtml(supplier.city || 'â€”')}</strong></span> |
        <span>ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ø¬ÙŠÙ„: <strong>${formatDate(supplier.createdAt)}</strong></span>
      </div>
    </div>
  `;

  // Bind Header Action Buttons
  const achatBtn = document.getElementById("profileAchatBtn");
  if (achatBtn) {
    achatBtn.onclick = () => directPurchase(supplier.id);
  }
  const paymentBtn = document.getElementById("profilePaymentBtn");
  if (paymentBtn) {
    paymentBtn.onclick = () => openSupplierPaymentModal(supplier.id);
  }
  const editBtn = document.getElementById("profileEditBtn");
  if (editBtn) {
    editBtn.onclick = () => { hideProfileModal(); openEditModal(supplier.id); };
  }
  const printStatementBtn = document.getElementById("profilePrintStatementBtn");
  if (printStatementBtn) {
    printStatementBtn.onclick = () => printCurrentSupplierStatement();
  }

  // Calculate Real Financial Totals
  const totalPurchases = purchases.reduce((sum, p) => sum + (Number(p.total) || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) +
                    purchases.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
  const totalReturns = returns.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const poCount = purchases.length;
  const fullyPaidCount = purchases.filter(p => (Number(p.paidAmount) || 0) >= (Number(p.total) || 0) && (Number(p.total) || 0) > 0).length;
  const unpaidCount = poCount - fullyPaidCount;

  // Render 1. Financial Summary Panel
  const summaryEl = document.getElementById("profileSummaryArea");
  summaryEl.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:14px; background:#eff6ff; border:1px solid #bfdbfe;">
        <div style="font-size:12px; color:#1e40af; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª Ù…Ù† Ø§Ù„Ù…ÙˆØ±Ø¯</div>
        <div style="font-size:20px; font-weight:800; color:#1e3a8a; margin-top:4px;">${formatCurrency(totalPurchases)}</div>
        <div style="font-size:11px; color:#3b82f6; margin-top:2px;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ ÙÙˆØ§ØªÙŠØ± Ø§Ù„ØªÙˆØ±ÙŠØ¯ Ø§Ù„Ù…Ø³Ø¬Ù„Ø©</div>
      </div>
      <div class="card" style="padding:14px; background:#f0fdf4; border:1px solid #bbf7d0;">
        <div style="font-size:12px; color:#166534; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯</div>
        <div style="font-size:20px; font-weight:800; color:#14532d; margin-top:4px;">${formatCurrency(totalPaid)}</div>
        <div style="font-size:11px; color:#22c55e; margin-top:2px;">Ø³Ù†Ø¯Ø§Øª ØµØ±ÙØŒ ØµÙƒÙˆÙƒØŒ ÙˆØªØ­ÙˆÙŠÙ„Ø§Øª</div>
      </div>
      <div class="card" style="padding:14px; background:#fffbeb; border:1px solid #fde68a;">
        <div style="font-size:12px; color:#92400e; font-weight:700;">Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯ (Ø§Ù„Ø¯ÙŠÙ†)</div>
        <div style="font-size:20px; font-weight:800; color:#b45309; margin-top:4px;">${formatCurrency(debt)}</div>
        <div style="font-size:11px; color:#d97706; margin-top:2px;">Ø§Ù„Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ© Ø§Ù„ÙˆØ§Ø¬Ø¨ Ø³Ø¯Ø§Ø¯Ù‡Ø§</div>
      </div>
      <div class="card" style="padding:14px; background:#faf5ff; border:1px solid #e9d5ff;">
        <div style="font-size:12px; color:#6b21a8; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ù…Ø±ØªØ¬Ø¹Ø§Øª Ø§Ù„Ø´Ø±Ø§Ø¡</div>
        <div style="font-size:20px; font-weight:800; color:#581c87; margin-top:4px;">${formatCurrency(totalReturns)}</div>
        <div style="font-size:11px; color:#a855f7; margin-top:2px;">Ø¨Ø¶Ø§Ø¹Ø© Ù…Ø±ØªØ¬Ø¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯</div>
      </div>
      <div class="card" style="padding:14px; background:#f8fafc; border:1px solid var(--border);">
        <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø¹Ø¯Ø¯ ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ø´Ø±Ø§Ø¡</div>
        <div style="font-size:20px; font-weight:800; color:var(--text); margin-top:4px;">${poCount} ÙØ§ØªÙˆØ±Ø©</div>
        <div style="font-size:11px; color:#64748b; margin-top:2px;">${fullyPaidCount} Ù…Ø³Ø¯Ø¯Ø© Ø¨Ø§Ù„ÙƒØ§Ù…Ù„ | ${unpaidCount} ØºÙŠØ± Ù…Ø³Ø¯Ø¯Ø© Ø£Ùˆ Ø¬Ø²Ø¦ÙŠØ©</div>
      </div>
      <div class="card" style="padding:14px; background:#f8fafc; border:1px solid var(--border);">
        <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø­Ø§Ù„Ø© Ø§Ù„ØªØ¹Ø§Ù…Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</div>
        <div style="font-size:18px; font-weight:800; color:var(--primary); margin-top:4px;">${supplier.active ? 'Ù…ÙˆØ±Ø¯ Ù†Ø´Ø· Ù…Ø¹ØªÙ…Ø¯' : 'Ø­Ø³Ø§Ø¨ Ù…ÙˆÙ‚ÙˆÙ'}</div>
        <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">NIF: ${escapeHtml(supplier.nif || 'â€”')}</div>
      </div>
    </div>

    <!-- Quick Action Banner inside Summary -->
    <div style="padding:14px 18px; background:#f8fafc; border:1px solid var(--border); border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div>
        <div style="font-weight:700; color:var(--text);">ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª ÙˆØ³Ø¯Ø§Ø¯ Ø§Ù„Ù…Ø³ØªØ­Ù‚Ø§Øª</div>
        <div style="font-size:12px; color:var(--text-muted);">Ø£ØµØ¯Ø± ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡ Ø¬Ø¯ÙŠØ¯Ø© Ù„Ù„Ù…ÙˆØ±Ø¯ Ù…Ø¹ Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ù…Ø®Ø²ÙˆÙ†ØŒ Ø£Ùˆ Ø³Ø¬Ù„ Ø³Ù†Ø¯ Ø¯ÙØ¹ ÙˆØµØ±Ù ÙÙˆØ±ÙŠ.</div>
      </div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-primary" onclick="directPurchase(${supplier.id})">ðŸ“¥ Ù…Ø´ØªØ±ÙŠØ§Øª Ø¬Ø¯ÙŠØ¯Ø©</button>
        <button class="btn btn-outline" style="color:#d97706; border-color:#d97706;" onclick="openSupplierPaymentModal(${supplier.id})">ðŸ’µ ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯</button>
      </div>
    </div>
  `;

  // Render 2. Ledger Panel
  renderSupplierLedger(purchases, payments, returns);

  // Render 3. Statement Panel
  renderSupplierStatementView();

  // Render 4. Basic Info Panel
  const infoEl = document.getElementById("profileInfoArea");
  infoEl.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
      <div class="card" style="padding:16px;">
        <div class="card-header" style="margin-bottom:12px;"><div class="card-title">Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„ ÙˆØ§Ù„ØªØ¹Ø±ÙŠÙ</div></div>
        <table style="width:100%; font-size:13px;">
          <tr><td style="color:var(--text-muted); width:130px;">Ø§Ø³Ù… Ø§Ù„Ù…Ø¤Ø³Ø³Ø©:</td><td><strong>${escapeHtml(supplier.name)}</strong></td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©:</td><td>${escapeHtml(supplier.nameAr || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø±Ù…Ø² / Ø§Ù„Ù…Ø¹Ø±Ù:</td><td><code>${escapeHtml(supplier.code || '#' + supplier.id)}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ:</td><td>${escapeHtml(supplier.phone || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ:</td><td>${escapeHtml(supplier.email || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„ÙˆÙ„Ø§ÙŠØ©:</td><td>${escapeHtml(supplier.city || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø¹Ù†ÙˆØ§Ù†:</td><td>${escapeHtml(supplier.address || 'â€”')}</td></tr>
        </table>
      </div>

      <div class="card" style="padding:16px;">
        <div class="card-header" style="margin-bottom:12px;"><div class="card-title">Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ù‚Ø§Ù†ÙˆÙ†ÙŠØ© ÙˆØ§Ù„Ù…Ø§Ù„ÙŠØ©</div></div>
        <table style="width:100%; font-size:13px;">
          <tr><td style="color:var(--text-muted); width:130px;">Ø±Ù‚Ù… NIF:</td><td><code>${escapeHtml(supplier.nif || 'â€”')}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø±Ù‚Ù… Ø§Ù„Ø³Ø¬Ù„ RC:</td><td><code>${escapeHtml(supplier.rc || 'â€”')}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯:</td><td><strong style="color:#b45309;">${formatCurrency(supplier.currentDebt || 0)}</strong></td></tr>
          <tr><td style="color:var(--text-muted);">Ø­Ø§Ù„Ø© Ø§Ù„Ù…ÙˆØ±Ø¯:</td><td>${supplier.active ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td></tr>
          <tr><td style="color:var(--text-muted);">ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥Ù†Ø´Ø§Ø¡:</td><td>${formatDate(supplier.createdAt)}</td></tr>
        </table>
      </div>
    </div>

    ${supplier.notes ? `
      <div class="card" style="padding:16px; margin-top:16px;">
        <div style="font-weight:700; margin-bottom:6px; color:var(--text-muted);">Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø®Ø§ØµØ©:</div>
        <div style="font-size:14px; line-height:1.6; white-space:pre-wrap;">${escapeHtml(supplier.notes)}</div>
      </div>
    ` : ""}
  `;
}

function renderSupplierLedger(purchases, payments, returns) {
  const ledgerEl = document.getElementById("profileLedgerArea");
  if (!ledgerEl) return;

  const timeline = [];

  purchases.forEach(po => {
    timeline.push({
      date: new Date(po.createdAt),
      docNumber: po.poNumber,
      docType: "PO",
      title: "ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡",
      debit: 0,
      credit: Number(po.total) || 0, // Purchases increase what we owe the supplier (credit to supplier)
      paidOnPo: Number(po.paidAmount) || 0,
      status: po.status,
      refId: po.id,
      notes: po.notes || (po.warehouseName ? "Ù…Ø³ØªÙˆØ¯Ø¹: " + po.warehouseName : null)
    });
  });

  payments.forEach(p => {
    timeline.push({
      date: new Date(p.paidAt || p.createdAt),
      docNumber: `PAY-SUP-${p.id}`,
      docType: "PAYMENT",
      title: "Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯",
      debit: Number(p.amount) || 0, // We pay supplier, decreasing what we owe them (debit)
      credit: 0,
      status: "COMPLETED",
      refId: p.id,
      notes: p.notes || (p.reference ? "Ù…Ø±Ø¬Ø¹: " + p.reference : p.paymentMethod),
      paymentObj: p
    });
  });

  returns.forEach(r => {
    timeline.push({
      date: new Date(r.createdAt),
      docNumber: r.returnNumber || `RET-PUR-${r.id}`,
      docType: "RETURN",
      title: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø´ØªØ±ÙŠØ§Øª",
      debit: Number(r.total) || 0, // Returning goods reduces what we owe (debit)
      credit: 0,
      status: "COMPLETED",
      refId: r.id,
      notes: r.reason || "Ù…Ø±ØªØ¬Ø¹ Ø¨Ø¶Ø§Ø¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯"
    });
  });

  timeline.sort((a, b) => a.date - b.date);

  let runningBalance = 0;
  timeline.forEach(row => {
    runningBalance += (row.credit - row.debit); // Supplier net debt
    row.balanceAfter = runningBalance;
  });

  const displayRows = [...timeline].reverse();

  if (!displayRows.length) {
    ledgerEl.innerHTML = `<div class="empty-state" style="padding:40px; text-align:center;"><p class="text-muted">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù…Ù„ÙŠØ§Øª Ø´Ø±Ø§Ø¡ Ø£Ùˆ Ø³Ø¯Ø§Ø¯ Ù…Ø³Ø¬Ù„Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ù…ÙˆØ±Ø¯ Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.</p></div>`;
    return;
  }

  const tableRows = displayRows.map(row => {
    const typeBadge = row.docType === "PO"
      ? '<span class="badge" style="background:#eff6ff; color:#1d4ed8;">ðŸ“¥ ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡</span>'
      : (row.docType === "PAYMENT"
          ? '<span class="badge" style="background:#f0fdf4; color:#15803d;">ðŸ’µ Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯</span>'
          : '<span class="badge" style="background:#fef2f2; color:#b91c1c;">â†©ï¸ Ù…Ø±ØªØ¬Ø¹ Ù…Ø´ØªØ±ÙŠØ§Øª</span>');

    const debitCol = row.debit > 0 ? `<strong style="color:#059669;">${formatCurrency(row.debit)}</strong>` : '<span class="text-muted">â€”</span>';
    const creditCol = row.credit > 0 ? `<strong>${formatCurrency(row.credit)}</strong>` : '<span class="text-muted">â€”</span>';
    const balanceCol = row.balanceAfter > 0
      ? `<strong style="color:#b45309;">${formatCurrency(row.balanceAfter)}</strong>`
      : `<span style="color:#10b981;">${formatCurrency(row.balanceAfter)}</span>`;

    return `
      <tr>
        <td style="white-space:nowrap;">${formatDate(row.date)}</td>
        <td><code>${escapeHtml(row.docNumber)}</code></td>
        <td>${typeBadge}</td>
        <td>${debitCol}</td>
        <td>${creditCol}</td>
        <td>${balanceCol}</td>
        <td><small class="text-muted">${escapeHtml(row.notes || 'â€”')}</small></td>
        <td>
          ${row.docType === "PO" ? `
            <a href="/products.html#purchase-history" class="btn btn-outline" style="padding:3px 8px; font-size:11px;">Ø¹Ø±Ø¶ Ø§Ù„Ø´Ø±Ø§Ø¡</a>
          ` : (row.docType === "PAYMENT" ? `
            <button class="btn btn-outline" style="padding:3px 8px; font-size:11px;" onclick="printSupplierPaymentVoucherById(${row.refId})">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø³Ù†Ø¯</button>
          ` : `
            <span class="text-muted">â€”</span>
          `)}
        </td>
      </tr>`;
  }).join("");

  ledgerEl.innerHTML = `
    <div class="table-wrapper" style="max-height: 520px; overflow-y: auto;">
      <table>
        <thead>
          <tr>
            <th>Ø§Ù„ØªØ§Ø±ÙŠØ® ÙˆØ§Ù„ÙˆÙ‚Øª</th>
            <th>Ø±Ù‚Ù… Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
            <th>Ù†ÙˆØ¹ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©</th>
            <th>Ù…Ø¯ÙŠÙ† (-Ù…Ø³ØªØ­Ù‚Ø§Øª)</th>
            <th>Ø¯Ø§Ø¦Ù† (+Ù…Ø´ØªØ±ÙŠØ§Øª)</th>
            <th>Ø§Ù„Ø±ØµÙŠØ¯ Ø¨Ø¹Ø¯ Ø§Ù„Ø­Ø±ÙƒØ©</th>
            <th>Ø§Ù„Ø¨ÙŠØ§Ù† / Ù…Ù„Ø§Ø­Ø¸Ø§Øª</th>
            <th>Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  `;
}

function renderSupplierStatementView() {
  const statementEl = document.getElementById("profileStatementArea");
  if (!statementEl || !ACTIVE_SUPPLIER_PROFILE) return;

  const today = new Date().toISOString().split("T")[0];
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];

  statementEl.innerHTML = `
    <div class="card" style="padding:14px; margin-bottom:16px;">
      <div style="display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" style="font-size:12px;">Ù…Ù† ØªØ§Ø±ÙŠØ® (Du)</label>
          <input type="date" class="form-control" id="stmtFromDate" value="${firstOfMonth}" style="width:160px;">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" style="font-size:12px;">Ø¥Ù„Ù‰ ØªØ§Ø±ÙŠØ® (Au)</label>
          <input type="date" class="form-control" id="stmtToDate" value="${today}" style="width:160px;">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" style="font-size:12px;">Ù†ÙˆØ¹ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª</label>
          <select class="form-control" id="stmtOpType" style="width:160px;">
            <option value="ALL">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª</option>
            <option value="PURCHASES">Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª ÙÙ‚Ø·</option>
            <option value="PAYMENTS">Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙˆØ§Ù„Ø³Ù†Ø¯Ø§Øª ÙÙ‚Ø·</option>
          </select>
        </div>
        <button class="btn btn-primary" onclick="generateSupplierStatementPreview()">ðŸ” Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ø§Ù„ÙƒØ´Ù</button>
        <button class="btn btn-outline" onclick="printCurrentSupplierStatement()">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© ÙƒØ´Ù Ø§Ù„Ø­Ø³Ø§Ø¨</button>
      </div>
    </div>

    <div id="statementContentContainer" style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:20px;">
      <!-- Generated statement table -->
    </div>
  `;

  generateSupplierStatementPreview();
}

function generateSupplierStatementPreview() {
  if (!ACTIVE_SUPPLIER_PROFILE) return;
  const { supplier, purchases, payments, returns } = ACTIVE_SUPPLIER_PROFILE;

  const fromVal = document.getElementById("stmtFromDate")?.value;
  const toVal = document.getElementById("stmtToDate")?.value;
  const opType = document.getElementById("stmtOpType")?.value || "ALL";

  const fromDate = fromVal ? new Date(fromVal + "T00:00:00") : new Date(0);
  const toDate = toVal ? new Date(toVal + "T23:59:59") : new Date(8640000000000000);

  const fullTimeline = [];
  purchases.forEach(po => {
    fullTimeline.push({
      date: new Date(po.createdAt),
      docNumber: po.poNumber,
      docType: "PO",
      label: "ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡",
      debit: 0,
      credit: Number(po.total) || 0
    });
  });
  payments.forEach(p => {
    fullTimeline.push({
      date: new Date(p.paidAt || p.createdAt),
      docNumber: `PAY-SUP-${p.id}`,
      docType: "PAYMENT",
      label: "Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯",
      debit: Number(p.amount) || 0,
      credit: 0
    });
  });
  returns.forEach(r => {
    fullTimeline.push({
      date: new Date(r.createdAt),
      docNumber: r.returnNumber || `RET-PUR-${r.id}`,
      docType: "RETURN",
      label: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø´ØªØ±ÙŠØ§Øª",
      debit: Number(r.total) || 0,
      credit: 0
    });
  });

  fullTimeline.sort((a, b) => a.date - b.date);

  let openingBalance = 0;
  const periodMovements = [];

  fullTimeline.forEach(tx => {
    if (tx.date < fromDate) {
      openingBalance += (tx.credit - tx.debit);
    } else if (tx.date <= toDate) {
      if (opType === "ALL" || (opType === "PURCHASES" && tx.docType === "PO") || (opType === "PAYMENTS" && tx.docType === "PAYMENT")) {
        periodMovements.push(tx);
      }
    }
  });

  let running = openingBalance;
  let totalDebitPeriod = 0;
  let totalCreditPeriod = 0;

  const rows = periodMovements.map(m => {
    running += (m.credit - m.debit);
    totalDebitPeriod += m.debit;
    totalCreditPeriod += m.credit;

    return `
      <tr>
        <td>${formatDate(m.date)}</td>
        <td><code>${escapeHtml(m.docNumber)}</code></td>
        <td>${m.label}</td>
        <td style="color:#059669;">${m.debit > 0 ? formatCurrency(m.debit) : 'â€”'}</td>
        <td>${m.credit > 0 ? formatCurrency(m.credit) : 'â€”'}</td>
        <td><strong>${formatCurrency(running)}</strong></td>
      </tr>`;
  }).join("");

  const container = document.getElementById("statementContentContainer");
  if (!container) return;

  container.innerHTML = `
    <div style="border-bottom:2px solid var(--primary); padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-start;">
      <div>
        <h3 style="margin:0; color:var(--primary); font-size:18px;">ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…ÙˆØ±Ø¯ â€” RELEVÃ‰ DE COMPTE FOURNISSEUR</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
          Ø§Ù„ÙØªØ±Ø© Ù…Ù†: <strong>${fromVal || 'Ø§Ù„Ø¨Ø¯Ø§ÙŠØ©'}</strong> Ø¥Ù„Ù‰: <strong>${toVal || 'Ø§Ù„Ø¢Ù†'}</strong>
        </div>
      </div>
      <div style="text-align:left;">
        <div style="font-weight:700; font-size:15px;">${escapeHtml(supplier.name)}</div>
        <div style="font-size:12px; color:var(--text-muted);">Ù‡Ø§ØªÙ: ${escapeHtml(supplier.phone || 'â€”')} | Ø§Ù„Ø±Ù…Ø²: ${escapeHtml(supplier.code || '#' + supplier.id)}</div>
      </div>
    </div>

    <!-- Opening Balance -->
    <div style="padding:10px 14px; background:#f8fafc; border:1px solid var(--border); border-radius:6px; margin-bottom:12px; display:flex; justify-content:space-between; font-weight:700;">
      <span>Ø±ØµÙŠØ¯ Ø¨Ø¯Ø§ÙŠØ© Ø§Ù„ÙØªØ±Ø© (Solde initial dÃ»):</span>
      <span style="color:${openingBalance > 0 ? '#b45309' : '#10b981'};">${formatCurrency(openingBalance)}</span>
    </div>

    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
            <th>Ø±Ù‚Ù… Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
            <th>Ø§Ù„Ø¨ÙŠØ§Ù†</th>
            <th>Ø§Ù„Ù…Ø¯ÙŠÙ† (-DÃ©bit ØªØ³Ø¯ÙŠØ¯Ø§Øª)</th>
            <th>Ø§Ù„Ø¯Ø§Ø¦Ù† (+CrÃ©dit Ù…Ø´ØªØ±ÙŠØ§Øª)</th>
            <th>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ø¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø³ØªØ­Ù‚</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø±ÙƒØ§Øª ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„ÙØªØ±Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©</td></tr>'}
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9; font-weight:700;">
            <td colspan="3" style="text-align:left;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙØªØ±Ø©:</td>
            <td style="color:#059669;">${formatCurrency(totalDebitPeriod)}</td>
            <td>${formatCurrency(totalCreditPeriod)}</td>
            <td style="color:#b45309; font-size:15px;">${formatCurrency(running)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div style="margin-top:16px; padding:12px 16px; background:#eff6ff; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:700; color:#1e40af;">Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯ (Solde final dÃ» au fournisseur):</span>
      <strong style="font-size:18px; color:#b45309;">${formatCurrency(running)}</strong>
    </div>
  `;
}

async function printCurrentSupplierStatement() {
  if (!ACTIVE_SUPPLIER_PROFILE) return;
  const { supplier, purchases, payments, returns } = ACTIVE_SUPPLIER_PROFILE;

  const fromVal = document.getElementById("stmtFromDate")?.value || "";
  const toVal = document.getElementById("stmtToDate")?.value || "";
  const fromDate = fromVal ? new Date(fromVal + "T00:00:00") : new Date(0);
  const toDate = toVal ? new Date(toVal + "T23:59:59") : new Date(8640000000000000);

  const fullTimeline = [];
  purchases.forEach(po => fullTimeline.push({ date: new Date(po.createdAt), doc: po.poNumber, label: "ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡", debit: 0, credit: Number(po.total)||0 }));
  payments.forEach(p => fullTimeline.push({ date: new Date(p.paidAt||p.createdAt), doc: `PAY-SUP-${p.id}`, label: "Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯", debit: Number(p.amount)||0, credit: 0 }));
  returns.forEach(r => fullTimeline.push({ date: new Date(r.createdAt), doc: r.returnNumber||`RET-PUR-${r.id}`, label: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø´ØªØ±ÙŠØ§Øª", debit: Number(r.total)||0, credit: 0 }));
  fullTimeline.sort((a,b) => a.date - b.date);

  let openingBalance = 0;
  const period = [];
  fullTimeline.forEach(tx => {
    if (tx.date < fromDate) openingBalance += (tx.credit - tx.debit);
    else if (tx.date <= toDate) period.push(tx);
  });

  let running = openingBalance;
  let totalDebit = 0, totalCredit = 0;

  const rows = period.map(m => {
    running += (m.credit - m.debit);
    totalDebit += m.debit;
    totalCredit += m.credit;
    return `
      <tr>
        <td style="padding:6px 8px; border:1px solid #cbd5e1;">${formatDate(m.date)}</td>
        <td style="padding:6px 8px; border:1px solid #cbd5e1;">${escapeHtml(m.doc)}</td>
        <td style="padding:6px 8px; border:1px solid #cbd5e1;">${m.label}</td>
        <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:right;">${m.debit > 0 ? formatCurrency(m.debit) : 'â€”'}</td>
        <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:right;">${m.credit > 0 ? formatCurrency(m.credit) : 'â€”'}</td>
        <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:right; font-weight:700;">${formatCurrency(running)}</td>
      </tr>`;
  }).join("");

  const reg = await getRegisterForPrint(null);

  const printHtml = `
    <div class="invoice-a4">
      <div class="header">
        <div>
          <div class="store-name">${escapeHtml(reg.tradeName)}</div>
          <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
          <div style="font-size:11px; color:#475569;">RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}</div>
        </div>
        <div style="text-align:left;">
          <div class="invoice-title" style="color:#d97706;">ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ù…ÙˆØ±Ø¯</div>
          <div style="font-size:12px; font-weight:700; color:#64748b;">RELEVÃ‰ DE COMPTE FOURNISSEUR</div>
          <div class="invoice-meta">
            <div><strong>ØªØ§Ø±ÙŠØ® Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©:</strong> ${formatDate(new Date())}</div>
            <div><strong>Ø§Ù„ÙØªØ±Ø©:</strong> ${fromVal || 'Ø§Ù„Ø¨Ø¯Ø§ÙŠØ©'} Ø¥Ù„Ù‰ ${toVal || 'Ø§Ù„Ø¢Ù†'}</div>
          </div>
        </div>
      </div>

      <div class="customer-box" style="display:flex; justify-content:space-between; margin-bottom:16px;">
        <div>
          <div><strong>Ø§Ù„Ù…ÙˆØ±Ø¯:</strong> ${escapeHtml(supplier.name)} ${supplier.nameAr ? '(' + escapeHtml(supplier.nameAr) + ')' : ''}</div>
          <div><strong>Ø§Ù„Ù‡Ø§ØªÙ:</strong> ${escapeHtml(supplier.phone || 'â€”')} | <strong>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©:</strong> ${escapeHtml(supplier.city || 'â€”')}</div>
          <div><strong>Ø§Ù„Ø¹Ù†ÙˆØ§Ù†:</strong> ${escapeHtml(supplier.address || 'â€”')}</div>
        </div>
        <div style="text-align:left;">
          <div><strong>Ø±Ù…Ø² Ø§Ù„Ù…ÙˆØ±Ø¯:</strong> ${escapeHtml(supplier.code || '#' + supplier.id)}</div>
          <div><strong>NIF:</strong> ${escapeHtml(supplier.nif || 'â€”')} | <strong>RC:</strong> ${escapeHtml(supplier.rc || 'â€”')}</div>
        </div>
      </div>

      <div style="padding:8px 12px; background:#f1f5f9; border-radius:4px; margin-bottom:12px; display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
        <span>Ø±ØµÙŠØ¯ Ø¨Ø¯Ø§ÙŠØ© Ø§Ù„ÙØªØ±Ø© Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯ (Solde initial):</span>
        <span>${formatCurrency(openingBalance)}</span>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:16px;">
        <thead>
          <tr style="background:#d97706; color:#fff;">
            <th style="padding:8px; border:1px solid #d97706;">Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
            <th style="padding:8px; border:1px solid #d97706;">Ø±Ù‚Ù… Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
            <th style="padding:8px; border:1px solid #d97706;">Ø§Ù„Ø¨ÙŠØ§Ù†</th>
            <th style="padding:8px; border:1px solid #d97706;">Ø§Ù„Ù…Ø¯ÙŠÙ† (ØªØ³Ø¯ÙŠØ¯Ø§Øª)</th>
            <th style="padding:8px; border:1px solid #d97706;">Ø§Ù„Ø¯Ø§Ø¦Ù† (Ù…Ø´ØªØ±ÙŠØ§Øª)</th>
            <th style="padding:8px; border:1px solid #d97706;">Ø§Ù„Ø±ØµÙŠØ¯ Ø¨Ø¹Ø¯ Ø§Ù„Ø­Ø±ÙƒØ©</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="6" style="text-align:center; padding:16px;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø±ÙƒØ§Øª Ø®Ù„Ø§Ù„ Ø§Ù„ÙØªØ±Ø©</td></tr>'}</tbody>
        <tfoot>
          <tr style="background:#f8fafc; font-weight:800;">
            <td colspan="3" style="padding:8px; border:1px solid #cbd5e1; text-align:left;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹:</td>
            <td style="padding:8px; border:1px solid #cbd5e1; text-align:right;">${formatCurrency(totalDebit)}</td>
            <td style="padding:8px; border:1px solid #cbd5e1; text-align:right;">${formatCurrency(totalCredit)}</td>
            <td style="padding:8px; border:1px solid #cbd5e1; text-align:right;">${formatCurrency(running)}</td>
          </tr>
        </tfoot>
      </table>

      <div style="padding:12px; background:#fffbeb; border-radius:6px; display:flex; justify-content:space-between; font-size:14px; font-weight:800;">
        <span>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯ (Solde final dÃ» au fournisseur):</span>
        <span style="color:#b45309;">${formatCurrency(running)}</span>
      </div>

      <div style="display:flex; justify-content:space-between; margin-top:40px; font-size:11px;">
        <div style="border-top:1px solid #94a3b8; width:200px; text-align:center; padding-top:6px;">Ø®ØªÙ… ÙˆØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø­Ù„</div>
        <div style="border-top:1px solid #94a3b8; width:200px; text-align:center; padding-top:6px;">ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…ÙˆØ±Ø¯ / Ø§Ù„Ù…ØµØ§Ø¯Ù‚Ø©</div>
      </div>
    </div>
  `;

  executeDirectPrint(printHtml);
}

function switchProfileTab(tabName) {
  document.querySelectorAll("#profileTabs .tab").forEach(t => {
    t.classList.toggle("active", t.dataset.profileTab === tabName);
  });
  document.querySelectorAll(".profile-panel").forEach(p => {
    if (p.dataset.profilePanel === tabName) {
      p.style.display = "block";
    } else {
      p.style.display = "none";
    }
  });
}

function showProfileModal() { document.getElementById("profileModalBackdrop")?.classList.remove("hidden"); }
function hideProfileModal() { document.getElementById("profileModalBackdrop")?.classList.add("hidden"); }

// ==========================================
// 4. SUPPLIER PAYMENT MODAL (ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ù„Ù„Ù…ÙˆØ±Ø¯)
// ==========================================

async function openSupplierPaymentModal(supplierId, preselectedPoId = null) {
  const sup = SUPPLIERS.find(x => x.id === supplierId) || (ACTIVE_SUPPLIER_PROFILE && ACTIVE_SUPPLIER_PROFILE.supplier);
  if (!sup) return;

  const headerEl = document.getElementById("paymentSupplierHeader");
  const debt = Number(sup.currentDebt) || 0;
  headerEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div>
        <strong>ðŸšš Ø§Ù„Ù…ÙˆØ±Ø¯:</strong> ${escapeHtml(sup.name)} ${sup.nameAr ? '(' + escapeHtml(sup.nameAr) + ')' : ''}
        <span style="margin:0 8px;">|</span>
        <span>Ø§Ù„Ù‡Ø§ØªÙ: ${escapeHtml(sup.phone || 'â€”')}</span>
      </div>
      <div>
        <strong>Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ù„Ù„Ù…ÙˆØ±Ø¯:</strong> <span style="color:#b45309; font-weight:800; font-size:14px;">${formatCurrency(debt)}</span>
      </div>
    </div>
  `;

  // Fetch supplier purchase orders to populate unpaid POs dropdown
  const poSelect = document.getElementById("paymentPoId");
  poSelect.innerHTML = '<option value="">â€” ØªØ³Ø¯ÙŠØ¯ Ø¹Ø§Ù… Ø¹Ù„Ù‰ Ø±ØµÙŠØ¯ Ø§Ù„Ù…ÙˆØ±Ø¯ â€”</option>';
  try {
    const poRes = await Api.get(`/api/purchases?supplierId=${sup.id}&size=50`);
    const poList = (poRes && poRes.content) || [];
    poList.forEach(po => {
      const unpaid = (Number(po.total) || 0) - (Number(po.paidAmount) || 0);
      const isSelected = preselectedPoId && po.id === preselectedPoId ? "selected" : "";
      poSelect.innerHTML += `<option value="${po.id}" ${isSelected}>ÙØ§ØªÙˆØ±Ø© ${po.poNumber} â€” Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ: ${formatCurrency(po.total)} (Ø¨Ø§Ù‚ÙŠ: ${formatCurrency(unpaid)})</option>`;
    });
  } catch (e) {
    console.warn("Failed to fetch supplier POs for payment dropdown:", e);
  }

  // Set default payment amount to remaining debt if > 0
  document.getElementById("paymentAmount").value = debt > 0 ? debt : "";
  document.getElementById("paymentMethod").value = "CASH";
  document.getElementById("paymentReference").value = "";
  document.getElementById("paymentNotes").value = "";

  document.getElementById("paymentForm").dataset.supplierId = sup.id;
  showPaymentModal();
}

function showPaymentModal() { document.getElementById("paymentModalBackdrop")?.classList.remove("hidden"); }
function hidePaymentModal() { document.getElementById("paymentModalBackdrop")?.classList.add("hidden"); }

async function submitSupplierPayment(e) {
  e.preventDefault();
  if (IS_SUBMITTING_PAYMENT) return;

  const form = document.getElementById("paymentForm");
  const supplierId = Number(form.dataset.supplierId);
  const amount = Number(document.getElementById("paymentAmount").value);
  const method = document.getElementById("paymentMethod").value;
  const poIdVal = document.getElementById("paymentPoId").value;
  const reference = document.getElementById("paymentReference").value.trim() || null;
  const notes = document.getElementById("paymentNotes").value.trim() || null;
  const shouldPrint = document.getElementById("paymentPrintReceipt").checked;

  if (!supplierId || isNaN(amount) || amount <= 0) {
    toast("ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ù…Ø¨Ù„Øº Ø¯ÙØ¹ ØµØ§Ù„Ø­ Ø£ÙƒØ¨Ø± Ù…Ù† Ø§Ù„ØµÙØ±", "error");
    return;
  }

  IS_SUBMITTING_PAYMENT = true;
  const submitBtn = document.getElementById("btnSubmitSupplierPayment");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯...";
  }

  try {
    const payload = {
      supplierId: supplierId,
      poId: poIdVal ? Number(poIdVal) : null,
      amount: amount,
      paymentMethod: method,
      reference: reference,
      notes: notes
    };

    const res = await Api.post("/api/purchases/payments", payload);
    toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù…Ø³ØªØ­Ù‚", "success");
    hidePaymentModal();

    // Print Voucher if checked
    if (shouldPrint) {
      printSupplierPaymentVoucher(res);
    }

    // Refresh list and profile
    await loadSuppliers();
    if (ACTIVE_SUPPLIER_PROFILE && ACTIVE_SUPPLIER_PROFILE.supplier.id === supplierId) {
      await openSupplierProfile(supplierId);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ø§Ù„Ù…ÙˆØ±Ø¯: " + (err.message || err), "error");
  } finally {
    IS_SUBMITTING_PAYMENT = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø¯ÙØ¹ ÙˆØ¥ØµØ¯Ø§Ø± Ø§Ù„Ø³Ù†Ø¯";
    }
  }
}

async function printSupplierPaymentVoucherById(paymentId) {
  try {
    const list = await Api.get("/api/purchases/payments?size=200");
    const p = (list || []).find(x => x.id === paymentId);
    if (!p) {
      toast("Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ù†Ø¯", "error");
      return;
    }
    printSupplierPaymentVoucher(p);
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø³Ù†Ø¯: " + e.message, "error");
  }
}

async function printSupplierPaymentVoucher(payment) {
  try {
    const reg = await getRegisterForPrint(null);
    const html = buildSupplierPaymentA4(payment, { register: reg, withPrice: true });
    executeDirectPrint(html);
  } catch (err) {
    toast("Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ­Ø¶ÙŠØ± Ø³Ù†Ø¯ Ø§Ù„ØµØ±Ù Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©: " + err.message, "error");
  }
}

// ==========================================
// 5. CREATE & EDIT SUPPLIER
// ==========================================

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "Ù…ÙˆØ±Ø¯ Ø¬Ø¯ÙŠØ¯";
  document.getElementById("supplierForm").reset();
  document.getElementById("formActive").checked = true;
  showModal();
}

function openEditModal(id) {
  const s = SUPPLIERS.find(x => x.id === id) || (ACTIVE_SUPPLIER_PROFILE && ACTIVE_SUPPLIER_PROFILE.supplier);
  if (!s) return;
  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ÙˆØ±Ø¯ #" + id;
  document.getElementById("formCode").value = s.code || "";
  document.getElementById("formName").value = s.name || "";
  document.getElementById("formNameAr").value = s.nameAr || "";
  document.getElementById("formPhone").value = s.phone || "";
  document.getElementById("formEmail").value = s.email || "";
  document.getElementById("formAddress").value = s.address || "";
  document.getElementById("formCity").value = s.city || "";
  document.getElementById("formNif").value = s.nif || "";
  document.getElementById("formRc").value = s.rc || "";
  document.getElementById("formNotes").value = s.notes || "";
  document.getElementById("formActive").checked = !!s.active;
  showModal();
}

function showModal() { document.getElementById("modalBackdrop")?.classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop")?.classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();
  if (IS_SAVING_SUPPLIER) return;

  const payload = {
    code:    document.getElementById("formCode").value.trim() || null,
    name:    document.getElementById("formName").value.trim(),
    nameAr:  document.getElementById("formNameAr").value.trim() || null,
    phone:   document.getElementById("formPhone").value.trim() || null,
    email:   document.getElementById("formEmail").value.trim() || null,
    address: document.getElementById("formAddress").value.trim() || null,
    city:    document.getElementById("formCity").value.trim() || null,
    nif:     document.getElementById("formNif").value.trim() || null,
    rc:      document.getElementById("formRc").value.trim() || null,
    notes:   document.getElementById("formNotes").value.trim() || null,
    active:  document.getElementById("formActive").checked
  };

  IS_SAVING_SUPPLIER = true;
  const saveBtn = document.getElementById("saveSupplierBtn");
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...";
  }

  try {
    if (EDITING_ID) {
      await Api.put("/api/suppliers/" + EDITING_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ÙˆØ±Ø¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
    } else {
      await Api.post("/api/suppliers", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù…ÙˆØ±Ø¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    hideModal();
    await loadSuppliers();
    if (ACTIVE_SUPPLIER_PROFILE && ACTIVE_SUPPLIER_PROFILE.supplier.id === EDITING_ID) {
      await openSupplierProfile(EDITING_ID);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ù…ÙˆØ±Ø¯: " + err.message, "error");
  } finally {
    IS_SAVING_SUPPLIER = false;
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Ø­ÙØ¸ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª";
    }
  }
}

async function handleDelete(id) {
  const s = SUPPLIERS.find(x => x.id === id);
  const name = s ? s.name : id;
  if (!confirm(`Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø±ØºØ¨ØªÙƒ ÙÙŠ Ø­Ø°Ù Ø§Ù„Ù…ÙˆØ±Ø¯ Â«${name}Â»ØŸ\nÙ…Ù„Ø§Ø­Ø¸Ø©: Ø¥Ø°Ø§ ÙƒØ§Ù† Ù„Ù„Ù…ÙˆØ±Ø¯ ÙÙˆØ§ØªÙŠØ± Ø´Ø±Ø§Ø¡ Ø£Ùˆ Ø¯ÙŠÙˆÙ† ØªØ§Ø±ÙŠØ®ÙŠØ©ØŒ ÙŠÙØ¶Ù„ ØªØ¹Ø·ÙŠÙ„ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø¨Ø¯Ù„Ø§Ù‹ Ù…Ù† Ø§Ù„Ø­Ø°Ù Ù„Ù„Ø­ÙØ§Ø¸ Ø¹Ù„Ù‰ Ø³Ù„Ø§Ù…Ø© Ø§Ù„Ù‚ÙŠÙˆØ¯.`)) return;

  try {
    await Api.delete("/api/suppliers/" + id);
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…ÙˆØ±Ø¯", "success");
    await loadSuppliers();
    if (ACTIVE_SUPPLIER_PROFILE && ACTIVE_SUPPLIER_PROFILE.supplier.id === id) {
      hideProfileModal();
    }
  } catch (err) {
    toast("ØªØ¹Ø°Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

async function exportSuppliersExcel() {
  const token = Auth.getToken();
  try {
    toast("Ø¬Ø§Ø±ÙŠ ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel Ù„Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†...", "info");
    const res = await fetch("/api/export/suppliers.xlsx", { headers: { Authorization: "Bearer " + token } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "suppliers-" + new Date().toISOString().slice(0, 10) + ".xlsx";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("ØªÙ… ØªØµØ¯ÙŠØ± Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† Ø¨ØµÙŠØºØ© Excel (.xlsx) Ø¨Ù†Ø¬Ø§Ø­", "success");
  } catch (err) {
    toast("ÙØ´Ù„ ØªØµØ¯ÙŠØ± Excel: " + err.message, "error");
  }
}

async function exportSuppliersPdf() {
  toast("Ø¬Ø§Ø±ÙŠ ØªØ¬Ù‡ÙŠØ² ØªÙ‚Ø±ÙŠØ± Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©...", "info");
  try {
    const [pageRes, reg] = await Promise.all([
      Api.get("/api/suppliers?size=5000"),
      getRegisterForPrint(null)
    ]);
    const suppliers = pageRes.content || [];
    if (!suppliers.length) {
      toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª Ù…ÙˆØ±Ø¯ÙŠÙ† Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©", "warning");
      return;
    }

    const totalDebt = suppliers.reduce((sum, s) => sum + Number(s.currentDebt || 0), 0);
    const nowStr = new Date().toLocaleString("ar-DZ", { dateStyle: "long", timeStyle: "short" });

    const rows = suppliers.map((s, idx) => `
      <tr>
        <td style="text-align:center; font-family:'Almarai';">${idx + 1}</td>
        <td style="font-family:'Almarai'; font-weight:700;">${escapeHtml(s.code || 'â€”')}</td>
        <td><strong>${escapeHtml(s.name)}</strong>${s.nameAr ? '<br><small style="color:#64748b;">' + escapeHtml(s.nameAr) + '</small>' : ''}</td>
        <td style="font-family:'Almarai';">${escapeHtml(s.phone || 'â€”')}</td>
        <td>${escapeHtml(s.city || s.address || 'â€”')}</td>
        <td style="font-family:'Almarai'; font-size:11px;">${escapeHtml(s.nif || s.rc || 'â€”')}</td>
        <td style="text-align:left; font-weight:700; color:${Number(s.currentDebt || 0) > 0 ? '#b45309' : '#16a34a'};">
          ${formatCurrency(s.currentDebt || 0)}
        </td>
      </tr>
    `).join("");

    const html = `
      <div class="print-page-a4" style="padding:20px; font-family:'Almarai', Tahoma, sans-serif; direction:rtl; color:#0f172a; position:relative;">
        <div class="invoice-watermark"></div>
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
          <div>
            <h1 style="margin:0; font-size:22px; font-weight:800; color:#0f172a;">${escapeHtml(reg.tradeName || "LibrairiePro")}</h1>
            <div style="font-size:12px; color:#475569; margin-top:4px;">
              ${reg.address ? `<span>Ø§Ù„Ø¹Ù†ÙˆØ§Ù†: ${escapeHtml(reg.address)}</span> | ` : ''}
              ${reg.phone ? `<span>Ø§Ù„Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone)}</span>` : ''}
            </div>
            ${reg.rcNumber && reg.rcNumber !== 'â€”' ? `
            <div style="font-size:11px; color:#64748b; margin-top:2px;">
              RC: ${escapeHtml(reg.rcNumber)} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
            </div>` : ''}
          </div>
          <div style="text-align:left;">
            <div style="display:inline-block; background:#0f172a; color:#fff; padding:6px 14px; border-radius:4px; font-weight:700; font-size:14px;">
              Ø³Ø¬Ù„ Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† ÙˆØ¯ÙˆØ± Ø§Ù„Ù†Ø´Ø±
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">RÃ©pertoire des Fournisseurs</div>
            <div style="font-size:11px; color:#475569; margin-top:2px;">ØªØ§Ø±ÙŠØ® Ø§Ù„ØªÙ‚Ø±ÙŠØ±: ${nowStr}</div>
          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 16px; margin-bottom:16px; display:flex; justify-content:space-between; font-size:12px;">
          <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø¹Ø¯Ø¯ Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†:</strong> ${suppliers.length} Ù…ÙˆØ±Ø¯</div>
          <div><strong>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ù…Ø³ØªØ­Ù‚Ø§Øª ÙˆØ§Ù„Ø°Ù…Ù… Ù„Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†:</strong> <span style="font-weight:800; color:#b45309;">${formatCurrency(totalDebt)}</span></div>
        </div>

        <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:16px;">
          <thead>
            <tr style="background:#f1f5f9; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1;">
              <th style="padding:6px; text-align:center;">#</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ø±Ù…Ø²</th>
              <th style="padding:6px; text-align:right;">Ø§Ø³Ù… Ø§Ù„Ù…ÙˆØ±Ø¯ / Ø§Ù„Ø´Ø±ÙƒØ©</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ù‡Ø§ØªÙ</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„Ø¹Ù†ÙˆØ§Ù†</th>
              <th style="padding:6px; text-align:right;">NIF / RC</th>
              <th style="padding:6px; text-align:left;">Ø§Ù„Ø±ØµÙŠØ¯ / Ø§Ù„Ù…Ø³ØªØ­Ù‚</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr style="background:#e2e8f0; font-weight:700; border-top:2px solid #0f172a;">
              <td colspan="6" style="padding:8px 6px; text-align:right;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ù„Ù„Ù…Ø³ØªØ­Ù‚Ø§Øª:</td>
              <td style="padding:8px 6px; text-align:left; color:#b45309;">${formatCurrency(totalDebt)}</td>
            </tr>
          </tfoot>
        </table>

        <div style="text-align:center; margin-top:30px; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px;">
          Ù†Ø¸Ø§Ù… LibrairiePro â€” ØªÙ‚Ø±ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† ÙˆØ¯ÙˆØ± Ø§Ù„Ù†Ø´Ø± Ø§Ù„Ù…Ø¹ØªÙ…Ø¯
        </div>
      </div>
    `;

    openPrintWindow(html, { preview: true, title: "ØªÙ‚Ø±ÙŠØ± Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†" });
  } catch (err) {
    toast("ÙØ´Ù„ ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØªÙ‚Ø±ÙŠØ±: " + err.message, "error");
  }
}


