/* Returns page: sale returns + purchase returns + customer payments */

let TAB = "sales";

function switchTab(tab) {
  TAB = tab;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
  loadTab();
}

async function loadTab() {
  if (TAB === "sales") await loadSaleReturns();
  else if (TAB === "purchases") await loadPurchaseReturns();
  else await loadCustomerPayments();
}

async function loadSaleReturns() {
  const r = await Api.get("/api/returns/sales?size=100");
  const items = r.content || [];
  const c = document.getElementById("tabContent");

  if (!items.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø±ØªØ¬Ø¹Ø§Øª Ø¨ÙŠØ¹</h3><p>Ø§Ø³ØªØ®Ø¯Ù… "Ù…Ø±ØªØ¬Ø¹ Ø¨ÙŠØ¹ Ø¬Ø¯ÙŠØ¯" Ù„Ø¥Ù†Ø´Ø§Ø¡ ÙˆØ§Ø­Ø¯.</p></div></div>`;
    return;
  }

  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>#</th><th>Ø§Ù„Ø±Ù‚Ù…</th><th>ÙØ§ØªÙˆØ±Ø©</th><th>Ø§Ù„Ø¹Ù…ÙŠÙ„</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th><th>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø§Ø³ØªØ±Ø¯Ø§Ø¯</th><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th></tr></thead>
    <tbody>
      ${items.map(sr => `
        <tr>
          <td>${sr.id}</td>
          <td><strong style="font-family:'Almarai'; font-size:12px;">${escapeHtml(sr.returnNumber)}</strong></td>
          <td>${escapeHtml(sr.saleNumber || "â€”")}</td>
          <td>${escapeHtml(sr.customerName || "â€”")}</td>
          <td>${formatCurrency(sr.total)}</td>
          <td>${escapeHtml(sr.refundMethod)}</td>
          <td>${formatDate(sr.createdAt)}</td>
        </tr>`).join("")}
    </tbody></table></div>`;
}

async function loadPurchaseReturns() {
  const r = await Api.get("/api/returns/purchases?size=100");
  const items = r.content || [];
  const c = document.getElementById("tabContent");

  if (!items.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø±ØªØ¬Ø¹Ø§Øª Ø´Ø±Ø§Ø¡</h3></div></div>`;
    return;
  }

  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>#</th><th>Ø§Ù„Ø±Ù‚Ù…</th><th>Ø§Ù„Ù…ÙˆØ±Ø¯</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th><th>Ø§Ù„Ø³Ø¨Ø¨</th><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th></tr></thead>
    <tbody>
      ${items.map(pr => `
        <tr>
          <td>${pr.id}</td>
          <td><strong style="font-family:'Almarai'; font-size:12px;">${escapeHtml(pr.returnNumber)}</strong></td>
          <td>${escapeHtml(pr.supplierName || "â€”")}</td>
          <td>${formatCurrency(pr.total)}</td>
          <td>${escapeHtml(pr.reason || "â€”")}</td>
          <td>${formatDate(pr.createdAt)}</td>
        </tr>`).join("")}
    </tbody></table></div>`;
}

async function loadCustomerPayments() {
  const r = await Api.get("/api/returns/customer-payments");
  const items = r || [];
  const c = document.getElementById("tabContent");

  if (!items.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¯ÙØ¹Ø§Øª</h3></div></div>`;
    return;
  }

  window.customerPaymentsCache = items;
  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>#</th><th>Ø§Ù„Ø¹Ù…ÙŠÙ„</th><th>Ø§Ù„ÙØ§ØªÙˆØ±Ø©</th><th>Ø§Ù„Ù…Ø¨Ù„Øº</th><th>Ø§Ù„Ø·Ø±ÙŠÙ‚Ø©</th><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th><th style="width:110px; text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th></tr></thead>
    <tbody>
      ${items.map(cp => `
        <tr>
          <td>${cp.id}</td>
          <td><strong>${escapeHtml(cp.customerName || "â€”")}</strong></td>
          <td>${escapeHtml(cp.saleNumber || "â€”")}</td>
          <td>${formatCurrency(cp.amount)}</td>
          <td>${escapeHtml(cp.paymentMethod)}</td>
          <td>${formatDate(cp.paidAt)}</td>
          <td style="text-align:center;">
            <button class="btn btn-outline" style="padding:2px 8px; font-size:11px;" onclick="printCustomerReceiptById(${cp.id})">Ø·Ø¨Ø§Ø¹Ø© ÙˆØµÙ„ ðŸ–¨ï¸</button>
          </td>
        </tr>`).join("")}
    </tbody></table></div>`;
}

window.printCustomerReceiptById = function(id) {
  const p = (window.customerPaymentsCache || []).find(x => x.id === id);
  if (p && typeof printCustomerReceipt === "function") {
    printCustomerReceipt(p);
  } else {
    toast("ØªØ¹Ø°Ø± Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¯ÙØ¹Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©", "error");
  }
};

// ===== Customer payment recording =====

let CUSTOMERS = [];

async function openPaymentModal() {
  const r = await Api.get("/api/customers?size=500&active=true");
  CUSTOMERS = r.content || [];
  document.getElementById("pmtCustomer").innerHTML = '<option value="">â€” Ø§Ø®ØªØ± Ø¹Ù…ÙŠÙ„Ù‹Ø§ â€”</option>' +
    CUSTOMERS.map(c => `<option value="${c.id}" data-debt="${c.currentDebt}">${escapeHtml(c.name)} (Ø¯ÙŠÙ†: ${formatCurrency(c.currentDebt)})</option>`).join("");
  document.getElementById("pmtAmount").value = "";
  document.getElementById("pmtMethod").value = "CASH";
  document.getElementById("pmtReference").value = "";
  document.getElementById("pmtNotes").value = "";
  document.getElementById("paymentModal").classList.remove("hidden");
}

function closePaymentModal() { document.getElementById("paymentModal").classList.add("hidden"); }

function onCustomerSelected() {
  const sel = document.getElementById("pmtCustomer");
  const opt = sel.options[sel.selectedIndex];
  if (opt && opt.dataset.debt) {
    document.getElementById("pmtAmount").value = opt.dataset.debt;
  }
}

async function submitPayment(e) {
  e.preventDefault();
  const payload = {
    customerId: Number(document.getElementById("pmtCustomer").value),
    amount: Number(document.getElementById("pmtAmount").value),
    paymentMethod: document.getElementById("pmtMethod").value,
    reference: document.getElementById("pmtReference").value.trim() || null,
    notes: document.getElementById("pmtNotes").value.trim() || null
  };
  if (!payload.customerId || !payload.amount) { toast("Ø§Ø®ØªØ± Ø¹Ù…ÙŠÙ„Ù‹Ø§ ÙˆØ£Ø¯Ø®Ù„ Ù…Ø¨Ù„ØºÙ‹Ø§", "error"); return; }

  try {
    await Api.post("/api/returns/customer-payments", payload);
    toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯ÙØ¹Ø©", "success");
    closePaymentModal();
    await loadTab();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„Ù…Ø±ØªØ¬Ø¹Ø§Øª ÙˆØ§Ù„Ø¯ÙØ¹Ø§Øª");

  document.getElementById("pageContent").innerHTML = `
    <div class="tabs" style="margin-bottom:16px;">
      <button class="tab active" data-tab="sales">Ù…Ø±ØªØ¬Ø¹Ø§Øª Ø§Ù„Ø¨ÙŠØ¹</button>
      <button class="tab" data-tab="purchases">Ù…Ø±ØªØ¬Ø¹Ø§Øª Ø§Ù„Ø´Ø±Ø§Ø¡</button>
      <button class="tab" data-tab="payments">Ø¯ÙØ¹Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡</button>
    </div>

    <div class="toolbar">
      <div class="toolbar-left"></div>
      <div class="toolbar-right">
        <button class="btn btn-outline" id="refreshBtn">ØªØ­Ø¯ÙŠØ«</button>
        <button class="btn btn-primary" id="newPaymentBtn" style="display:none;">+ ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø©</button>
      </div>
    </div>

    <div id="tabContent"></div>

    <div id="paymentModal" class="modal-backdrop hidden">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">ØªØ³Ø¬ÙŠÙ„ Ø¯ÙØ¹Ø© Ø¹Ù…ÙŠÙ„</div>
          <button class="modal-close" onclick="closePaymentModal()">Ã—</button>
        </div>
        <form onsubmit="submitPayment(event)">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Ø§Ù„Ø¹Ù…ÙŠÙ„ *</label>
              <select class="form-control" id="pmtCustomer" required onchange="onCustomerSelected()"></select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ù…Ø¨Ù„Øº *</label>
                <input class="form-control" id="pmtAmount" type="number" step="0.01" required>
              </div>
              <div class="form-group">
                <label class="form-label">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹</label>
                <select class="form-control" id="pmtMethod">
                  <option value="CASH">Ù†Ù‚Ø¯ÙŠ</option>
                  <option value="TRANSFER">ØªØ­ÙˆÙŠÙ„</option>
                  <option value="CHECK">Ø´ÙŠÙƒ</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Ø§Ù„Ù…Ø±Ø¬Ø¹</label>
              <input class="form-control" id="pmtReference" maxlength="100">
            </div>
            <div class="form-group">
              <label class="form-label">Ù…Ù„Ø§Ø­Ø¸Ø§Øª</label>
              <textarea class="form-control" id="pmtNotes" rows="2" maxlength="500"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closePaymentModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.querySelectorAll(".tab").forEach(t =>
    t.addEventListener("click", () => {
      switchTab(t.dataset.tab);
      document.getElementById("newPaymentBtn").style.display = (t.dataset.tab === "payments") ? "" : "none";
    }));

  document.getElementById("refreshBtn").addEventListener("click", loadTab);
  document.getElementById("newPaymentBtn").addEventListener("click", openPaymentModal);

  loadTab().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});




