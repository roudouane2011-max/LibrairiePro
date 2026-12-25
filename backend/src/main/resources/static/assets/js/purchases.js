/* Purchases page */

let ORDERS = [];
let SUPPLIERS = [];
let PRODUCTS = [];
let CURRENT_LINES = [];
let EDITING_ID = null;
let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;

async function loadRef() {
  const [sup, prod] = await Promise.all([
    Api.get("/api/suppliers?size=500&active=true"),
    Api.get("/api/products?size=500&active=true")
  ]);
  SUPPLIERS = sup.content || [];
  PRODUCTS = prod.content || [];
}

async function loadOrders() {
  const q = document.getElementById("searchInput").value.trim();
  const status = document.getElementById("filterStatus").value;
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  const result = await Api.get("/api/purchases?" + params);
  ORDERS = result.content || [];
  renderOrdersTable(ORDERS);
  renderPagination(result);
}

function statusBadge(s) {
  const map = { DRAFT: "badge-muted", PARTIAL: "badge-warning", RECEIVED: "badge-success", CANCELLED: "badge-danger" };
  const labels = { DRAFT: "Ù…Ø³ÙˆØ¯Ø©", PARTIAL: "Ø¬Ø²Ø¦ÙŠ", RECEIVED: "Ù…Ø³ØªÙ„Ù…", CANCELLED: "Ù…Ù„ØºÙ‰" };
  return `<span class="badge ${map[s] || "badge-muted"}">${labels[s] || s}</span>`;
}

function renderOrdersTable(list) {
  const c = document.getElementById("tableArea");
  if (!list.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£ÙˆØ§Ù…Ø± Ø´Ø±Ø§Ø¡</h3></div></div>`;
    return;
  }

  const rows = list.map(o => `
    <tr>
      <td>${o.id}</td>
      <td><strong style="font-family:'Almarai'; font-size:12px;">${escapeHtml(o.orderNumber)}</strong></td>
      <td>${escapeHtml(o.supplierName || "â€”")}</td>
      <td>${o.orderDate}</td>
      <td>${statusBadge(o.status)}</td>
      <td>${formatCurrency(o.total)}</td>
      <td>${formatCurrency(o.paidAmount)}</td>
      <td style="color:${o.balance > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight:700;">${formatCurrency(o.balance)}</td>
      <td>
        <button class="btn btn-outline" data-action="view" data-id="${o.id}">Ø¹Ø±Ø¶</button>
        ${o.status !== "RECEIVED" && o.status !== "CANCELLED" ?
          `<button class="btn btn-primary" data-action="receive" data-id="${o.id}">Ø§Ø³ØªÙ„Ø§Ù…</button>` : ""}
      </td>
    </tr>`).join("");

  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>#</th><th>Ø±Ù‚Ù… Ø§Ù„Ø£Ù…Ø±</th><th>Ø§Ù„Ù…ÙˆØ±Ø¯</th><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th><th>Ø§Ù„Ù…Ø¯ÙÙˆØ¹</th><th>Ø§Ù„Ø¨Ø§Ù‚ÙŠ</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;

  c.querySelectorAll("[data-action='view']").forEach(b =>
    b.addEventListener("click", () => openViewModal(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='receive']").forEach(b =>
    b.addEventListener("click", () => openReceiveModal(Number(b.dataset.id))));
}

function renderPagination(result) {
  const el = document.getElementById("paginationArea");
  if (!el) return;
  const total = result.totalPages || 1;
  const cur = result.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }
  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < total; i++) html += `<button class="btn ${i === cur ? 'btn-primary' : 'btn-outline'}" data-page="${i}">${i+1}</button>`;
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadOrders(); }));
}

// ===== Create PO =====

function openCreateModal() {
  EDITING_ID = null;
  CURRENT_LINES = [];
  document.getElementById("poSupplier").innerHTML = '<option value="">â€” Ø§Ø®ØªØ± Ù…ÙˆØ±Ø¯ â€”</option>' +
    SUPPLIERS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("");
  document.getElementById("poOrderDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("poExpectedDate").value = "";
  document.getElementById("poDiscount").value = "0";
  document.getElementById("poNotes").value = "";
  document.getElementById("productSelect").innerHTML = '<option value="">â€” Ø£Ø¶Ù Ù…Ù†ØªØ¬Ù‹Ø§ â€”</option>' +
    PRODUCTS.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.sku)})</option>`).join("");
  renderLines();
  document.getElementById("createModal").classList.remove("hidden");
}

