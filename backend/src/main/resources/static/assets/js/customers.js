/* LibrairiePro - Customers Management, Profiles & Accounts Ledger
 * EL GOLEA DEV
 */

let CUSTOMERS = [];
let ACTIVE_CUSTOMER_PROFILE = null;
let EDITING_ID = null;
let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;

let IS_SUBMITTING_PAYMENT = false;
let IS_SAVING_CUSTOMER = false;

// Initialize on DOM ready
document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ§Ù„Ø­Ø³Ø§Ø¨Ø§Øª");
  initCustomersPage();
  await loadCustomers();

  // Check URL params for direct profile open
  const urlParams = new URLSearchParams(window.location.search);
  const openCid = urlParams.get("id") || urlParams.get("customerId");
  if (openCid) {
    openCustomerProfile(Number(openCid));
  }
});

function initCustomersPage() {
  const content = document.getElementById("pageContent");
  if (!content) return;

  content.innerHTML = `
    <!-- Top KPI Summary Cards -->
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:16px; border-right:4px solid var(--primary); display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">ðŸ‘¥</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø§Ù„Ù…Ø³Ø¬Ù„ÙŠÙ†</div>
          <div style="font-size:22px; font-weight:800; color:var(--text);" id="kpiTotalCustomers">0</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid #ef4444; display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">âš ï¸</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø§Ù„Ù…Ø¯ÙŠÙ†ÙˆÙ†</div>
          <div style="font-size:22px; font-weight:800; color:#ef4444;" id="kpiIndebtedCustomers">0</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid #b91c1c; display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">ðŸ’°</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø¯ÙŠÙˆÙ† Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø§Ù„Ø¹Ø§Ù„Ù‚Ø©</div>
          <div style="font-size:20px; font-weight:800; color:#b91c1c;" id="kpiTotalDebt">0.00 DA</div>
        </div>
      </div>
      <div class="card" style="padding:16px; border-right:4px solid var(--success); display:flex; align-items:center; gap:14px;">
        <div style="font-size:28px;">âœ…</div>
        <div>
          <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø§Ù„Ù†Ø´Ø·ÙˆÙ†</div>
          <div style="font-size:22px; font-weight:800; color:var(--success);" id="kpiActiveCustomers">0</div>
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
          <select class="form-control" id="filterDebt" style="width:160px;">
            <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø±ØµØ¯Ø©</option>
            <option value="DEBT_ONLY">Ø¹Ù„ÙŠÙ‡Ù… Ø¯ÙŠÙˆÙ† Ù…Ø³ØªØ­Ù‚Ø©</option>
            <option value="ZERO_DEBT">Ø­Ø³Ø§Ø¨Ø§Øª Ù…Ø³Ø¯Ø¯Ø© (0 Ø¯ÙŠÙˆÙ†)</option>
          </select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-outline" id="exportExcelBtn" title="ØªØµØ¯ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø¥Ù„Ù‰ Ù…Ù„Ù Excel (.xlsx) Ø£ØµÙ„ÙŠ">ðŸ“Š ØªØµØ¯ÙŠØ± Excel</button>
          <button class="btn btn-outline" id="exportPdfBtn" title="ØªØµØ¯ÙŠØ± ÙˆØ·Ø¨Ø§Ø¹Ø© Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ A4">ðŸ“„ ØªØµØ¯ÙŠØ± PDF</button>
          <button class="btn btn-outline" id="refreshBtn" title="ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
          <button class="btn btn-primary" id="newCustomerBtn">+ Ø¹Ù…ÙŠÙ„ Ø¬Ø¯ÙŠØ¯</button>
        </div>
      </div>
    </div>

    <!-- Table Container -->
    <div id="tableArea"></div>
    <div id="paginationArea"></div>
  `;

  document.getElementById("newCustomerBtn")?.addEventListener("click", openCreateModal);
  document.getElementById("refreshBtn")?.addEventListener("click", () => { CURRENT_PAGE = 0; loadCustomers(); });
  document.getElementById("searchInput")?.addEventListener("input", debounce(() => { CURRENT_PAGE = 0; loadCustomers(); }, 300));
  document.getElementById("filterStatus")?.addEventListener("change", () => { CURRENT_PAGE = 0; loadCustomers(); });
  document.getElementById("filterDebt")?.addEventListener("change", () => { CURRENT_PAGE = 0; loadCustomers(); });
  document.getElementById("exportExcelBtn")?.addEventListener("click", exportCustomersExcel);
  document.getElementById("exportPdfBtn")?.addEventListener("click", exportCustomersPdf);

  // Profile tabs event listeners
  document.querySelectorAll("#profileTabs .tab").forEach(t => {
    t.addEventListener("click", () => switchProfileTab(t.dataset.profileTab));
  });
}

// ==========================================
// 1. LOAD & RENDER CUSTOMERS LIST
// ==========================================

async function loadCustomers() {
  const q = document.getElementById("searchInput")?.value.trim() || "";
  const statusFilter = document.getElementById("filterStatus")?.value || "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (statusFilter === "ACTIVE") params.set("active", "true");
  if (statusFilter === "INACTIVE") params.set("active", "false");
  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  try {
    const result = await Api.get("/api/customers?" + params.toString());
    CUSTOMERS = result.content || [];

    // Filter debt in client memory if specified
    const debtFilter = document.getElementById("filterDebt")?.value;
    let displayList = CUSTOMERS;
    if (debtFilter === "DEBT_ONLY") {
      displayList = CUSTOMERS.filter(c => (Number(c.currentDebt) || 0) > 0);
    } else if (debtFilter === "ZERO_DEBT") {
      displayList = CUSTOMERS.filter(c => (Number(c.currentDebt) || 0) <= 0);
    }

    renderCustomersTable(displayList);
    renderPagination(result);
    updateKpis();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡: " + err.message, "error");
  }
}

async function updateKpis() {
  try {
    // Fetch broad set of customers for accurate KPI sums
    const allRes = await Api.get("/api/customers?size=500");
    const all = allRes.content || [];

    let totalDebt = 0;
    let indebted = 0;
    let active = 0;

    all.forEach(c => {
      const debt = Number(c.currentDebt) || 0;
      if (debt > 0) {
        totalDebt += debt;
        indebted++;
      }
      if (c.active) active++;
    });

    const elTotal = document.getElementById("kpiTotalCustomers");
    const elIndebted = document.getElementById("kpiIndebtedCustomers");
    const elDebt = document.getElementById("kpiTotalDebt");
    const elActive = document.getElementById("kpiActiveCustomers");

    if (elTotal) elTotal.textContent = all.length;
    if (elIndebted) elIndebted.textContent = indebted;
    if (elDebt) elDebt.textContent = formatCurrency(totalDebt);
    if (elActive) elActive.textContent = active;
  } catch (e) {
    console.warn("KPI calculation error:", e);
  }
}

