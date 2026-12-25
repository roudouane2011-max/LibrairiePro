/* Sales history page: POS Cash Sales vs Registered Customer Sales */

let SALES = [];
let REGISTERS = [];
let CURRENT_TAB = "pos"; // "pos" or "customer"
let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;

async function loadRegisters() {
  try {
    REGISTERS = await Api.get("/api/commercial-registers") || [];
    const sel = document.getElementById("filterRegister");
    if (sel) {
      sel.innerHTML = '<option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©</option>' +
        REGISTERS.map(r => `<option value="${r.id}">${escapeHtml(r.tradeName)} (${escapeHtml(r.invoicePrefix || r.code)})</option>`).join("");
    }
  } catch (e) {
    console.error("Failed to load commercial registers", e);
  }
}

async function loadSummary() {
  try {
    const params = new URLSearchParams();
    params.set("channel", CURRENT_TAB === "pos" ? "POS" : "CUSTOMER");

    const reg = document.getElementById("filterRegister")?.value;
    if (reg) params.set("commercialRegisterId", reg);

    const docType = document.getElementById("filterDocType")?.value;
    if (docType) params.set("docType", docType);

    const payMethod = document.getElementById("filterPaymentMethod")?.value;
    if (payMethod) params.set("paymentMethod", payMethod);

    const fromDate = document.getElementById("filterFromDate")?.value;
    if (fromDate) params.set("from", new Date(fromDate + "T00:00:00").toISOString());

    const toDate = document.getElementById("filterToDate")?.value;
    if (toDate) params.set("to", new Date(toDate + "T23:59:59").toISOString());

    const summary = await Api.get("/api/sales/summary?" + params);
    if (!summary) return;

    document.getElementById("statCount").textContent = formatNumber(summary.totalCount || 0);
    document.getElementById("statSales").textContent = formatCurrency(summary.totalSales || 0);
    document.getElementById("statDiscounts").textContent = formatCurrency(summary.totalDiscounts || 0);
    document.getElementById("statPaid").textContent = formatCurrency(summary.totalPaid || 0);

    const unpaidCard = document.getElementById("statUnpaidCard");
    if (unpaidCard) {
      if (CURRENT_TAB === "customer") {
        unpaidCard.style.display = "block";
        document.getElementById("statUnpaid").textContent = formatCurrency(summary.totalUnpaid || 0);
      } else {
        unpaidCard.style.display = "none";
      }
    }

    document.getElementById("statCanceled").textContent = formatNumber(summary.canceledCount || 0);
  } catch (err) {
    console.error("Failed to load sales summary", err);
  }
}

async function loadSales() {
  const q = document.getElementById("searchInput")?.value.trim() || "";
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("channel", CURRENT_TAB === "pos" ? "POS" : "CUSTOMER");

  const reg = document.getElementById("filterRegister")?.value;
  if (reg) params.set("commercialRegisterId", reg);

  const docType = document.getElementById("filterDocType")?.value;
  if (docType) params.set("docType", docType);

  const payMethod = document.getElementById("filterPaymentMethod")?.value;
  if (payMethod) params.set("paymentMethod", payMethod);

  const fromDate = document.getElementById("filterFromDate")?.value;
  if (fromDate) params.set("from", new Date(fromDate + "T00:00:00").toISOString());

  const toDate = document.getElementById("filterToDate")?.value;
  if (toDate) params.set("to", new Date(toDate + "T23:59:59").toISOString());

  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  try {
    const r = await Api.get("/api/sales?" + params);
    SALES = r.content || [];
    renderTable(SALES);
    renderPagination(r);
    await loadSummary();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª: " + err.message, "error");
  }
}