function closeCreateModal() { document.getElementById("createModal").classList.add("hidden"); }

function addLine() {
  const sel = document.getElementById("productSelect");
  const pid = Number(sel.value);
  if (!pid) return;
  const p = PRODUCTS.find(x => x.id === pid);
  if (!p) return;

  const existing = CURRENT_LINES.find(l => l.productId === pid);
  if (existing) {
    existing.quantityOrdered += 1;
  } else {
    CURRENT_LINES.push({
      productId: p.id,
      productName: p.name,
      productSku: p.sku,
      quantityOrdered: 1,
      unitCost: Number(p.costPrice || 0),
      discount: 0,
      taxRate: Number(p.taxRate || 0)
    });
  }
  sel.value = "";
  renderLines();
}

function updateLine(index, field, value) {
  CURRENT_LINES[index][field] = Number(value);
  renderLines();
}

function removeLine(index) { CURRENT_LINES.splice(index, 1); renderLines(); }

function renderLines() {
  const area = document.getElementById("linesArea");
  if (!CURRENT_LINES.length) {
    area.innerHTML = '<div class="empty-state" style="padding:20px;">Ø£Ø¶Ù Ù…Ù†ØªØ¬Ø§Øª Ø¥Ù„Ù‰ Ø§Ù„Ø£Ù…Ø±</div>';
    renderTotals();
    return;
  }

  area.innerHTML = `<table style="width:100%;">
    <thead><tr><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th style="width:90px;">Ø§Ù„ÙƒÙ…ÙŠØ©</th><th style="width:100px;">Ø§Ù„Ø³Ø¹Ø±</th><th style="width:80px;">Ø§Ù„Ø®ØµÙ…</th><th style="width:80px;">Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© %</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th><th></th></tr></thead>
    <tbody>
      ${CURRENT_LINES.map((l, i) => `
        <tr>
          <td>${escapeHtml(l.productName)}</td>
          <td><input type="number" step="0.001" value="${l.quantityOrdered}" onchange="updateLine(${i}, 'quantityOrdered', this.value)" class="form-control" style="padding:4px;"></td>
          <td><input type="number" step="0.01" value="${l.unitCost}" onchange="updateLine(${i}, 'unitCost', this.value)" class="form-control" style="padding:4px;"></td>
          <td><input type="number" step="0.01" value="${l.discount}" onchange="updateLine(${i}, 'discount', this.value)" class="form-control" style="padding:4px;"></td>
          <td><input type="number" step="0.01" value="${l.taxRate}" onchange="updateLine(${i}, 'taxRate', this.value)" class="form-control" style="padding:4px;"></td>
          <td><strong>${formatCurrency(lineTotal(l))}</strong></td>
          <td><button type="button" class="btn-close" onclick="removeLine(${i})">Ã—</button></td>
        </tr>`).join("")}
    </tbody>
  </table>`;
  renderTotals();
}

function lineTotal(l) {
  const base = l.quantityOrdered * l.unitCost - l.discount;
  return base + base * (l.taxRate / 100);
}

function renderTotals() {
  const subtotal = CURRENT_LINES.reduce((s, l) => s + (l.quantityOrdered * l.unitCost - l.discount), 0);
  const tax = CURRENT_LINES.reduce((s, l) => s + (l.quantityOrdered * l.unitCost - l.discount) * (l.taxRate / 100), 0);
  const discount = Number(document.getElementById("poDiscount").value) || 0;
  const total = subtotal + tax - discount;

  document.getElementById("poTotals").innerHTML = `
    <div class="total-line"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹:</span><strong>${formatCurrency(subtotal)}</strong></div>
    <div class="total-line"><span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©:</span><strong>${formatCurrency(tax)}</strong></div>
    <div class="total-line"><span>Ø§Ù„Ø®ØµÙ…:</span><strong>-${formatCurrency(discount)}</strong></div>
    <div class="total-line grand"><span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</span><strong>${formatCurrency(total)}</strong></div>`;
}