function renderCustomersTable(list) {
  const container = document.getElementById("tableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state" style="padding:40px; text-align:center;">
          <div style="font-size:36px; margin-bottom:10px;">ðŸ‘¥</div>
          <h3>Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø¹Ù…Ù„Ø§Ø¡ ÙŠØ·Ø§Ø¨Ù‚ÙˆÙ† Ù…Ø¹Ø§ÙŠÙŠØ± Ø§Ù„Ø¨Ø­Ø«</h3>
          <p class="text-muted">Ø£Ø¶Ù Ø¹Ù…ÙŠÙ„Ø§Ù‹ Ø¬Ø¯ÙŠØ¯Ø§Ù‹ Ø£Ùˆ Ø§Ø¶Ø¨Ø· Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„ØªØµÙÙŠØ©.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(c => {
    const debt = Number(c.currentDebt) || 0;
    const debtDisplay = debt > 0
      ? `<span style="color:#b91c1c; font-weight:800; background:#fef2f2; padding:3px 8px; border-radius:4px; border:1px solid #fecaca;">${formatCurrency(debt)}</span>`
      : `<span style="color:#10b981; font-weight:600;">0.00 DA</span>`;

    const limit = Number(c.creditLimit) || 0;
    const limitDisplay = limit > 0 ? formatCurrency(limit) : '<span class="text-muted">ØºÙŠØ± Ù…Ø­Ø¯Ø¯</span>';

    const typeBadge = c.customerType === "WHOLESALE"
      ? '<span class="badge" style="background:#e0e7ff; color:#3730a3;">Ø¬Ù…Ù„Ø©</span>'
      : (c.customerType === "VIP"
          ? '<span class="badge" style="background:#fef3c7; color:#92400e;">VIP</span>'
          : '<span class="badge" style="background:#f1f5f9; color:#475569;">ØªØ¬Ø²Ø¦Ø©</span>');

    return `
      <tr style="cursor:pointer;" data-customer-row="${c.id}">
        <td><strong>#${c.id}</strong></td>
        <td><code>${escapeHtml(c.code || "â€”")}</code></td>
        <td>
          <div style="font-weight:700; color:var(--text);">${escapeHtml(c.name)}</div>
          ${c.nameAr ? `<div style="font-size:12px; color:var(--text-muted);">${escapeHtml(c.nameAr)}</div>` : ""}
        </td>
        <td>
          <div>${escapeHtml(c.phone || "â€”")}</div>
          ${c.email ? `<div style="font-size:11px; color:var(--text-muted);">${escapeHtml(c.email)}</div>` : ""}
        </td>
        <td>
          <div>${escapeHtml(c.city || "â€”")}</div>
          ${c.address ? `<div style="font-size:11px; color:var(--text-muted); max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(c.address)}</div>` : ""}
        </td>
        <td>${typeBadge}</td>
        <td>${debtDisplay}</td>
        <td><small>${limitDisplay}</small></td>
        <td>${c.active ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
        <td onclick="event.stopPropagation();">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" data-action="profile" data-id="${c.id}" title="ÙØªØ­ Ù…Ù„Ù Ø§Ù„Ø¹Ù…ÙŠÙ„ Ø§Ù„ÙƒØ§Ù…Ù„">
              ðŸ‘ï¸ Ø§Ù„Ù…Ù„Ù
            </button>
            <button class="btn btn-success" style="padding:4px 8px; font-size:12px;" data-action="pos-sale" data-id="${c.id}" title="Ø¨ÙŠØ¹ Ù„Ù„Ø¹Ù…ÙŠÙ„ Ø¹Ø¨Ø± POS">
              ðŸ›’ Ø¨ÙŠØ¹
            </button>
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px; color:#059669; border-color:#059669;" data-action="pay" data-id="${c.id}" title="ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø©">
              ðŸ’µ Ø¯ÙØ¹Ø©
            </button>
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" data-action="edit" data-id="${c.id}" title="ØªØ¹Ø¯ÙŠÙ„">
              âœï¸
            </button>
            <button class="btn btn-danger" style="padding:4px 8px; font-size:12px;" data-action="delete" data-id="${c.id}" title="Ø­Ø°Ù">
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
            <th>Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„</th>
            <th>Ø§Ù„Ù‡Ø§ØªÙ</th>
            <th>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„Ø¹Ù†ÙˆØ§Ù†</th>
            <th>Ø§Ù„ØªØµÙ†ÙŠÙ</th>
            <th>Ø±ØµÙŠØ¯ Ø§Ù„Ø¯ÙŠÙ†</th>
            <th>Ø­Ø¯ Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù†</th>
            <th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th style="min-width:210px;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø³Ø±ÙŠØ¹Ø©</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;

  // Row click opens profile
  container.querySelectorAll("[data-customer-row]").forEach(tr => {
    tr.addEventListener("click", () => openCustomerProfile(Number(tr.dataset.customerRow)));
  });

  // Action buttons
  container.querySelectorAll("[data-action='profile']").forEach(b =>
    b.addEventListener("click", () => openCustomerProfile(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='pos-sale']").forEach(b =>
    b.addEventListener("click", () => directPosSale(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='pay']").forEach(b =>
    b.addEventListener("click", () => openCustomerPaymentModal(Number(b.dataset.id))));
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
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadCustomers(); }));
}

// ==========================================
// 2. DIRECT POS SALE INTEGRATION
// ==========================================

function directPosSale(customerId) {
  if (!customerId) return;
  // Seamless redirect to POS with customerId query parameter
  window.location.href = `/pos.html?customerId=${customerId}`;
}

// ==========================================
// 3. COMPREHENSIVE CUSTOMER PROFILE & STATEMENT
// ==========================================

async function openCustomerProfile(id) {
  try {
    const [cust, salesRes, payments, returnsRes] = await Promise.all([
      Api.get("/api/customers/" + id),
      Api.get(`/api/sales?customerId=${id}&size=200`),
      Api.get(`/api/returns/customer-payments?customerId=${id}`),
      Api.get("/api/returns/sales?size=200")
    ]);

    const sales = (salesRes && salesRes.content) || [];
    const customerPayments = payments || [];
    const allReturns = (returnsRes && returnsRes.content) || [];
    const customerReturns = allReturns.filter(r => r.customerId === id);

    ACTIVE_CUSTOMER_PROFILE = {
      customer: cust,
      sales: sales,
      payments: customerPayments,
      returns: customerReturns
    };

    renderCustomerProfileModal();
    showProfileModal();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ÙØªØ­ Ù…Ù„Ù Ø§Ù„Ø¹Ù…ÙŠÙ„: " + err.message, "error");
  }
}

function renderCustomerProfileModal() {
  if (!ACTIVE_CUSTOMER_PROFILE) return;
  const { customer, sales, payments, returns } = ACTIVE_CUSTOMER_PROFILE;

  // Render Header
  const headerEl = document.getElementById("profileHeaderInfo");
  const debt = Number(customer.currentDebt) || 0;
  const debtBadge = debt > 0
    ? `<span style="background:#fee2e2; color:#991b1b; padding:4px 10px; border-radius:12px; font-size:13px; font-weight:800; border:1px solid #fecaca;">Ø±ØµÙŠØ¯ Ø§Ù„Ø¯ÙŠÙ†: ${formatCurrency(debt)}</span>`
    : `<span style="background:#d1fae5; color:#065f46; padding:4px 10px; border-radius:12px; font-size:13px; font-weight:700;">Ø§Ù„Ø­Ø³Ø§Ø¨ Ø®Ø§Ù„Øµ (0 Ø¯ÙŠÙˆÙ†)</span>`;

  headerEl.innerHTML = `
    <div style="font-size:24px;">ðŸ‘¤</div>
    <div>
      <div style="font-size:18px; font-weight:800; color:var(--text); display:flex; align-items:center; gap:8px;">
        ${escapeHtml(customer.name)}
        ${customer.nameAr ? `<span style="font-size:14px; color:var(--text-muted); font-weight:500;">(${escapeHtml(customer.nameAr)})</span>` : ""}
        ${debtBadge}
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
        <span>Ø§Ù„Ø±Ù…Ø²: <strong>${escapeHtml(customer.code || '#' + customer.id)}</strong></span> |
        <span>Ø§Ù„Ù‡Ø§ØªÙ: <strong>${escapeHtml(customer.phone || 'â€”')}</strong></span> |
        <span>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©: <strong>${escapeHtml(customer.city || 'â€”')}</strong></span> |
        <span>ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØ³Ø¬ÙŠÙ„: <strong>${formatDate(customer.createdAt)}</strong></span>
      </div>
    </div>
  `;

  // Bind Header Action Buttons
  const venteBtn = document.getElementById("profileVenteBtn");
  if (venteBtn) {
    venteBtn.onclick = () => directPosSale(customer.id);
  }
  const paymentBtn = document.getElementById("profilePaymentBtn");
  if (paymentBtn) {
    paymentBtn.onclick = () => openCustomerPaymentModal(customer.id);
  }
  const editBtn = document.getElementById("profileEditBtn");
  if (editBtn) {
    editBtn.onclick = () => { hideProfileModal(); openEditModal(customer.id); };
  }
  const printStatementBtn = document.getElementById("profilePrintStatementBtn");
  if (printStatementBtn) {
    printStatementBtn.onclick = () => printCurrentCustomerStatement();
  }

  // Calculate Real Financial Totals
  const totalSales = sales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) +
                    sales.reduce((sum, s) => sum + (Number(s.paidAmount) || 0), 0);
  const totalReturns = returns.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  const invoiceCount = sales.length;
  const fullyPaidCount = sales.filter(s => (Number(s.paidAmount) || 0) >= (Number(s.total) || 0)).length;
  const unpaidCount = invoiceCount - fullyPaidCount;

  // Render 1. Financial Summary Panel
  const summaryEl = document.getElementById("profileSummaryArea");
  summaryEl.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:14px; background:#eff6ff; border:1px solid #bfdbfe;">
        <div style="font-size:12px; color:#1e40af; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ù…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„</div>
        <div style="font-size:20px; font-weight:800; color:#1e3a8a; margin-top:4px;">${formatCurrency(totalSales)}</div>
        <div style="font-size:11px; color:#3b82f6; margin-top:2px;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ù…Ø³Ø¬Ù„Ø©</div>
      </div>
      <div class="card" style="padding:14px; background:#f0fdf4; border:1px solid #bbf7d0;">
        <div style="font-size:12px; color:#166534; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø©</div>
        <div style="font-size:20px; font-weight:800; color:#14532d; margin-top:4px;">${formatCurrency(totalPaid)}</div>
        <div style="font-size:11px; color:#22c55e; margin-top:2px;">Ø¯ÙØ¹Ø§Øª Ù†Ù‚Ø¯ÙŠØ©ØŒ Ø³Ù†Ø¯Ø§ØªØŒ ÙˆØ¨Ø·Ø§Ù‚Ø§Øª</div>
      </div>
      <div class="card" style="padding:14px; background:#fef2f2; border:1px solid #fecaca;">
        <div style="font-size:12px; color:#991b1b; font-weight:700;">Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù…Ø³ØªØ­Ù‚ (Ø§Ù„Ø¯ÙŠÙˆÙ†)</div>
        <div style="font-size:20px; font-weight:800; color:#b91c1c; margin-top:4px;">${formatCurrency(debt)}</div>
        <div style="font-size:11px; color:#ef4444; margin-top:2px;">Ø±ØµÙŠØ¯ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ Ø¨Ø°Ù…ØªÙ‡</div>
      </div>
      <div class="card" style="padding:14px; background:#faf5ff; border:1px solid #e9d5ff;">
        <div style="font-size:12px; color:#6b21a8; font-weight:700;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø±ØªØ¬Ø¹Ø§Øª</div>
        <div style="font-size:20px; font-weight:800; color:#581c87; margin-top:4px;">${formatCurrency(totalReturns)}</div>
        <div style="font-size:11px; color:#a855f7; margin-top:2px;">Ø¨Ø¶Ø§Ø¹Ø© Ù…Ø±ØªØ¬Ø¹Ø© ÙˆÙ…Ø³ØªØ±Ø¯Ø©</div>
      </div>
      <div class="card" style="padding:14px; background:#fffbeb; border:1px solid #fde68a;">
        <div style="font-size:12px; color:#92400e; font-weight:700;">Ø¹Ø¯Ø¯ Ø§Ù„ÙÙˆØ§ØªÙŠØ± Ø§Ù„ÙƒÙ„ÙŠ</div>
        <div style="font-size:20px; font-weight:800; color:#78350f; margin-top:4px;">${invoiceCount} ÙØ§ØªÙˆØ±Ø©</div>
        <div style="font-size:11px; color:#d97706; margin-top:2px;">${fullyPaidCount} Ù…Ø³Ø¯Ø¯Ø© ÙƒÙ„ÙŠÙ‹Ø§ | ${unpaidCount} ØºÙŠØ± Ù…Ø³Ø¯Ø¯Ø© Ø£Ùˆ Ø¬Ø²Ø¦ÙŠØ©</div>
      </div>
      <div class="card" style="padding:14px; background:#f8fafc; border:1px solid var(--border);">
        <div style="font-size:12px; color:var(--text-muted); font-weight:700;">Ø§Ù„Ø­Ø¯ Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù†ÙŠ Ø§Ù„Ù…Ø³Ù…ÙˆØ­</div>
        <div style="font-size:20px; font-weight:800; color:var(--text); margin-top:4px;">${formatCurrency(customer.creditLimit || 0)}</div>
        <div style="font-size:11px; color:${debt > (Number(customer.creditLimit)||0) && (Number(customer.creditLimit)||0) > 0 ? '#b91c1c' : 'var(--text-muted)'}; margin-top:2px;">
          ${debt > (Number(customer.creditLimit)||0) && (Number(customer.creditLimit)||0) > 0 ? 'âš ï¸ ØªØ¬Ø§ÙˆØ² Ø§Ù„Ø­Ø¯ Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù†ÙŠ!' : 'Ø¶Ù…Ù† Ø§Ù„Ø­Ø¯ÙˆØ¯ Ø§Ù„Ù…Ù‚Ø¨ÙˆÙ„Ø©'}
        </div>
      </div>
    </div>

    <!-- Quick Action Banner inside Summary -->
    <div style="padding:14px 18px; background:#f8fafc; border:1px solid var(--border); border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div>
        <div style="font-weight:700; color:var(--text);">Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ù…Ø¨Ø§Ø´Ø± ÙˆØ³Ø¯Ø§Ø¯ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª</div>
        <div style="font-size:12px; color:var(--text-muted);">Ø§ÙØªØ­ Ù†Ù‚Ø·Ø© Ø§Ù„Ø¨ÙŠØ¹ POS Ù„Ù„Ø¨ÙŠØ¹ Ø§Ù„ÙÙˆØ±ÙŠ Ù…Ø¹ ØªØ·Ø¨ÙŠÙ‚ Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø¹Ù…ÙŠÙ„ (${customer.customerType || 'RETAIL'}) Ø£Ùˆ Ø³Ø¬Ù„ Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø§Ù„Ø¢Ù†.</div>
      </div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-success" onclick="directPosSale(${customer.id})">ðŸ›’ Ø¨ÙŠØ¹ Ù„Ù„Ø¹Ù…ÙŠÙ„ (POS)</button>
        <button class="btn btn-primary" onclick="openCustomerPaymentModal(${customer.id})">ðŸ’µ ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø©</button>
      </div>
    </div>
  `;

  // Render 2. Ledger Panel
  renderCustomerLedger(sales, payments, returns);

  // Render 3. Statement Panel
  renderCustomerStatementView();

  // Render 4. Basic Info Panel
  const infoEl = document.getElementById("profileInfoArea");
  infoEl.innerHTML = `
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
      <div class="card" style="padding:16px;">
        <div class="card-header" style="margin-bottom:12px;"><div class="card-title">Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø§ØªØµØ§Ù„ ÙˆØ§Ù„ØªØ¹Ø±ÙŠÙ</div></div>
        <table style="width:100%; font-size:13px;">
          <tr><td style="color:var(--text-muted); width:130px;">Ø§Ù„Ø§Ø³Ù… Ø§Ù„ØªØ¬Ø§Ø±ÙŠ:</td><td><strong>${escapeHtml(customer.name)}</strong></td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©:</td><td>${escapeHtml(customer.nameAr || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø±Ù…Ø² / Ø§Ù„Ù…Ø¹Ø±Ù:</td><td><code>${escapeHtml(customer.code || '#' + customer.id)}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ:</td><td>${escapeHtml(customer.phone || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ:</td><td>${escapeHtml(customer.email || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„ÙˆÙ„Ø§ÙŠØ©:</td><td>${escapeHtml(customer.city || 'â€”')}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø§Ù„Ø¹Ù†ÙˆØ§Ù†:</td><td>${escapeHtml(customer.address || 'â€”')}</td></tr>
        </table>
      </div>

      <div class="card" style="padding:16px;">
        <div class="card-header" style="margin-bottom:12px;"><div class="card-title">Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ© ÙˆØ§Ù„Ù…Ø§Ù„ÙŠØ©</div></div>
        <table style="width:100%; font-size:13px;">
          <tr><td style="color:var(--text-muted); width:130px;">ØªØµÙ†ÙŠÙ Ø§Ù„Ø¹Ù…ÙŠÙ„:</td><td><strong>${customer.customerType || 'RETAIL'}</strong></td></tr>
          <tr><td style="color:var(--text-muted);">Ø±Ù‚Ù… NIF:</td><td><code>${escapeHtml(customer.nif || 'â€”')}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø±Ù‚Ù… Ø§Ù„Ø³Ø¬Ù„ RC:</td><td><code>${escapeHtml(customer.rc || 'â€”')}</code></td></tr>
          <tr><td style="color:var(--text-muted);">Ø­Ø¯ Ø§Ù„Ø§Ø¦ØªÙ…Ø§Ù†:</td><td>${formatCurrency(customer.creditLimit || 0)}</td></tr>
          <tr><td style="color:var(--text-muted);">Ø±ØµÙŠØ¯ Ø§Ù„Ø¯ÙŠÙ† Ø§Ù„Ø­Ø§Ù„ÙŠ:</td><td><strong style="color:#b91c1c;">${formatCurrency(customer.currentDebt || 0)}</strong></td></tr>
          <tr><td style="color:var(--text-muted);">Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø³Ø§Ø¨:</td><td>${customer.active ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td></tr>
          <tr><td style="color:var(--text-muted);">ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥Ù†Ø´Ø§Ø¡:</td><td>${formatDate(customer.createdAt)}</td></tr>
        </table>
      </div>
    </div>

    ${customer.notes ? `
      <div class="card" style="padding:16px; margin-top:16px;">
        <div style="font-weight:700; margin-bottom:6px; color:var(--text-muted);">Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø®Ø§ØµØ©:</div>
        <div style="font-size:14px; line-height:1.6; white-space:pre-wrap;">${escapeHtml(customer.notes)}</div>
      </div>
    ` : ""}
  `;
}

function renderCustomerLedger(sales, payments, returns) {
  const ledgerEl = document.getElementById("profileLedgerArea");
  if (!ledgerEl) return;

  // Combine into single chronological timeline
  const timeline = [];

  sales.forEach(s => {
    timeline.push({
      date: new Date(s.createdAt),
      docNumber: s.saleNumber,
      docType: "SALE",
      title: "ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹",
      debit: Number(s.total) || 0, // Customer owes this
      credit: 0,
      paidOnSale: Number(s.paidAmount) || 0,
      status: s.status,
      refId: s.id,
      notes: s.notes || s.paymentMethod
    });
  });

  payments.forEach(p => {
    timeline.push({
      date: new Date(p.paidAt || p.createdAt),
      docNumber: `REC-CUST-${p.id}`,
      docType: "PAYMENT",
      title: "Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¯ÙØ¹Ø©",
      debit: 0,
      credit: Number(p.amount) || 0, // Customer pays, reducing debt
      status: "COMPLETED",
      refId: p.id,
      notes: p.notes || (p.reference ? "Ù…Ø±Ø¬Ø¹: " + p.reference : p.paymentMethod),
      paymentObj: p
    });
  });

  returns.forEach(r => {
    timeline.push({
      date: new Date(r.createdAt),
      docNumber: r.returnNumber || `RET-${r.id}`,
      docType: "RETURN",
      title: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø¨ÙŠØ¹Ø§Øª",
      debit: 0,
      credit: Number(r.total) || 0, // Return credit reduces debt
      status: "REFUNDED",
      refId: r.id,
      notes: r.reason || "Ù…Ø±ØªØ¬Ø¹ Ø¨Ø¶Ø§Ø¹Ø©"
    });
  });

  // Sort ascending by date for running balance calculation
  timeline.sort((a, b) => a.date - b.date);

  let runningBalance = 0;
  timeline.forEach(row => {
    runningBalance += (row.debit - row.credit);
    row.balanceAfter = runningBalance;
  });

  // Display newest first in ledger table
  const displayRows = [...timeline].reverse();

  if (!displayRows.length) {
    ledgerEl.innerHTML = `<div class="empty-state" style="padding:40px; text-align:center;"><p class="text-muted">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù…Ù„ÙŠØ§Øª Ù…Ø³Ø¬Ù„Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù…ÙŠÙ„ Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†.</p></div>`;
    return;
  }

  const tableRows = displayRows.map(row => {
    const typeBadge = row.docType === "SALE"
      ? '<span class="badge" style="background:#eff6ff; color:#1d4ed8;">ðŸ§¾ ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹</span>'
      : (row.docType === "PAYMENT"
          ? '<span class="badge" style="background:#f0fdf4; color:#15803d;">ðŸ’µ Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¯ÙØ¹Ø©</span>'
          : '<span class="badge" style="background:#fef2f2; color:#b91c1c;">â†©ï¸ Ù…Ø±ØªØ¬Ø¹ Ù…Ø¨ÙŠØ¹Ø§Øª</span>');

    const debitCol = row.debit > 0 ? `<strong>${formatCurrency(row.debit)}</strong>` : '<span class="text-muted">â€”</span>';
    const creditCol = row.credit > 0 ? `<strong style="color:#059669;">${formatCurrency(row.credit)}</strong>` : '<span class="text-muted">â€”</span>';
    const balanceCol = row.balanceAfter > 0
      ? `<strong style="color:#b91c1c;">${formatCurrency(row.balanceAfter)}</strong>`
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
          ${row.docType === "SALE" ? `
            <a href="/sales.html?id=${row.refId}" target="_blank" class="btn btn-outline" style="padding:3px 8px; font-size:11px;">Ø¹Ø±Ø¶ Ø§Ù„ÙØ§ØªÙˆØ±Ø©</a>
          ` : (row.docType === "PAYMENT" ? `
            <button class="btn btn-outline" style="padding:3px 8px; font-size:11px;" onclick="printCustomerPaymentVoucherById(${row.refId})">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø³Ù†Ø¯</button>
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
            <th>Ù…Ø¯ÙŠÙ† (+Ø¯ÙŠÙ†)</th>
            <th>Ø¯Ø§Ø¦Ù† (-Ø¯ÙŠÙ†)</th>
            <th>Ø§Ù„Ø±ØµÙŠØ¯ Ø¨Ø¹Ø¯ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©</th>
            <th>Ø§Ù„Ø¨ÙŠØ§Ù† / Ù…Ù„Ø§Ø­Ø¸Ø§Øª</th>
            <th>Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  `;
}

function renderCustomerStatementView() {
  const statementEl = document.getElementById("profileStatementArea");
  if (!statementEl || !ACTIVE_CUSTOMER_PROFILE) return;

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
            <option value="SALES">Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙÙ‚Ø·</option>
            <option value="PAYMENTS">Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø§Øª ÙˆØ§Ù„Ø³Ù†Ø¯Ø§Øª ÙÙ‚Ø·</option>
          </select>
        </div>
        <button class="btn btn-primary" onclick="generateCustomerStatementPreview()">ðŸ” Ø§Ø³ØªØ®Ø±Ø§Ø¬ Ø§Ù„ÙƒØ´Ù</button>
        <button class="btn btn-outline" onclick="printCurrentCustomerStatement()">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© ÙƒØ´Ù Ø§Ù„Ø­Ø³Ø§Ø¨</button>
      </div>
    </div>

    <div id="statementContentContainer" style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:20px;">
      <!-- Generated statement table -->
    </div>
  `;

  generateCustomerStatementPreview();
}

function generateCustomerStatementPreview() {
  if (!ACTIVE_CUSTOMER_PROFILE) return;
  const { customer, sales, payments, returns } = ACTIVE_CUSTOMER_PROFILE;

  const fromVal = document.getElementById("stmtFromDate")?.value;
  const toVal = document.getElementById("stmtToDate")?.value;
  const opType = document.getElementById("stmtOpType")?.value || "ALL";

  const fromDate = fromVal ? new Date(fromVal + "T00:00:00") : new Date(0);
  const toDate = toVal ? new Date(toVal + "T23:59:59") : new Date(8640000000000000);

  // Build full timeline
  const fullTimeline = [];
  sales.forEach(s => {
    fullTimeline.push({
      date: new Date(s.createdAt),
      docNumber: s.saleNumber,
      docType: "SALE",
      label: "ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹",
      debit: Number(s.total) || 0,
      credit: 0
    });
  });
  payments.forEach(p => {
    fullTimeline.push({
      date: new Date(p.paidAt || p.createdAt),
      docNumber: `REC-CUST-${p.id}`,
      docType: "PAYMENT",
      label: "Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¯ÙØ¹Ø©",
      debit: 0,
      credit: Number(p.amount) || 0
    });
  });
  returns.forEach(r => {
    fullTimeline.push({
      date: new Date(r.createdAt),
      docNumber: r.returnNumber || `RET-${r.id}`,
      docType: "RETURN",
      label: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø¨ÙŠØ¹Ø§Øª",
      debit: 0,
      credit: Number(r.total) || 0
    });
  });

  fullTimeline.sort((a, b) => a.date - b.date);

  // Calculate opening balance before 'fromDate'
  let openingBalance = 0;
  const periodMovements = [];

  fullTimeline.forEach(tx => {
    if (tx.date < fromDate) {
      openingBalance += (tx.debit - tx.credit);
    } else if (tx.date <= toDate) {
      if (opType === "ALL" || (opType === "SALES" && tx.docType === "SALE") || (opType === "PAYMENTS" && tx.docType === "PAYMENT")) {
        periodMovements.push(tx);
      }
    }
  });

  let running = openingBalance;
  let totalDebitPeriod = 0;
  let totalCreditPeriod = 0;

  const rows = periodMovements.map(m => {
    running += (m.debit - m.credit);
    totalDebitPeriod += m.debit;
    totalCreditPeriod += m.credit;

    return `
      <tr>
        <td>${formatDate(m.date)}</td>
        <td><code>${escapeHtml(m.docNumber)}</code></td>
        <td>${m.label}</td>
        <td>${m.debit > 0 ? formatCurrency(m.debit) : 'â€”'}</td>
        <td style="color:#059669;">${m.credit > 0 ? formatCurrency(m.credit) : 'â€”'}</td>
        <td><strong>${formatCurrency(running)}</strong></td>
      </tr>`;
  }).join("");

  const container = document.getElementById("statementContentContainer");
  if (!container) return;

  container.innerHTML = `
    <div style="border-bottom:2px solid var(--primary); padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-start;">
      <div>
        <h3 style="margin:0; color:var(--primary); font-size:18px;">ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¹Ù…ÙŠÙ„ â€” RELEVÃ‰ DE COMPTE CLIENT</h3>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
          Ø§Ù„ÙØªØ±Ø© Ù…Ù†: <strong>${fromVal || 'Ø§Ù„Ø¨Ø¯Ø§ÙŠØ©'}</strong> Ø¥Ù„Ù‰: <strong>${toVal || 'Ø§Ù„Ø¢Ù†'}</strong>
        </div>
      </div>
      <div style="text-align:left;">
        <div style="font-weight:700; font-size:15px;">${escapeHtml(customer.name)}</div>
        <div style="font-size:12px; color:var(--text-muted);">Ù‡Ø§ØªÙ: ${escapeHtml(customer.phone || 'â€”')} | Ø§Ù„Ø±Ù…Ø²: ${escapeHtml(customer.code || '#' + customer.id)}</div>
      </div>
    </div>

    <!-- Opening Balance -->
    <div style="padding:10px 14px; background:#f8fafc; border:1px solid var(--border); border-radius:6px; margin-bottom:12px; display:flex; justify-content:space-between; font-weight:700;">
      <span>Ø±ØµÙŠØ¯ Ø¨Ø¯Ø§ÙŠØ© Ø§Ù„ÙØªØ±Ø© (Solde initial):</span>
      <span style="color:${openingBalance > 0 ? '#b91c1c' : '#10b981'};">${formatCurrency(openingBalance)}</span>
    </div>

    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
            <th>Ø±Ù‚Ù… Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
            <th>Ø§Ù„Ø¨ÙŠØ§Ù†</th>
            <th>Ø§Ù„Ù…Ø¯ÙŠÙ† (+DÃ©bit)</th>
            <th>Ø§Ù„Ø¯Ø§Ø¦Ù† (-CrÃ©dit)</th>
            <th>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ø¬Ø§Ø±ÙŠ</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="6" style="text-align:center; padding:20px; color:#64748b;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø±ÙƒØ§Øª ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„ÙØªØ±Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©</td></tr>'}
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9; font-weight:700;">
            <td colspan="3" style="text-align:left;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙØªØ±Ø©:</td>
            <td>${formatCurrency(totalDebitPeriod)}</td>
            <td style="color:#059669;">${formatCurrency(totalCreditPeriod)}</td>
            <td style="color:#b91c1c; font-size:15px;">${formatCurrency(running)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div style="margin-top:16px; padding:12px 16px; background:#eff6ff; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
      <span style="font-weight:700; color:#1e40af;">Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ø¹Ù„Ù‰ Ø§Ù„Ø¹Ù…ÙŠÙ„ (Solde final dÃ»):</span>
      <strong style="font-size:18px; color:#b91c1c;">${formatCurrency(running)}</strong>
    </div>
  `;
}

async function printCurrentCustomerStatement() {
  if (!ACTIVE_CUSTOMER_PROFILE) return;
  const { customer, sales, payments, returns } = ACTIVE_CUSTOMER_PROFILE;

  const fromVal = document.getElementById("stmtFromDate")?.value || "";
  const toVal = document.getElementById("stmtToDate")?.value || "";
  const fromDate = fromVal ? new Date(fromVal + "T00:00:00") : new Date(0);
  const toDate = toVal ? new Date(toVal + "T23:59:59") : new Date(8640000000000000);

  const fullTimeline = [];
  sales.forEach(s => fullTimeline.push({ date: new Date(s.createdAt), doc: s.saleNumber, label: "ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹", debit: Number(s.total)||0, credit: 0 }));
  payments.forEach(p => fullTimeline.push({ date: new Date(p.paidAt||p.createdAt), doc: `REC-CUST-${p.id}`, label: "Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¯ÙØ¹Ø©", debit: 0, credit: Number(p.amount)||0 }));
  returns.forEach(r => fullTimeline.push({ date: new Date(r.createdAt), doc: r.returnNumber||`RET-${r.id}`, label: "Ù…Ø±ØªØ¬Ø¹ Ù…Ø¨ÙŠØ¹Ø§Øª", debit: 0, credit: Number(r.total)||0 }));
  fullTimeline.sort((a,b) => a.date - b.date);

  let openingBalance = 0;
  const period = [];
  fullTimeline.forEach(tx => {
    if (tx.date < fromDate) openingBalance += (tx.debit - tx.credit);
    else if (tx.date <= toDate) period.push(tx);
  });

  let running = openingBalance;
  let totalDebit = 0, totalCredit = 0;

  const rows = period.map(m => {
    running += (m.debit - m.credit);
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
          <div class="invoice-title" style="color:#1e40af;">ÙƒØ´Ù Ø­Ø³Ø§Ø¨ Ø¹Ù…ÙŠÙ„</div>
          <div style="font-size:12px; font-weight:700; color:#64748b;">RELEVÃ‰ DE COMPTE CLIENT</div>
          <div class="invoice-meta">
            <div><strong>ØªØ§Ø±ÙŠØ® Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©:</strong> ${formatDate(new Date())}</div>
            <div><strong>Ø§Ù„ÙØªØ±Ø©:</strong> ${fromVal || 'Ø§Ù„Ø¨Ø¯Ø§ÙŠØ©'} Ø¥Ù„Ù‰ ${toVal || 'Ø§Ù„Ø¢Ù†'}</div>
          </div>
        </div>
      </div>

      <div class="customer-box" style="display:flex; justify-content:space-between; margin-bottom:16px;">
        <div>
          <div><strong>Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(customer.name)} ${customer.nameAr ? '(' + escapeHtml(customer.nameAr) + ')' : ''}</div>
          <div><strong>Ø§Ù„Ù‡Ø§ØªÙ:</strong> ${escapeHtml(customer.phone || 'â€”')} | <strong>Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©:</strong> ${escapeHtml(customer.city || 'â€”')}</div>
          <div><strong>Ø§Ù„Ø¹Ù†ÙˆØ§Ù†:</strong> ${escapeHtml(customer.address || 'â€”')}</div>
        </div>
        <div style="text-align:left;">
          <div><strong>Ø±Ù…Ø² Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(customer.code || '#' + customer.id)}</div>
          <div><strong>NIF:</strong> ${escapeHtml(customer.nif || 'â€”')} | <strong>RC:</strong> ${escapeHtml(customer.rc || 'â€”')}</div>
        </div>
      </div>

      <div style="padding:8px 12px; background:#f1f5f9; border-radius:4px; margin-bottom:12px; display:flex; justify-content:space-between; font-size:13px; font-weight:700;">
        <span>Ø±ØµÙŠØ¯ Ø¨Ø¯Ø§ÙŠØ© Ø§Ù„ÙØªØ±Ø© (Solde initial):</span>
        <span>${formatCurrency(openingBalance)}</span>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:16px;">
        <thead>
          <tr style="background:#1e40af; color:#fff;">
            <th style="padding:8px; border:1px solid #1e40af;">Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
            <th style="padding:8px; border:1px solid #1e40af;">Ø±Ù‚Ù… Ø§Ù„Ù…Ø³ØªÙ†Ø¯</th>
            <th style="padding:8px; border:1px solid #1e40af;">Ø§Ù„Ø¨ÙŠØ§Ù†</th>
            <th style="padding:8px; border:1px solid #1e40af;">Ø§Ù„Ù…Ø¯ÙŠÙ† (DÃ©bit)</th>
            <th style="padding:8px; border:1px solid #1e40af;">Ø§Ù„Ø¯Ø§Ø¦Ù† (CrÃ©dit)</th>
            <th style="padding:8px; border:1px solid #1e40af;">Ø§Ù„Ø±ØµÙŠØ¯ Ø¨Ø¹Ø¯ Ø§Ù„Ø­Ø±ÙƒØ©</th>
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

      <div style="padding:12px; background:#e0e7ff; border-radius:6px; display:flex; justify-content:space-between; font-size:14px; font-weight:800;">
        <span>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø§Ù„Ù…Ø³ØªØ­Ù‚ Ø¹Ù„Ù‰ Ø§Ù„Ø¹Ù…ÙŠÙ„ (Solde final dÃ»):</span>
        <span style="color:#b91c1c;">${formatCurrency(running)}</span>
      </div>

      <div style="display:flex; justify-content:space-between; margin-top:40px; font-size:11px;">
        <div style="border-top:1px solid #94a3b8; width:200px; text-align:center; padding-top:6px;">Ø®ØªÙ… ÙˆØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø­Ù„</div>
        <div style="border-top:1px solid #94a3b8; width:200px; text-align:center; padding-top:6px;">ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø¹Ù…ÙŠÙ„ / Ø§Ù„Ù…ØµØ§Ø¯Ù‚Ø©</div>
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
// 4. CUSTOMER PAYMENT MODAL (ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ù…Ù† Ø§Ù„Ø¹Ù…ÙŠÙ„)
// ==========================================

async function openCustomerPaymentModal(customerId, preselectedSaleId = null) {
  const cust = CUSTOMERS.find(x => x.id === customerId) || (ACTIVE_CUSTOMER_PROFILE && ACTIVE_CUSTOMER_PROFILE.customer);
  if (!cust) return;

  const headerEl = document.getElementById("paymentCustomerHeader");
  const debt = Number(cust.currentDebt) || 0;
  headerEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div>
        <strong>ðŸ‘¤ Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(cust.name)} ${cust.nameAr ? '(' + escapeHtml(cust.nameAr) + ')' : ''}
        <span style="margin:0 8px;">|</span>
        <span>Ø§Ù„Ù‡Ø§ØªÙ: ${escapeHtml(cust.phone || 'â€”')}</span>
      </div>
      <div>
        <strong>Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ù…Ø³ØªØ­Ù‚:</strong> <span style="color:#b91c1c; font-weight:800; font-size:14px;">${formatCurrency(debt)}</span>
      </div>
    </div>
  `;

  // Fetch customer sales to populate unpaid sales dropdown
  const saleSelect = document.getElementById("paymentSaleId");
  saleSelect.innerHTML = '<option value="">â€” ØªØ³Ø¯ÙŠØ¯ Ø¹Ø§Ù… Ø¹Ù„Ù‰ Ø±ØµÙŠØ¯ Ø§Ù„Ø­Ø³Ø§Ø¨ â€”</option>';
  try {
    const sRes = await Api.get(`/api/sales?customerId=${cust.id}&size=50`);
    const sList = (sRes && sRes.content) || [];
    sList.forEach(s => {
      const unpaid = (Number(s.total) || 0) - (Number(s.paidAmount) || 0);
      const isSelected = preselectedSaleId && s.id === preselectedSaleId ? "selected" : "";
      saleSelect.innerHTML += `<option value="${s.id}" ${isSelected}>ÙØ§ØªÙˆØ±Ø© ${s.saleNumber} â€” Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ: ${formatCurrency(s.total)} (Ø¨Ø§Ù‚ÙŠ: ${formatCurrency(unpaid)})</option>`;
    });
  } catch (e) {
    console.warn("Failed to fetch customer sales for payment dropdown:", e);
  }

  // Set default payment amount to remaining debt if > 0
  document.getElementById("paymentAmount").value = debt > 0 ? debt : "";
  document.getElementById("paymentMethod").value = "CASH";
  document.getElementById("paymentReference").value = "";
  document.getElementById("paymentNotes").value = "";

  document.getElementById("paymentForm").dataset.customerId = cust.id;
  showPaymentModal();
}

function showPaymentModal() { document.getElementById("paymentModalBackdrop")?.classList.remove("hidden"); }
function hidePaymentModal() { document.getElementById("paymentModalBackdrop")?.classList.add("hidden"); }

async function submitCustomerPayment(e) {
  e.preventDefault();
  if (IS_SUBMITTING_PAYMENT) return;

  const form = document.getElementById("paymentForm");
  const customerId = Number(form.dataset.customerId);
  const amount = Number(document.getElementById("paymentAmount").value);
  const method = document.getElementById("paymentMethod").value;
  const saleIdVal = document.getElementById("paymentSaleId").value;
  const reference = document.getElementById("paymentReference").value.trim() || null;
  const notes = document.getElementById("paymentNotes").value.trim() || null;
  const shouldPrint = document.getElementById("paymentPrintReceipt").checked;

  if (!customerId || isNaN(amount) || amount <= 0) {
    toast("ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ù…Ø¨Ù„Øº Ø¯ÙØ¹ ØµØ§Ù„Ø­ Ø£ÙƒØ¨Ø± Ù…Ù† Ø§Ù„ØµÙØ±", "error");
    return;
  }

  IS_SUBMITTING_PAYMENT = true;
  const submitBtn = document.getElementById("btnSubmitCustomerPayment");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯...";
  }

  try {
    const payload = {
      customerId: customerId,
      saleId: saleIdVal ? Number(saleIdVal) : null,
      amount: amount,
      paymentMethod: method,
      reference: reference,
      notes: notes
    };

    const res = await Api.post("/api/returns/customer-payments", payload);
    toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯ÙØ¹Ø© Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªØ­Ø¯ÙŠØ« Ø±ØµÙŠØ¯ Ø§Ù„Ø¹Ù…ÙŠÙ„", "success");
    hidePaymentModal();

    // Print Voucher if checked
    if (shouldPrint) {
      printCustomerPaymentVoucher(res);
    }

    // Refresh list and profile
    await loadCustomers();
    if (ACTIVE_CUSTOMER_PROFILE && ACTIVE_CUSTOMER_PROFILE.customer.id === customerId) {
      await openCustomerProfile(customerId);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯ÙØ¹Ø©: " + (err.message || err), "error");
  } finally {
    IS_SUBMITTING_PAYMENT = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø¯ÙØ¹Ø© ÙˆØ¥ØµØ¯Ø§Ø± Ø§Ù„Ø³Ù†Ø¯";
    }
  }
}

async function printCustomerPaymentVoucherById(paymentId) {
  try {
    const list = await Api.get("/api/returns/customer-payments?size=200");
    const p = (list || []).find(x => x.id === paymentId);
    if (!p) {
      toast("Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ù†Ø¯", "error");
      return;
    }
    printCustomerPaymentVoucher(p);
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø³Ù†Ø¯: " + e.message, "error");
  }
}

async function printCustomerPaymentVoucher(payment) {
  try {
    const reg = await getRegisterForPrint(null);
    const html = buildCustomerReceiptA4(payment, { register: reg, withPrice: true });
    executeDirectPrint(html);
  } catch (err) {
    toast("Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ­Ø¶ÙŠØ± Ø§Ù„Ø³Ù†Ø¯ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©: " + err.message, "error");
  }
}

// ==========================================
// 5. CREATE & EDIT CUSTOMER
// ==========================================

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "Ø¹Ù…ÙŠÙ„ Ø¬Ø¯ÙŠØ¯";
  document.getElementById("customerForm").reset();
  document.getElementById("formActive").checked = true;
  document.getElementById("formCustomerType").value = "RETAIL";
  document.getElementById("formCreditLimit").value = "0";
  showModal();
}

function openEditModal(id) {
  const c = CUSTOMERS.find(x => x.id === id) || (ACTIVE_CUSTOMER_PROFILE && ACTIVE_CUSTOMER_PROFILE.customer);
  if (!c) return;
  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„ #" + id;
  document.getElementById("formCode").value = c.code || "";
  document.getElementById("formName").value = c.name || "";
  document.getElementById("formNameAr").value = c.nameAr || "";
  document.getElementById("formPhone").value = c.phone || "";
  document.getElementById("formEmail").value = c.email || "";
  document.getElementById("formAddress").value = c.address || "";
  document.getElementById("formCity").value = c.city || "";
  document.getElementById("formNif").value = c.nif || "";
  document.getElementById("formRc").value = c.rc || "";
  document.getElementById("formNotes").value = c.notes || "";
  document.getElementById("formCreditLimit").value = c.creditLimit ?? 0;
  document.getElementById("formCustomerType").value = c.customerType || "RETAIL";
  document.getElementById("formActive").checked = !!c.active;
  showModal();
}

function showModal() { document.getElementById("modalBackdrop")?.classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop")?.classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();
  if (IS_SAVING_CUSTOMER) return;

  const payload = {
    code:         document.getElementById("formCode").value.trim() || null,
    name:         document.getElementById("formName").value.trim(),
    nameAr:       document.getElementById("formNameAr").value.trim() || null,
    phone:        document.getElementById("formPhone").value.trim() || null,
    email:        document.getElementById("formEmail").value.trim() || null,
    address:      document.getElementById("formAddress").value.trim() || null,
    city:         document.getElementById("formCity").value.trim() || null,
    nif:          document.getElementById("formNif").value.trim() || null,
    rc:           document.getElementById("formRc").value.trim() || null,
    notes:        document.getElementById("formNotes").value.trim() || null,
    creditLimit:  Number(document.getElementById("formCreditLimit").value) || 0,
    customerType: document.getElementById("formCustomerType").value,
    active:       document.getElementById("formActive").checked
  };

  IS_SAVING_CUSTOMER = true;
  const saveBtn = document.getElementById("saveCustomerBtn");
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø­ÙØ¸...";
  }

  try {
    if (EDITING_ID) {
      await Api.put("/api/customers/" + EDITING_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­", "success");
    } else {
      await Api.post("/api/customers", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø¹Ù…ÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    hideModal();
    await loadCustomers();
    if (ACTIVE_CUSTOMER_PROFILE && ACTIVE_CUSTOMER_PROFILE.customer.id === EDITING_ID) {
      await openCustomerProfile(EDITING_ID);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ø¹Ù…ÙŠÙ„: " + err.message, "error");
  } finally {
    IS_SAVING_CUSTOMER = false;
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Ø­ÙØ¸ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª";
    }
  }
}

async function handleDelete(id) {
  const c = CUSTOMERS.find(x => x.id === id);
  const name = c ? c.name : id;
  if (!confirm(`Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø±ØºØ¨ØªÙƒ ÙÙŠ Ø­Ø°Ù Ø§Ù„Ø¹Ù…ÙŠÙ„ Â«${name}Â»ØŸ\nÙ…Ù„Ø§Ø­Ø¸Ø©: Ø¥Ø°Ø§ ÙƒØ§Ù† Ù„Ù„Ø¹Ù…ÙŠÙ„ ÙÙˆØ§ØªÙŠØ± Ø£Ùˆ Ø¯ÙŠÙˆÙ† ØªØ§Ø±ÙŠØ®ÙŠØ©ØŒ ÙŠÙØ¶Ù„ ØªØ¹Ø·ÙŠÙ„ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø¨Ø¯Ù„Ø§Ù‹ Ù…Ù† Ø§Ù„Ø­Ø°Ù.`)) return;

  try {
    await Api.delete("/api/customers/" + id);
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ø¹Ù…ÙŠÙ„", "success");
    await loadCustomers();
    if (ACTIVE_CUSTOMER_PROFILE && ACTIVE_CUSTOMER_PROFILE.customer.id === id) {
      hideProfileModal();
    }
  } catch (err) {
    toast("ØªØ¹Ø°Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

async function exportCustomersExcel() {
  const token = Auth.getToken();
  try {
    toast("Ø¬Ø§Ø±ÙŠ ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel Ù„Ù„Ø¹Ù…Ù„Ø§Ø¡...", "info");
    const res = await fetch("/api/export/customers.xlsx", { headers: { Authorization: "Bearer " + token } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "customers-" + new Date().toISOString().slice(0, 10) + ".xlsx";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("ØªÙ… ØªØµØ¯ÙŠØ± Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø¨ØµÙŠØºØ© Excel (.xlsx) Ø¨Ù†Ø¬Ø§Ø­", "success");
  } catch (err) {
    toast("ÙØ´Ù„ ØªØµØ¯ÙŠØ± Excel: " + err.message, "error");
  }
}

async function exportCustomersPdf() {
  toast("Ø¬Ø§Ø±ÙŠ ØªØ¬Ù‡ÙŠØ² ØªÙ‚Ø±ÙŠØ± Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©...", "info");
  try {
    const [pageRes, reg] = await Promise.all([
      Api.get("/api/customers?size=5000"),
      getRegisterForPrint(null)
    ]);
    const customers = pageRes.content || [];
    if (!customers.length) {
      toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¨ÙŠØ§Ù†Ø§Øª Ø¹Ù…Ù„Ø§Ø¡ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©", "warning");
      return;
    }

    const totalDebt = customers.reduce((sum, c) => sum + Number(c.currentDebt || 0), 0);
    const nowStr = new Date().toLocaleString("ar-DZ", { dateStyle: "long", timeStyle: "short" });

    const rows = customers.map((c, idx) => `
      <tr>
        <td style="text-align:center; font-family:'Almarai';">${idx + 1}</td>
        <td style="font-family:'Almarai'; font-weight:700;">${escapeHtml(c.code || 'â€”')}</td>
        <td><strong>${escapeHtml(c.name)}</strong>${c.nameAr ? '<br><small style="color:#64748b;">' + escapeHtml(c.nameAr) + '</small>' : ''}</td>
        <td style="font-family:'Almarai';">${escapeHtml(c.phone || 'â€”')}</td>
        <td>${escapeHtml(c.city || c.address || 'â€”')}</td>
        <td style="font-family:'Almarai'; font-size:11px;">${escapeHtml(c.nif || c.rc || 'â€”')}</td>
        <td style="text-align:left; font-weight:700; color:${Number(c.currentDebt || 0) > 0 ? '#dc2626' : '#16a34a'};">
          ${formatCurrency(c.currentDebt || 0)}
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
              Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ§Ù„Ø²Ø¨Ø§Ø¦Ù†
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">RÃ©pertoire des Clients</div>
            <div style="font-size:11px; color:#475569; margin-top:2px;">ØªØ§Ø±ÙŠØ® Ø§Ù„ØªÙ‚Ø±ÙŠØ±: ${nowStr}</div>
          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 16px; margin-bottom:16px; display:flex; justify-content:space-between; font-size:12px;">
          <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø¹Ø¯Ø¯ Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡:</strong> ${customers.length} Ø¹Ù…ÙŠÙ„</div>
          <div><strong>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¯ÙŠÙˆÙ† ÙˆØ§Ù„Ø°Ù…Ù… Ø§Ù„Ù…Ø³ØªØ­Ù‚Ø©:</strong> <span style="font-weight:800; color:#dc2626;">${formatCurrency(totalDebt)}</span></div>
        </div>

        <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:16px;">
          <thead>
            <tr style="background:#f1f5f9; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1;">
              <th style="padding:6px; text-align:center;">#</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ø±Ù…Ø²</th>
              <th style="padding:6px; text-align:right;">Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ù‡Ø§ØªÙ</th>
              <th style="padding:6px; text-align:right;">Ø§Ù„Ù…Ø¯ÙŠÙ†Ø© / Ø§Ù„Ø¹Ù†ÙˆØ§Ù†</th>
              <th style="padding:6px; text-align:right;">NIF / RC</th>
              <th style="padding:6px; text-align:left;">Ø§Ù„Ø±ØµÙŠØ¯ / Ø§Ù„Ø°Ù…Ø©</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
          <tfoot>
            <tr style="background:#e2e8f0; font-weight:700; border-top:2px solid #0f172a;">
              <td colspan="6" style="padding:8px 6px; text-align:right;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ù„Ù„Ø°Ù…Ù… Ø§Ù„Ù…Ø³ØªØ­Ù‚Ø©:</td>
              <td style="padding:8px 6px; text-align:left; color:#dc2626;">${formatCurrency(totalDebt)}</td>
            </tr>
          </tfoot>
        </table>

        <div style="text-align:center; margin-top:30px; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px;">
          Ù†Ø¸Ø§Ù… LibrairiePro â€” ØªÙ‚Ø±ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯
        </div>
      </div>
    `;

    openPrintWindow(html, { preview: true, title: "ØªÙ‚Ø±ÙŠØ± Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡" });
  } catch (err) {
    toast("ÙØ´Ù„ ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØªÙ‚Ø±ÙŠØ±: " + err.message, "error");
  }
}