function renderTable(list) {
  const c = document.getElementById("tableArea");
  if (!list.length) {
    c.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state" style="padding:48px 20px;">
          <div style="font-size:38px; margin-bottom:12px;">ðŸ§¾</div>
          <h3 style="margin-bottom:6px;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù…Ù„ÙŠØ§Øª Ù…Ø¨ÙŠØ¹Ø§Øª</h3>
          <p style="color:var(--text-muted); font-size:13px;">Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø³Ø¬Ù„Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù…Ø¹Ø§ÙŠÙŠØ± Ø§Ù„Ø¨Ø­Ø« ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„ØªØ¨ÙˆÙŠØ¨</p>
        </div>
      </div>`;
    return;
  }

  let tableHeader = "";
  let tableRows = "";

  if (CURRENT_TAB === "pos") {
    // POS Cash Sales Table
    tableHeader = `
      <thead>
        <tr>
          <th style="width:50px;">#</th>
          <th>Ø±Ù‚Ù… Ø§Ù„Ø¥ÙŠØµØ§Ù„</th>
          <th>Ø§Ù„ØªØ§Ø±ÙŠØ® ÙˆØ§Ù„ÙˆÙ‚Øª</th>
          <th>Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</th>
          <th>Ø¹Ø¯Ø¯ Ø§Ù„Ø£ØµÙ†Ø§Ù</th>
          <th>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹</th>
          <th>Ø§Ù„Ø®ØµÙ…</th>
          <th>Ø§Ù„ØµØ§ÙÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ</th>
          <th>Ø§Ù„Ù…Ø¯ÙÙˆØ¹</th>
          <th>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹</th>
          <th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
          <th style="text-align:center; min-width:200px;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
        </tr>
      </thead>`;

    tableRows = list.map(s => {
      let regName = "-";
      if (s.registerSnapshot) {
        try { regName = JSON.parse(s.registerSnapshot).tradeName || "-"; } catch (e) {}
      }
      const itemCount = (s.items || []).length;
      const isCanceled = Boolean(s.isCanceled);

      return `
        <tr style="${isCanceled ? 'opacity:0.65; background:#fef2f2;' : ''}">
          <td>${s.id}</td>
          <td>
            <strong style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.saleNumber)}</strong>
            ${isCanceled ? '<br><span class="badge badge-danger" style="font-size:10px;">ðŸš« Ù…Ù„ØºØ§Ø©</span>' : ''}
          </td>
          <td style="font-size:12px;">${formatDate(s.createdAt)}</td>
          <td><span class="badge badge-muted" style="font-size:11px;">${escapeHtml(regName)}</span></td>
          <td style="text-align:center;">${itemCount}</td>
          <td>${formatCurrency(s.subtotal)}</td>
          <td style="color:${s.discountAmount > 0 ? '#dc2626' : 'inherit'};">${formatCurrency(s.discountAmount)}</td>
          <td><strong>${formatCurrency(s.total)}</strong></td>
          <td style="color:#16a34a; font-weight:700;">${formatCurrency(s.paidAmount)}</td>
          <td><span class="badge badge-outline" style="font-size:11px;">${escapeHtml(s.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ')}</span></td>
          <td>
            ${isCanceled 
              ? '<span class="badge badge-danger">Ù…Ù„ØºØ§Ø©</span>'
              : '<span class="badge badge-success">Ù…ÙƒØªÙ…Ù„Ø©</span>'}
          </td>
          <td style="text-align:center;">
            <div style="display:inline-flex; gap:4px; flex-wrap:wrap; justify-content:center;">
              <button class="btn btn-outline btn-sm" data-action="view" data-id="${s.id}" title="Ø¹Ø±Ø¶ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø¨ÙŠØ¹">ðŸ‘ï¸ Ø¹Ø±Ø¶</button>
              <button class="btn btn-outline btn-sm" data-action="print" data-id="${s.id}" title="Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø¥ÙŠØµØ§Ù„">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø©</button>
              <button class="btn btn-outline btn-sm" data-action="whatsapp" data-id="${s.id}" title="Ø¥Ø±Ø³Ø§Ù„ Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨">ðŸ’¬</button>
              <button class="btn btn-outline btn-sm" data-action="return" data-id="${s.id}" title="ØªØ³Ø¬ÙŠÙ„ Ù…Ø±ØªØ¬Ø¹">â†©ï¸ Ù…Ø±ØªØ¬Ø¹</button>
              ${!isCanceled ? `<button class="btn btn-outline btn-sm" style="color:#dc2626;" data-action="cancel" data-id="${s.id}" title="Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙØ§ØªÙˆØ±Ø©">ðŸš« Ø¥Ù„ØºØ§Ø¡</button>` : ''}
            </div>
          </td>
        </tr>`;
    }).join("");
  } else {
    // Registered Customer Sales Table
    tableHeader = `
      <thead>
        <tr>
          <th style="width:50px;">#</th>
          <th>Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø©</th>
          <th>Ø§Ù„ØªØ§Ø±ÙŠØ® ÙˆØ§Ù„ÙˆÙ‚Øª</th>
          <th>Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„</th>
          <th>Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</th>
          <th>Ù†ÙˆØ¹ Ø§Ù„ÙˆØ«ÙŠÙ‚Ø©</th>
          <th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th>
          <th>Ø§Ù„Ù…Ø¯ÙÙˆØ¹</th>
          <th>Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ (Ø§Ù„Ø¯ÙŠÙ†)</th>
          <th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
          <th style="text-align:center; min-width:240px;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
        </tr>
      </thead>`;

    tableRows = list.map(s => {
      let regName = "-";
      if (s.registerSnapshot) {
        try { regName = JSON.parse(s.registerSnapshot).tradeName || "-"; } catch (e) {}
      }
      const isCanceled = Boolean(s.isCanceled);
      const isProforma = s.docType === "PF";
      const isConverted = s.status === "CONVERTED";
      const remaining = Math.max(0, (s.total || 0) - (s.paidAmount || 0));

      let docBadge = '<span class="badge badge-primary" style="font-size:11px;">ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ FV</span>';
      if (isProforma) {
        docBadge = isConverted
          ? '<span class="badge badge-muted" style="font-size:11px;">Ø´ÙƒÙ„ÙŠØ© (Ù…ÙØ­ÙˆÙ‘Ù„Ø©)</span>'
          : '<span class="badge badge-warning" style="font-size:11px;">Ø´ÙƒÙ„ÙŠØ© Proforma</span>';
      } else if (s.docType === "BL") {
        docBadge = '<span class="badge badge-info" style="font-size:11px;">ÙˆØµÙ„ ØªØ³Ù„ÙŠÙ… BL</span>';
      }

      return `
        <tr style="${isCanceled ? 'opacity:0.65; background:#fef2f2;' : (isProforma ? 'background:#fffbeb;' : '')}">
          <td>${s.id}</td>
          <td>
            <strong style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.saleNumber)}</strong>
            ${isCanceled ? '<br><span class="badge badge-danger" style="font-size:10px;">ðŸš« Ù…Ù„ØºØ§Ø©</span>' : ''}
          </td>
          <td style="font-size:12px;">${formatDate(s.createdAt)}</td>
          <td>
            <strong>${escapeHtml(s.customerName || "Ø¹Ù…ÙŠÙ„ Ù…Ø³Ø¬Ù„")}</strong>
          </td>
          <td><span class="badge badge-muted" style="font-size:11px;">${escapeHtml(regName)}</span></td>
          <td>${docBadge}</td>
          <td><strong>${formatCurrency(s.total)}</strong></td>
          <td style="color:#16a34a; font-weight:700;">${formatCurrency(s.paidAmount)}</td>
          <td>
            ${!isProforma && remaining > 0 
              ? `<span style="color:#dc2626; font-weight:700;">${formatCurrency(remaining)}</span>`
              : `<span style="color:var(--text-muted);">-</span>`}
          </td>
          <td>
            ${isCanceled 
              ? '<span class="badge badge-danger">Ù…Ù„ØºØ§Ø©</span>' 
              : (isProforma 
                  ? (isConverted ? '<span class="badge badge-muted">ØªÙ… Ø§Ù„ØªØ­ÙˆÙŠÙ„</span>' : '<span class="badge badge-warning">Ø´ÙƒÙ„ÙŠØ© Ù†Ø´Ø·Ø©</span>')
                  : '<span class="badge badge-success">Ù†Ù‡Ø§Ø¦ÙŠØ©</span>')}
          </td>
          <td style="text-align:center;">
            <div style="display:inline-flex; gap:4px; flex-wrap:wrap; justify-content:center;">
              <button class="btn btn-outline btn-sm" data-action="view" data-id="${s.id}" title="Ø¹Ø±Ø¶ ØªÙØ§ØµÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø©">ðŸ‘ï¸ Ø¹Ø±Ø¶</button>
              <button class="btn btn-outline btn-sm" data-action="print" data-id="${s.id}" title="Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙØ§ØªÙˆØ±Ø©">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø©</button>
              ${isProforma && !isCanceled && !isConverted ? `
                <button class="btn btn-primary btn-sm" data-action="convert" data-id="${s.id}" title="ØªØ­ÙˆÙŠÙ„ Ù‡Ø°Ù‡ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø´ÙƒÙ„ÙŠØ© Ø¥Ù„Ù‰ ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ Ù†Ù‡Ø§Ø¦ÙŠØ©">âš¡ ØªØ­ÙˆÙŠÙ„ Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©</button>
              ` : ''}
              <button class="btn btn-outline btn-sm" data-action="whatsapp" data-id="${s.id}" title="Ø¥Ø±Ø³Ø§Ù„ Ø¹Ù„Ù‰ ÙˆØ§ØªØ³Ø§Ø¨">ðŸ’¬</button>
              <button class="btn btn-outline btn-sm" data-action="return" data-id="${s.id}" title="Ù…Ø±ØªØ¬Ø¹">â†©ï¸</button>
              ${!isCanceled ? `<button class="btn btn-outline btn-sm" style="color:#dc2626;" data-action="cancel" data-id="${s.id}" title="Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙØ§ØªÙˆØ±Ø©">ðŸš«</button>` : ''}
            </div>
          </td>
        </tr>`;
    }).join("");
  }

  c.innerHTML = `<div class="table-wrapper"><table class="table" style="width:100%;">${tableHeader}<tbody>${tableRows}</tbody></table></div>`;

  c.querySelectorAll("[data-action='view']").forEach(b =>
    b.addEventListener("click", () => viewSale(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='print']").forEach(b =>
    b.addEventListener("click", () => printSale(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='convert']").forEach(b =>
    b.addEventListener("click", () => convertProforma(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='whatsapp']").forEach(b =>
    b.addEventListener("click", () => shareViaWhatsApp(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='return']").forEach(b =>
    b.addEventListener("click", () => openReturnModal(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='cancel']").forEach(b =>
    b.addEventListener("click", () => cancelSale(Number(b.dataset.id))));
}

async function convertProforma(id) {
  if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† ØªØ­ÙˆÙŠÙ„ Ù‡Ø°Ù‡ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø´ÙƒÙ„ÙŠØ© (Proforma) Ø¥Ù„Ù‰ ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ Ù†Ù‡Ø§Ø¦ÙŠØ©ØŸ\nØ³ÙŠØªÙ… Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø§Ù„Ù…Ø®Ø²ÙˆÙ†ØŒ ÙˆØ®ØµÙ… Ø§Ù„ÙƒÙ…ÙŠØ§ØªØŒ ÙˆØªÙˆÙ„ÙŠØ¯ Ø±Ù‚Ù… ÙØ§ØªÙˆØ±Ø© Ù†Ù‡Ø§Ø¦ÙŠ Ø±Ø³Ù…ÙŠ ÙˆØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù‚ÙŠÙˆØ¯ Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ÙŠØ©.")) {
    return;
  }
  try {
    toast("Ø¬Ø§Ø±ÙŠ ØªØ­ÙˆÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø© ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø®Ø²ÙˆÙ†...", "info");
    const res = await Api.post(`/api/sales/${id}/convert-proforma`, {});
    toast("ØªÙ… ØªØ­ÙˆÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø¨Ù†Ø¬Ø§Ø­ Ø¨Ø±Ù‚Ù…: " + res.saleNumber, "success");
    await loadSales();
    if (confirm("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ© Ø¨Ù†Ø¬Ø§Ø­ (" + res.saleNumber + "). Ù‡Ù„ ØªØ±ÙŠØ¯ Ù…Ø¹Ø§ÙŠÙ†ØªÙ‡Ø§ ÙˆØ·Ø¨Ø§Ø¹ØªÙ‡Ø§ Ø§Ù„Ø¢Ù†ØŸ")) {
      printSale(res.id);
    }
  } catch (err) {
    toast("ÙØ´Ù„ Ø§Ù„ØªØ­ÙˆÙŠÙ„: " + err.message, "error");
  }
}

async function cancelSale(id) {
  const reason = prompt("ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø³Ø¨Ø¨ Ø¥Ù„ØºØ§Ø¡ Ù‡Ø°Ù‡ Ø§Ù„ÙØ§ØªÙˆØ±Ø©:");
  if (reason === null) return;
  if (!reason.trim()) {
    toast("Ø³Ø¨Ø¨ Ø§Ù„Ø¥Ù„ØºØ§Ø¡ Ù…Ø·Ù„ÙˆØ¨", "warning");
    return;
  }
  try {
    await Api.post(`/api/sales/${id}/cancel`, { reason: reason.trim() });
    toast("ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙØ§ØªÙˆØ±Ø© ÙˆØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ø³Ø¨Ø¨ ÙÙŠ Ø§Ù„Ø³Ø¬Ù„ Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadSales();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ÙØ§ØªÙˆØ±Ø©: " + err.message, "error");
  }
}

function renderPagination(result) {
  const el = document.getElementById("paginationArea");
  const total = result.totalPages || 1;
  const cur = result.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }
  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < total; i++) html += `<button class="btn ${i === cur ? 'btn-primary' : 'btn-outline'}" data-page="${i}">${i+1}</button>`;
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadSales(); }));
}

// ===== View Modal =====

async function viewSale(id) {
  try {
    const s = await Api.get("/api/sales/" + id);
    let regInfo = "";
    if (s.registerSnapshot) {
      try {
        const reg = JSON.parse(s.registerSnapshot);
        regInfo = ` | Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ: <strong>${escapeHtml(reg.tradeName || '')}</strong>`;
      } catch (e) {}
    }

    const rows = (s.items || []).map(i => `
      <tr>
        <td>${escapeHtml(i.productName)}</td>
        <td style="text-align:center;">${formatNumber(i.quantity, 2)}</td>
        <td style="text-align:center;">${formatCurrency(i.unitPrice)}</td>
        <td style="text-align:center;">${i.discount > 0 ? formatCurrency(i.discount) : '-'}</td>
        <td style="text-align:center;">${i.taxRate > 0 ? i.taxRate + '%' : '0%'}</td>
        <td style="text-align:left; font-weight:700;">${formatCurrency(i.lineTotal)}</td>
      </tr>`).join("");

    document.getElementById("viewBody").innerHTML = `
      <div class="alert alert-info" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
        <div>
          <strong style="font-size:15px; font-family:'Almarai';">${escapeHtml(s.saleNumber)}</strong>
          <span style="margin:0 6px;">â€¢</span>
          <span>${escapeHtml(s.customerName || (s.customerId ? "Ø¹Ù…ÙŠÙ„ Ù…Ø³Ø¬Ù„" : "Ø²Ø¨ÙˆÙ† Ù†Ù‚Ø¯ÙŠ POS"))}</span>
          ${regInfo}
        </div>
        <div style="font-size:12px; color:var(--text-muted);">
          Ø§Ù„ØªØ§Ø±ÙŠØ®: ${formatDate(s.createdAt)}
        </div>
      </div>

      <div style="max-height:300px; overflow-y:auto; margin-bottom:16px; border:1px solid var(--border); border-radius:8px;">
        <table class="table" style="width:100%; margin:0;">
          <thead>
            <tr>
              <th>Ø§Ù„Ù…Ù†ØªØ¬ / Ø§Ù„ØµÙ†Ù</th>
              <th style="text-align:center; width:80px;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
              <th style="text-align:center; width:110px;">Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©</th>
              <th style="text-align:center; width:90px;">Ø§Ù„Ø®ØµÙ…</th>
              <th style="text-align:center; width:70px;">TVA</th>
              <th style="text-align:left; width:120px;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div class="cart-totals" style="background:var(--bg); border:1px solid var(--border); padding:14px; border-radius:8px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ÙØ±Ø¹ÙŠ:</span><strong>${formatCurrency(s.subtotal)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>Ø§Ù„Ø®ØµÙ… Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</span><strong style="color:#dc2626;">-${formatCurrency(s.discountAmount)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:6px;"><span>Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¶Ø±Ø§Ø¦Ø¨ (TVA):</span><strong>${formatCurrency(s.taxAmount)}</strong></div>
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:18px; color:var(--primary); border-top:1px solid var(--border); padding-top:8px;">
          <span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ:</span><strong>${formatCurrency(s.total)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:4px; color:#16a34a;">
          <span>Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹:</span><strong>${formatCurrency(s.paidAmount)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; color:${s.total > s.paidAmount ? '#dc2626' : 'var(--text-muted)'};">
          <span>${s.total > s.paidAmount ? 'Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ ÙƒØ¯ÙŠÙ† Ø¹Ù„Ù‰ Ø§Ù„Ø¹Ù…ÙŠÙ„:' : 'Ø§Ù„Ø¨Ø§Ù‚ÙŠ Ø§Ù„Ù…Ø³ØªØ±Ø¯ Ù„Ù„Ø¹Ù…ÙŠÙ„:'}</span>
          <strong>${formatCurrency(s.total > s.paidAmount ? (s.total - s.paidAmount) : (s.changeAmount || 0))}</strong>
        </div>
      </div>
      
      ${s.notes ? `<div style="margin-top:12px; font-size:12px; color:var(--text-muted); padding:8px; background:#f8fafc; border-radius:6px;">Ù…Ù„Ø§Ø­Ø¸Ø§Øª: ${escapeHtml(s.notes)}</div>` : ''}
    `;

    document.getElementById("viewModal").classList.remove("hidden");
  } catch (err) {
    toast("ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ ØªÙØ§ØµÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø©: " + err.message, "error");
  }
}

function closeViewModal() { document.getElementById("viewModal").classList.add("hidden"); }

// ===== Return Modal =====

let RETURN_SALE = null;

async function openReturnModal(saleId) {
  try {
    RETURN_SALE = await Api.get("/api/sales/" + saleId);
    const rows = RETURN_SALE.items.map(i => `
      <tr>
        <td>${escapeHtml(i.productName)}</td>
        <td style="text-align:center;">${formatNumber(i.quantity, 2)}</td>
        <td style="text-align:center;"><input type="number" step="0.001" value="0" max="${i.quantity}" min="0" data-product-id="${i.productId}" data-name="${escapeHtml(i.productName)}" data-price="${i.unitPrice}" data-tax="${i.taxRate}" class="form-control return-qty" style="padding:4px; width:90px; text-align:center; display:inline-block;"></td>
      </tr>`).join("");

    document.getElementById("returnBody").innerHTML = `
      <div class="alert alert-info" style="margin-bottom:12px;">Ø£Ø¯Ø®Ù„ Ø§Ù„ÙƒÙ…ÙŠØ§Øª Ø§Ù„Ù…Ø±ØªØ¬Ø¹Ø© Ù„ÙƒÙ„ Ù…Ù†ØªØ¬ (0 = Ù„Ø§ ØªØ±Ø¬Ø¹)</div>
      <table class="table" style="width:100%;">
        <thead><tr><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th style="width:120px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ÙØ¨Ø§Ø¹Ø©</th><th style="width:120px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø±ØªØ¬Ø¹Ø©</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="form-row mt-2">
        <div class="form-group">
          <label class="form-label">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø§Ø³ØªØ±Ø¯Ø§Ø¯ Ø§Ù„Ù…Ø§Ù„ÙŠ</label>
          <select class="form-control" id="refundMethod">
            <option value="CASH">Ù†Ù‚Ø¯ÙŠ Ù…Ù† Ø§Ù„Ø®Ø²ÙŠÙ†Ø©</option>
            <option value="CREDIT_NOTE">Ø¥Ø´Ø¹Ø§Ø± Ø¯Ø§Ø¦Ù† (Ø¥Ù†Ù‚Ø§Øµ Ø¯ÙŠÙ† Ø§Ù„Ø¹Ù…ÙŠÙ„)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Ø³Ø¨Ø¨ Ø§Ù„Ù…Ø±ØªØ¬Ø¹</label>
          <input class="form-control" id="returnReason" placeholder="Ù…Ø«Ø§Ù„: ØªÙ„ÙØŒ Ù…Ù‚Ø§Ø³ ØºÙŠØ± Ù…Ù†Ø§Ø³Ø¨...">
        </div>
      </div>`;
    document.getElementById("returnModal").classList.remove("hidden");
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

function closeReturnModal() { document.getElementById("returnModal").classList.add("hidden"); }

async function submitReturn(e) {
  e.preventDefault();
  const inputs = document.querySelectorAll(".return-qty");
  const items = [];
  inputs.forEach(inp => {
    const qty = parseFloat(inp.value) || 0;
    if (qty > 0) {
      items.push({
        productId: inp.dataset.productId ? Number(inp.dataset.productId) : null,
        productName: inp.dataset.name,
        quantity: qty,
        unitPrice: parseFloat(inp.dataset.price) || 0,
        taxRate: parseFloat(inp.dataset.tax) || 0
      });
    }
  });

  if (!items.length) {
    toast("Ø§Ù„Ø±Ø¬Ø§Ø¡ Ø¥Ø¯Ø®Ø§Ù„ ÙƒÙ…ÙŠØ© Ù„Ù…Ù†ØªØ¬ ÙˆØ§Ø­Ø¯ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„", "warning");
    return;
  }

  const payload = {
    saleId: RETURN_SALE.id,
    customerId: RETURN_SALE.customerId,
    refundMethod: document.getElementById("refundMethod").value,
    reason: document.getElementById("returnReason").value,
    items
  };

  try {
    await Api.post("/api/returns/sales", payload);
    toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø±ØªØ¬Ø¹ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø¨Ù†Ø¬Ø§Ø­", "success");
    closeReturnModal();
    await loadSales();
  } catch (err) { toast("Ø®Ø·Ø£ ÙÙŠ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø±ØªØ¬Ø¹: " + err.message, "error"); }
}

function switchSalesTab(tab) {
  CURRENT_TAB = tab;
  CURRENT_PAGE = 0;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
  
  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.placeholder = (tab === "pos") 
      ? "Ø¨Ø­Ø« Ø¨Ø±Ù‚Ù… Ø§Ù„Ø¥ÙŠØµØ§Ù„ Ø§Ù„Ù†Ù‚Ø¯ÙŠ..." 
      : "Ø¨Ø­Ø« Ø¨Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø£Ùˆ Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„...";
  }

  // Update docType filter options for tab
  const docTypeSel = document.getElementById("filterDocType");
  if (docTypeSel) {
    if (tab === "pos") {
      docTypeSel.innerHTML = `
        <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ù†ÙˆØ§Ø¹</option>
        <option value="FV">Ø¥ÙŠØµØ§Ù„ Ø¨ÙŠØ¹ Ù†Ù‚Ø¯ÙŠ (FV)</option>
      `;
    } else {
      docTypeSel.innerHTML = `
        <option value="">Ø¬Ù…ÙŠØ¹ ÙˆØ«Ø§Ø¦Ù‚ Ø§Ù„Ø¨ÙŠØ¹</option>
        <option value="FV">ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ Ù†Ù‡Ø§Ø¦ÙŠØ© (FV)</option>
        <option value="PF">ÙØ§ØªÙˆØ±Ø© Ø´ÙƒÙ„ÙŠØ© (Proforma - PF)</option>
        <option value="BL">ÙˆØµÙ„ ØªØ³Ù„ÙŠÙ… (Bon de Livraison - BL)</option>
      `;
    }
  }

  loadSales();
}

// ===== Init =====

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø³Ø¬Ù„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª");

  document.getElementById("pageContent").innerHTML = `
    <!-- Tabs Header -->
    <div class="tabs" style="margin-bottom:16px;">
      <button class="tab active" data-tab="pos" onclick="switchSalesTab('pos')">ðŸ›’ Ø³Ø¬Ù„ Ù…Ø¨ÙŠØ¹Ø§Øª Ù†Ù‚Ø§Ø· Ø§Ù„Ø¨ÙŠØ¹ (POS Ø§Ù„Ù†Ù‚Ø¯ÙŠØ©)</button>
      <button class="tab" data-tab="customer" onclick="switchSalesTab('customer')">ðŸ‘¥ Ø³Ø¬Ù„ Ù…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ (Ø§Ù„ÙÙˆØ§ØªÙŠØ± ÙˆØ§Ù„Ø­Ø³Ø§Ø¨Ø§Øª)</button>
    </div>

    <!-- Summary KPI Cards -->
    <div class="stats-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:16px;">
      <div class="stat-card" style="background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">ðŸ”¢ Ø¹Ø¯Ø¯ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª</div>
        <div style="font-size:22px; font-weight:800;" id="statCount">0</div>
      </div>
      <div class="stat-card" style="background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px; border-right:4px solid #2563eb;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">ðŸ’° Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©</div>
        <div style="font-size:20px; font-weight:800; color:#2563eb;" id="statSales">0.00 DA</div>
      </div>
      <div class="stat-card" style="background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">ðŸ·ï¸ Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø®ØµÙˆÙ…Ø§Øª</div>
        <div style="font-size:18px; font-weight:700; color:#dc2626;" id="statDiscounts">0.00 DA</div>
      </div>
      <div class="stat-card" style="background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px; border-right:4px solid #16a34a;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">ðŸ’µ Ø§Ù„Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ù…Ø­ØµÙ„Ø©</div>
        <div style="font-size:20px; font-weight:800; color:#16a34a;" id="statPaid">0.00 DA</div>
      </div>
      <div class="stat-card" id="statUnpaidCard" style="display:none; background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px; border-right:4px solid #ea580c;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">â³ Ø§Ù„Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ© (Ø¯ÙŠÙˆÙ†)</div>
        <div style="font-size:20px; font-weight:800; color:#ea580c;" id="statUnpaid">0.00 DA</div>
      </div>
      <div class="stat-card" style="background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div style="font-size:12px; color:var(--text-muted); margin-bottom:4px;">ðŸš« Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª Ø§Ù„Ù…Ù„ØºØ§Ø©</div>
        <div style="font-size:18px; font-weight:700; color:#dc2626;" id="statCanceled">0</div>
      </div>
    </div>

    <!-- Filters & Action Bar -->
    <div class="card" style="margin-bottom:16px; padding:14px;">
      <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
        <div style="flex:1; min-width:240px;">
          <input class="form-control" id="searchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø±Ù‚Ù… Ø§Ù„Ø¥ÙŠØµØ§Ù„ Ø§Ù„Ù†Ù‚Ø¯ÙŠ...">
        </div>
        <div style="width:190px;">
          <select class="form-control" id="filterRegister" onchange="CURRENT_PAGE=0; loadSales();">
            <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©</option>
          </select>
        </div>
        <div style="width:160px;">
          <select class="form-control" id="filterDocType" onchange="CURRENT_PAGE=0; loadSales();">
            <option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ù†ÙˆØ§Ø¹</option>
            <option value="FV">Ø¥ÙŠØµØ§Ù„ Ø¨ÙŠØ¹ Ù†Ù‚Ø¯ÙŠ (FV)</option>
          </select>
        </div>
        <div style="width:140px;">
          <select class="form-control" id="filterPaymentMethod" onchange="CURRENT_PAGE=0; loadSales();">
            <option value="">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹: Ø§Ù„ÙƒÙ„</option>
            <option value="CASH">Ù†Ù‚Ø¯ÙŠ (CASH)</option>
            <option value="CARD">Ø¨Ø·Ø§Ù‚Ø© Ø¨Ù†ÙƒÙŠØ© (CARD)</option>
            <option value="CHECK">Ø´ÙŠÙƒ (CHECK)</option>
            <option value="TRANSFER">ØªØ­ÙˆÙŠÙ„ (TRANSFER)</option>
          </select>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <input type="date" class="form-control" id="filterFromDate" title="Ù…Ù† ØªØ§Ø±ÙŠØ®" style="width:130px;" onchange="CURRENT_PAGE=0; loadSales();">
          <span style="color:var(--text-muted);">Ø¥Ù„Ù‰</span>
          <input type="date" class="form-control" id="filterToDate" title="Ø¥Ù„Ù‰ ØªØ§Ø±ÙŠØ®" style="width:130px;" onchange="CURRENT_PAGE=0; loadSales();">
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-outline" id="refreshBtn" title="ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø³Ø¬Ù„">ðŸ”„</button>
          <button class="btn btn-outline" id="exportSalesExcelBtn" title="ØªØµØ¯ÙŠØ± Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„Ø­Ø§Ù„ÙŠ Ø¥Ù„Ù‰ Ù…Ù„Ù Excel (.xlsx)">ðŸ“Š Excel</button>
          <a href="/pos.html" class="btn btn-primary">+ Ø¨ÙŠØ¹ Ø¬Ø¯ÙŠØ¯</a>
        </div>
      </div>
    </div>

    <!-- Table Container -->
    <div id="tableArea"></div>
    <div id="paginationArea"></div>

    <!-- View Modal -->
    <div id="viewModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:760px;">
        <div class="modal-header">
          <div class="modal-title">ØªÙØ§ØµÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø© ÙˆØ§Ù„Ø¹Ù…Ù„ÙŠØ© Ø§Ù„Ù…Ø§Ù„ÙŠØ©</div>
          <button class="modal-close" onclick="closeViewModal()">Ã—</button>
        </div>
        <div class="modal-body" id="viewBody"></div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="closeViewModal()">Ø¥ØºÙ„Ø§Ù‚</button>
        </div>
      </div>
    </div>

    <!-- Return Modal -->
    <div id="returnModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:720px;">
        <div class="modal-header">
          <div class="modal-title">ØªØ³Ø¬ÙŠÙ„ Ù…Ø±ØªØ¬Ø¹ Ù…Ø¨ÙŠØ¹Ø§Øª</div>
          <button class="modal-close" onclick="closeReturnModal()">Ã—</button>
        </div>
        <form onsubmit="submitReturn(event)">
          <div class="modal-body" id="returnBody"></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeReturnModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">ØªØ£ÙƒÙŠØ¯ Ø§Ù„Ù…Ø±ØªØ¬Ø¹ Ø§Ù„Ù…Ø§Ù„ÙŠ ÙˆØ§Ù„Ù…Ø®Ø²Ù†ÙŠ</button>
          </div>
        </form>
      </div>
    </div>
  `;

  await loadRegisters();

  document.getElementById("refreshBtn")?.addEventListener("click", () => { CURRENT_PAGE = 0; loadSales(); });
  document.getElementById("searchInput")?.addEventListener("input", debounce(() => { CURRENT_PAGE = 0; loadSales(); }, 300));
  document.getElementById("exportSalesExcelBtn")?.addEventListener("click", async () => {
    try {
      toast("Ø¬Ø§Ø±ÙŠ ØªØµØ¯ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙƒÙ…Ù„Ù Excel...", "info");
      const token = Auth.getToken();
      const res = await fetch("/api/export/sales.xlsx", { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "sales-" + CURRENT_TAB + "-" + new Date().toISOString().slice(0, 10) + ".xlsx";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("ØªÙ… ØªØµØ¯ÙŠØ± Ø³Ø¬Ù„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª Ø¨ØµÙŠØºØ© Excel Ø¨Ù†Ø¬Ø§Ø­", "success");
    } catch (err) {
      toast("ÙØ´Ù„ ØªØµØ¯ÙŠØ± Excel: " + err.message, "error");
    }
  });

  loadSales().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});