async function submitCreate(e) {
  e.preventDefault();
  if (!CURRENT_LINES.length) { toast("Ø£Ø¶Ù Ù…Ù†ØªØ¬Ù‹Ø§ ÙˆØ§Ø­Ø¯Ù‹Ø§ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„", "error"); return; }
  const supplierId = Number(document.getElementById("poSupplier").value);
  if (!supplierId) { toast("Ø§Ø®ØªØ± Ù…ÙˆØ±Ø¯Ù‹Ø§", "error"); return; }

  const payload = {
    supplierId,
    orderDate: document.getElementById("poOrderDate").value || null,
    expectedDate: document.getElementById("poExpectedDate").value || null,
    discountAmount: Number(document.getElementById("poDiscount").value) || 0,
    notes: document.getElementById("poNotes").value.trim() || null,
    lines: CURRENT_LINES.map(l => ({
      productId: l.productId,
      productName: l.productName,
      productSku: l.productSku,
      quantityOrdered: l.quantityOrdered,
      unitCost: l.unitCost,
      discount: l.discount,
      taxRate: l.taxRate
    }))
  };

  try {
    await Api.post("/api/purchases", payload);
    toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø£Ù…Ø± Ø§Ù„Ø´Ø±Ø§Ø¡", "success");
    closeCreateModal();
    await loadOrders();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

// ===== View / Receive =====

async function openViewModal(id) {
  const o = await Api.get("/api/purchases/" + id);
  const rows = o.lines.map(l => `
    <tr>
      <td>${escapeHtml(l.productName)}</td>
      <td>${formatNumber(l.quantityOrdered, 2)}</td>
      <td>${formatNumber(l.quantityReceived, 2)}</td>
      <td>${formatNumber(l.unitCost)}</td>
      <td>${formatNumber(l.lineTotal)}</td>
    </tr>`).join("");

  document.getElementById("viewBody").innerHTML = `
    <div class="alert alert-info">
      <strong>${escapeHtml(o.orderNumber)}</strong> â€” ${escapeHtml(o.supplierName || "")} â€” ${statusBadge(o.status)}
    </div>
    <table style="width:100%;">
      <thead><tr><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th>Ù…Ø·Ù„ÙˆØ¨</th><th>Ù…Ø³ØªÙ„Ù…</th><th>Ø§Ù„Ø³Ø¹Ø±</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="cart-totals mt-2">
      <div class="total-line"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹:</span><strong>${formatCurrency(o.subtotal)}</strong></div>
      <div class="total-line"><span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©:</span><strong>${formatCurrency(o.taxAmount)}</strong></div>
      <div class="total-line"><span>Ø§Ù„Ø®ØµÙ…:</span><strong>-${formatCurrency(o.discountAmount)}</strong></div>
      <div class="total-line grand"><span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</span><strong>${formatCurrency(o.total)}</strong></div>
      <div class="total-line"><span>Ø§Ù„Ù…Ø¯ÙÙˆØ¹:</span><strong>${formatCurrency(o.paidAmount)}</strong></div>
      <div class="total-line" style="color:var(--danger);"><span>Ø§Ù„Ø¨Ø§Ù‚ÙŠ:</span><strong>${formatCurrency(o.balance)}</strong></div>
    </div>`;
  document.getElementById("viewModal").classList.remove("hidden");
}

function closeViewModal() { document.getElementById("viewModal").classList.add("hidden"); }

async function openReceiveModal(id) {
  const o = await Api.get("/api/purchases/" + id);
  const rows = o.lines.map(l => {
    const remaining = Number(l.quantityOrdered) - Number(l.quantityReceived);
    return `
      <tr>
        <td>${escapeHtml(l.productName)}</td>
        <td>${formatNumber(l.quantityOrdered, 2)}</td>
        <td>${formatNumber(l.quantityReceived, 2)}</td>
        <td><input type="number" step="0.001" value="${remaining}" max="${remaining}" min="0" data-line-id="${l.id}" class="form-control receive-qty" style="padding:4px; width:100px;"></td>
      </tr>`;
  }).join("");

  document.getElementById("receiveBody").innerHTML = `
    <div class="alert alert-info">
      Ø£Ù…Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ <strong>${escapeHtml(o.orderNumber)}</strong> Ù…Ù† <strong>${escapeHtml(o.supplierName)}</strong>
    </div>
    <table style="width:100%;">
      <thead><tr><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th>Ù…Ø·Ù„ÙˆØ¨</th><th>Ù…Ø³ØªÙ„Ù…</th><th>Ø§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ø¢Ù†</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="form-row mt-2">
      <div class="form-group">
        <label class="form-label">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹ Ù„Ù„Ù…ÙˆØ±Ø¯</label>
        <input class="form-control" id="receivePaidAmount" type="number" step="0.01" value="${o.balance > 0 ? o.balance : 0}">
      </div>
      <div class="form-group">
        <label class="form-label">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹</label>
        <select class="form-control" id="receivePaymentMethod">
          <option value="CASH">Ù†Ù‚Ø¯ÙŠ</option>
          <option value="TRANSFER">ØªØ­ÙˆÙŠÙ„</option>
          <option value="CHECK">Ø´ÙŠÙƒ</option>
        </select>
      </div>
    </div>
  `;
  document.getElementById("receiveModal").dataset.orderId = id;
  document.getElementById("receiveModal").classList.remove("hidden");
}

function closeReceiveModal() { document.getElementById("receiveModal").classList.add("hidden"); }

async function submitReceive(e) {
  e.preventDefault();
  const modal = document.getElementById("receiveModal");
  const id = Number(modal.dataset.orderId);

  const inputs = modal.querySelectorAll(".receive-qty");
  const lines = [];
  inputs.forEach(inp => {
    const qty = Number(inp.value) || 0;
    if (qty > 0) lines.push({ lineId: Number(inp.dataset.lineId), quantityReceived: qty });
  });

  if (!lines.length) { toast("Ø£Ø¯Ø®Ù„ ÙƒÙ…ÙŠØ© Ù„Ù„Ø§Ø³ØªÙ„Ø§Ù…", "error"); return; }

  const payload = {
    lines,
    paidAmount: Number(document.getElementById("receivePaidAmount").value) || 0,
    paymentMethod: document.getElementById("receivePaymentMethod").value,
    notes: null
  };

  try {
    await Api.post(`/api/purchases/${id}/receive`, payload);
    toast("ØªÙ… Ø§Ù„Ø§Ø³ØªÙ„Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­", "success");
    closeReceiveModal();
    await loadOrders();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

// ===== Init =====

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª");

  document.getElementById("pageContent").innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <input class="form-control" id="searchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø±Ù‚Ù… Ø§Ù„Ø£Ù…Ø±..." style="min-width:220px;">
        <select class="form-control" id="filterStatus" style="min-width:140px;">
          <option value="">ÙƒÙ„ Ø§Ù„Ø­Ø§Ù„Ø§Øª</option>
          <option value="DRAFT">Ù…Ø³ÙˆØ¯Ø©</option>
          <option value="PARTIAL">Ø¬Ø²Ø¦ÙŠ</option>
          <option value="RECEIVED">Ù…Ø³ØªÙ„Ù…</option>
          <option value="CANCELLED">Ù…Ù„ØºÙ‰</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-outline" id="refreshBtn">ØªØ­Ø¯ÙŠØ«</button>
        <button class="btn btn-primary" id="newBtn">+ Ø£Ù…Ø± Ø´Ø±Ø§Ø¡</button>
      </div>
    </div>
    <div id="tableArea"></div>
    <div id="paginationArea"></div>
  `;

  document.getElementById("newBtn").addEventListener("click", openCreateModal);
  document.getElementById("refreshBtn").addEventListener("click", () => { CURRENT_PAGE = 0; loadOrders(); });
  document.getElementById("filterStatus").addEventListener("change", () => { CURRENT_PAGE = 0; loadOrders(); });
  document.getElementById("searchInput").addEventListener("input", debounce(() => { CURRENT_PAGE = 0; loadOrders(); }, 300));

  try {
    await loadRef();
    await loadOrders();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
});




