/* LibrairiePro - Inventory & Multi-Warehouse Management Logic */

let PRODUCTS = [];
let WAREHOUSES = [];
let EDITING_PRODUCT = null;
let CURRENT_PAGE = 0;
const PAGE_SIZE = 25;

/** Initialize warehouses and filter options */
async function initInventoryPage() {
  try {
    WAREHOUSES = await Api.get("/api/warehouses?activeOnly=false");
  } catch (e) {
    WAREHOUSES = [];
  }

  // Populate Warehouse Filter in Toolbar
  const whFilter = document.getElementById("warehouseFilter");
  if (whFilter) {
    let opts = '<option value="">Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹: Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª âŒ„</option>';
    WAREHOUSES.forEach(w => {
      opts += `<option value="${w.id}">${escapeHtml(w.name)}${w.isDefault ? ' (Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ)' : ''}</option>`;
    });
    whFilter.innerHTML = opts;
  }

  // Populate Warehouse Dropdown in Adjust Modal
  const adjWh = document.getElementById("formAdjustWarehouse");
  if (adjWh) {
    let opts = '';
    WAREHOUSES.forEach(w => {
      opts += `<option value="${w.id}">${escapeHtml(w.name)}${w.isDefault ? ' (Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ)' : ''}</option>`;
    });
    adjWh.innerHTML = opts;
  }
}

/** Load inventory metrics summary from server */
async function loadInventorySummary() {
  const q = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : "";
  const whId = document.getElementById("warehouseFilter") ? document.getElementById("warehouseFilter").value : "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (whId) params.set("warehouseId", whId);

  try {
    const summary = await Api.get("/api/inventory/summary?" + params.toString());
    document.getElementById("statTotalItems").textContent = formatNumber(summary.totalProducts || 0, 0);
    document.getElementById("statTotalUnits").textContent = formatNumber(summary.totalQuantity || 0, 2);
    document.getElementById("statTotalCostVal").textContent = formatCurrency(summary.totalValuationCost || 0);
    document.getElementById("statTotalRetailVal").textContent = formatCurrency(summary.totalValuationRetail || 0);
    document.getElementById("statLowStock").textContent = formatNumber((summary.lowStockCount || 0) + (summary.outOfStockCount || 0), 0);
  } catch (err) {
    console.error("Failed to load inventory summary:", err);
  }
}

/** Load paginated inventory items */
async function loadInventory() {
  const q = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : "";
  const whId = document.getElementById("warehouseFilter") ? document.getElementById("warehouseFilter").value : "";
  const statusFilter = document.getElementById("statusFilter") ? document.getElementById("statusFilter").value : "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (whId) params.set("warehouseId", whId);
  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  const result = await Api.get("/api/products?" + params.toString());
  let list = result.content || [];

  if (statusFilter) {
    list = list.filter(p => {
      const isLow = p.trackStock && Number(p.currentStock) > 0 && Number(p.currentStock) <= Number(p.minStock || 0);
      const isOut = p.trackStock && Number(p.currentStock) <= 0;
      if (statusFilter === "low_stock") return isLow;
      if (statusFilter === "out_of_stock") return isOut;
      if (statusFilter === "in_stock") return !isLow && !isOut;
      return true;
    });
  }

  PRODUCTS = list;
  renderTable(PRODUCTS);
  renderPagination(result);
}

/** Render inventory products table */
function renderTable(list) {
  const c = document.getElementById("tableArea");
  if (!list.length) {
    c.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state">
          <h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¯ Ù…Ø®Ø²Ù†ÙŠØ© Ù…Ø·Ø§Ø¨Ù‚Ø©</h3>
          <p>Ø¬Ø±Ù‘Ø¨ ØªØ¹Ø¯ÙŠÙ„ Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ø¨Ø­Ø« Ø£Ùˆ ÙÙ„ØªØ± Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(p => {
    const qty = Number(p.currentStock || 0);
    const min = Number(p.minStock || 0);
    const cost = Number(p.costPrice || 0);
    const sale = Number(p.salePrice || 0);
    const val = qty * cost;

    let statusBadge = '';
    if (!p.trackStock) {
      statusBadge = '<span class="badge badge-muted">ØºÙŠØ± Ù…ØªØªØ¨Ø¹</span>';
    } else if (qty <= 0) {
      statusBadge = '<span class="badge-stock-out">Ù†Ø§ÙØ¯</span>';
    } else if (qty <= min) {
      statusBadge = '<span class="badge-stock-low">Ù…Ù†Ø®ÙØ¶</span>';
    } else {
      statusBadge = '<span class="badge-stock-ok">Ù…ØªÙˆÙØ±</span>';
    }

    const whName = p.warehouseName || "Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ";

    return `
      <tr>
        <td style="font-family:'Almarai'; color:var(--text-muted);">${p.id}</td>
        <td><span class="badge badge-muted" style="font-family:'Almarai';">${escapeHtml(p.sku || "â€”")}</span></td>
        <td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(p.barcode || "â€”")}</td>
        <td>
          <strong>${escapeHtml(p.name)}</strong>
          ${p.nameAr ? `<br><small class="text-muted">${escapeHtml(p.nameAr)}</small>` : ''}
        </td>
        <td>${escapeHtml(p.categoryName || "â€”")}</td>
        <td><span class="badge badge-outline">ðŸ¢ ${escapeHtml(whName)}</span></td>
        <td style="font-weight:700; text-align:center;">${formatNumber(qty, 2)} ${escapeHtml(p.unitSymbol || "")}</td>
        <td style="text-align:center;">${formatNumber(qty, 2)}</td>
        <td style="text-align:left;">${formatCurrency(cost)}</td>
        <td style="text-align:left;">${formatCurrency(sale)}</td>
        <td style="font-weight:700; color:#16a34a; text-align:left;">${formatCurrency(val)}</td>
        <td style="text-align:center; color:var(--text-muted);">${formatNumber(min, 2)}</td>
        <td style="text-align:center;">${statusBadge}</td>
        <td style="white-space:nowrap; text-align:center;">
          <button class="btn btn-primary" data-action="adjust" data-id="${p.id}" style="padding:4px 8px; font-size:12px;">ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø®Ø²ÙˆÙ†</button>
          <button class="btn btn-outline" data-action="history" data-id="${p.id}" style="padding:4px 8px; font-size:12px;" title="Ø¹Ø±Ø¶ Ø³Ø¬Ù„ Ø§Ù„Ø­Ø±ÙƒØ§Øª">Ø³Ø¬Ù„</button>
        </td>
      </tr>`;
  }).join("");

  c.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Ø±Ù…Ø² Ø§Ù„Ù…Ù†ØªØ¬ (SKU)</th>
            <th>Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</th>
            <th>Ø§Ø³Ù… Ø§Ù„Ù…Ù†ØªØ¬</th>
            <th>Ø§Ù„ØªØµÙ†ÙŠÙ</th>
            <th>Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹</th>
            <th style="text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ÙˆØ¬ÙˆØ¯Ø©</th>
            <th style="text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…ØªØ§Ø­Ø©</th>
            <th style="text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡</th>
            <th style="text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹</th>
            <th style="text-align:left;">Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø®Ø²ÙˆÙ†</th>
            <th style="text-align:center;">Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ø¯Ù†Ù‰</th>
            <th style="text-align:center;">Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th style="text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  c.querySelectorAll("[data-action='adjust']").forEach(b =>
    b.addEventListener("click", () => openAdjustModal(Number(b.dataset.id))));
  c.querySelectorAll("[data-action='history']").forEach(b =>
    b.addEventListener("click", () => openHistoryModal(Number(b.dataset.id))));
}

/** Render pagination navigation */
function renderPagination(result) {
  const el = document.getElementById("paginationArea");
  if (!el) return;
  const total = result.totalPages || 1;
  const cur = result.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }
  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < total; i++) {
    html += `<button class="btn ${i === cur ? 'btn-primary' : 'btn-outline'}" data-page="${i}">${i+1}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadInventory(); }));
}

/** Open stock adjustment modal */
function openAdjustModal(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  EDITING_PRODUCT = p;
  document.getElementById("modalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø®Ø²ÙˆÙ† - " + p.name;
  document.getElementById("adjustInfo").innerHTML = `
    <div class="alert alert-info" style="margin-bottom:14px; font-size:13px; line-height:1.6;">
      <strong>Ø§Ù„Ù…Ù†ØªØ¬:</strong> ${escapeHtml(p.name)}<br>
      <strong>SKU:</strong> ${escapeHtml(p.sku || "â€”")} | <strong>Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯:</strong> ${escapeHtml(p.barcode || "â€”")}<br>
      <strong>Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø§Ù„Ø­Ø§Ù„ÙŠ:</strong> ${formatNumber(p.currentStock, 2)} ${escapeHtml(p.unitSymbol || "")}
    </div>`;

  const adjWh = document.getElementById("formAdjustWarehouse");
  if (adjWh) {
    if (p.warehouseId) {
      adjWh.value = p.warehouseId;
    } else {
      const defWh = WAREHOUSES.find(w => w.isDefault) || WAREHOUSES[0];
      if (defWh) adjWh.value = defWh.id;
    }
  }

  document.getElementById("formNewQuantity").value = p.currentStock ?? 0;
  document.getElementById("formReason").value = "Ø¬Ø±Ø¯ Ø¯ÙˆØ±ÙŠ";
  document.getElementById("formNotes").value = "";
  document.getElementById("modalBackdrop").classList.remove("hidden");
}

function closeAdjustModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }

/** Submit stock adjustment */
async function submitAdjust(e) {
  e.preventDefault();
  const newQty = Number(document.getElementById("formNewQuantity").value) || 0;
  const whId = document.getElementById("formAdjustWarehouse")
    ? Number(document.getElementById("formAdjustWarehouse").value) || null
    : null;

  const payload = {
    productId: EDITING_PRODUCT.id,
    warehouseId: whId,
    newQuantity: newQty,
    reason: document.getElementById("formReason").value.trim() || null,
    notes: document.getElementById("formNotes").value.trim() || null
  };

  try {
    await Api.post("/api/inventory/adjust-to", payload);
    toast("ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø¨Ù†Ø¬Ø§Ø­", "success");
    closeAdjustModal();
    await Promise.all([loadInventory(), loadInventorySummary()]);
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

/** Open inventory movements history modal */
async function openHistoryModal(productId) {
  const p = PRODUCTS.find(x => x.id === productId);
  try {
    const result = await Api.get("/api/inventory/movements?productId=" + productId + "&size=40");
    const movs = result.content || [];

    const rows = movs.map(m => `
      <tr>
        <td style="font-size:12px;">${formatDate(m.createdAt)}</td>
        <td><span class="badge badge-outline">${escapeHtml(m.movementType)}</span></td>
        <td>ðŸ¢ ${escapeHtml(m.warehouseName || "â€”")}</td>
        <td style="font-weight:700; text-align:center;">${formatNumber(m.quantity, 2)}</td>
        <td style="text-align:center; font-family:'Almarai';">${formatNumber(m.stockBefore, 2)} â†’ ${formatNumber(m.stockAfter, 2)}</td>
        <td style="font-size:12px;">${escapeHtml(m.reference || "â€”")}</td>
        <td style="font-size:11px; color:var(--text-muted);">${escapeHtml(m.notes || "â€”")}</td>
      </tr>`).join("");

    document.getElementById("historyBody").innerHTML = movs.length
      ? `<div class="table-wrapper">
          <table style="width:100%;">
            <thead>
              <tr>
                <th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th>
                <th>Ù†ÙˆØ¹ Ø§Ù„Ø­Ø±ÙƒØ©</th>
                <th>Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹</th>
                <th style="text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
                <th style="text-align:center;">Ù‚Ø¨Ù„ â† Ø¨Ø¹Ø¯</th>
                <th>Ø§Ù„Ù…Ø±Ø¬Ø¹</th>
                <th>Ù…Ù„Ø§Ø­Ø¸Ø§Øª</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
         </div>`
      : `<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø±ÙƒØ§Øª Ù…Ø®Ø²Ù†ÙŠØ© Ù…Ø³Ø¬Ù„Ø© Ù„Ù‡Ø°Ø§ Ø§Ù„Ù…Ù†ØªØ¬</div>`;

    document.getElementById("historyModalTitle").textContent = "Ø³Ø¬Ù„ Ø­Ø±ÙƒØ§Øª Ø§Ù„Ù…Ø®Ø²ÙˆÙ† - " + (p ? p.name : "");
    document.getElementById("historyModal").classList.remove("hidden");
  } catch (err) {
    toast("ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø³Ø¬Ù„: " + err.message, "error");
  }
}

function closeHistoryModal() { document.getElementById("historyModal").classList.add("hidden"); }

/** Export inventory to Excel (.xlsx) */
async function exportInventoryExcel() {
  const q = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : "";
  const whId = document.getElementById("warehouseFilter") ? document.getElementById("warehouseFilter").value : "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (whId) params.set("warehouseId", whId);

  const token = Auth.getToken();
  const url = "/api/inventory/export/excel?" + params.toString();

  toast("Ø¬Ø§Ø±ÙŠ Ø¥Ø¹Ø¯Ø§Ø¯ Ù…Ù„Ù Excel...", "info");

  try {
    const res = await fetch(url, {
      headers: { Authorization: "Bearer " + token }
    });
    if (!res.ok) throw new Error("HTTP " + res.status);

    const blob = await res.blob();
    const wh = WAREHOUSES.find(w => String(w.id) === String(whId));
    const whSlug = wh ? wh.name.replace(/[\s\/\\?%*:|"<>]/g, "-") : "tous-les-entrepots";
    const dateStr = new Date().toISOString().slice(0, 10);

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `inventaire-${whSlug}-${dateStr}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);

    toast("ØªÙ… ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel Ø¨Ù†Ø¬Ø§Ø­", "success");
  } catch (err) {
    toast("ÙØ´Ù„ ØªØµØ¯ÙŠØ± Excel: " + err.message, "error");
  }
}

/** Export inventory to A4 Printable PDF */
async function exportInventoryPdf() {
  const q = document.getElementById("searchInput") ? document.getElementById("searchInput").value.trim() : "";
  const whId = document.getElementById("warehouseFilter") ? document.getElementById("warehouseFilter").value : "";
  const statusFilter = document.getElementById("statusFilter") ? document.getElementById("statusFilter").value : "";

  toast("Ø¬Ø§Ø±ÙŠ ØªØ¬Ù‡ÙŠØ² ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©...", "info");

  try {
    // Fetch all items matching the filter (up to 2000 items)
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (whId) params.set("warehouseId", whId);
    params.set("page", 0);
    params.set("size", 2000);

    const [prodRes, summary, reg] = await Promise.all([
      Api.get("/api/products?" + params.toString()),
      Api.get("/api/inventory/summary?" + (q ? "q=" + encodeURIComponent(q) + "&" : "") + (whId ? "warehouseId=" + whId : "")),
      getRegisterForPrint(null)
    ]);

    let list = prodRes.content || [];
    if (statusFilter) {
      list = list.filter(p => {
        const isLow = p.trackStock && Number(p.currentStock) > 0 && Number(p.currentStock) <= Number(p.minStock || 0);
        const isOut = p.trackStock && Number(p.currentStock) <= 0;
        if (statusFilter === "low_stock") return isLow;
        if (statusFilter === "out_of_stock") return isOut;
        if (statusFilter === "in_stock") return !isLow && !isOut;
        return true;
      });
    }

    if (!list.length) {
      toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¯ Ù…Ø®Ø²Ù†ÙŠØ© Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ù„Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ù…Ø­Ø¯Ø¯Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© ÙˆØ§Ù„ØªØµØ¯ÙŠØ±", "warning");
      return;
    }

    const wh = WAREHOUSES.find(w => String(w.id) === String(whId));
    const whLabel = wh ? wh.name : "Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª (Tous les entrepÃ´ts)";
    const nowStr = new Date().toLocaleString("ar-DZ", { dateStyle: "long", timeStyle: "short" });

    let tableRows = list.map((p, idx) => {
      const qty = Number(p.currentStock || 0);
      const cost = Number(p.costPrice || 0);
      const sale = Number(p.salePrice || 0);
      const val = qty * cost;
      const min = Number(p.minStock || 0);

      let statusText = "Ù…ØªÙˆÙØ±";
      if (!p.trackStock) statusText = "ØºÙŠØ± Ù…ØªØªØ¨Ø¹";
      else if (qty <= 0) statusText = "Ù†Ø§ÙØ¯";
      else if (qty <= min) statusText = "Ù…Ù†Ø®ÙØ¶";

      return `
        <tr>
          <td style="text-align:center; font-family:'Almarai';">${idx + 1}</td>
          <td style="font-family:'Almarai';">${escapeHtml(p.sku || "â€”")}</td>
          <td style="font-family:'Almarai'; font-size:11px;">${escapeHtml(p.barcode || "â€”")}</td>
          <td><strong>${escapeHtml(p.name)}</strong>${p.nameAr ? '<br><small style="color:#64748b;">' + escapeHtml(p.nameAr) + '</small>' : ''}</td>
          <td>${escapeHtml(p.categoryName || "â€”")}</td>
          <td>${escapeHtml(p.warehouseName || "Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ")}</td>
          <td style="text-align:center; font-weight:700;">${formatNumber(qty, 2)}</td>
          <td style="text-align:left;">${formatNumber(cost)}</td>
          <td style="text-align:left;">${formatNumber(sale)}</td>
          <td style="text-align:left; font-weight:700;">${formatNumber(val)}</td>
          <td style="text-align:center;">${statusText}</td>
        </tr>`;
    }).join("");

    const totalQty = list.reduce((sum, p) => sum + Number(p.currentStock || 0), 0);
    const totalCostVal = list.reduce((sum, p) => sum + (Number(p.currentStock || 0) * Number(p.costPrice || 0)), 0);
    const totalSaleVal = list.reduce((sum, p) => sum + (Number(p.currentStock || 0) * Number(p.salePrice || 0)), 0);

    const filterInfo = [];
    filterInfo.push(`<strong>Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹:</strong> ${escapeHtml(whLabel)}`);
    if (q) filterInfo.push(`<strong>Ø§Ù„Ø¨Ø­Ø«:</strong> "${escapeHtml(q)}"`);
    if (statusFilter) filterInfo.push(`<strong>Ø§Ù„Ø­Ø§Ù„Ø©:</strong> ${statusFilter === 'low_stock' ? 'Ù…Ù†Ø®ÙØ¶' : statusFilter === 'out_of_stock' ? 'Ù†Ø§ÙØ¯' : 'Ù…ØªÙˆÙØ±'}`);

    const html = `
      <div class="print-page-a4" style="padding:20px; font-family:'Almarai', Tahoma, sans-serif; direction:rtl; color:#0f172a;">
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
          <div>
            <h1 style="margin:0; font-size:22px; font-weight:800; color:#0f172a;">${escapeHtml(reg.tradeName || "LibrairiePro")}</h1>
            <div style="font-size:12px; color:#475569; margin-top:4px;">
              ${reg.address ? `<span>Ø§Ù„Ø¹Ù†ÙˆØ§Ù†: ${escapeHtml(reg.address)}</span> | ` : ''}
              ${reg.phone ? `<span>Ø§Ù„Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone)}</span>` : ''}
            </div>
            ${reg.rcNumber && reg.rcNumber !== 'â€”' ? `
            <div style="font-size:11px; color:#64748b; margin-top:2px;">
              RC: ${escapeHtml(reg.rcNumber)} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')} | NIS: ${escapeHtml(reg.nisNumber || 'â€”')}
            </div>` : ''}
          </div>
          <div style="text-align:left;">
            <div style="display:inline-block; background:#0f172a; color:#fff; padding:6px 14px; border-radius:4px; font-weight:700; font-size:14px;">
              ØªÙ‚Ø±ÙŠØ± Ø¬Ø±Ø¯ Ø§Ù„Ù…Ø®Ø²ÙˆÙ†
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:6px;">Rapport d'Inventaire</div>
            <div style="font-size:11px; color:#475569; margin-top:2px;">ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯: ${nowStr}</div>
          </div>
        </div>

        <!-- Filter Criteria & Summary Stats Box -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; font-size:12px;">
          <div>
            ${filterInfo.join(' | ')}
          </div>
          <div style="display:flex; gap:16px;">
            <div><strong>Ø¹Ø¯Ø¯ Ø§Ù„Ø£ØµÙ†Ø§Ù:</strong> ${list.length}</div>
            <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙˆØ­Ø¯Ø§Øª:</strong> ${formatNumber(totalQty, 2)}</div>
            <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù‚ÙŠÙ…Ø© (Ø´Ø±Ø§Ø¡):</strong> <span style="font-weight:700; color:#16a34a;">${formatCurrency(totalCostVal)}</span></div>
            <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù‚ÙŠÙ…Ø© (Ø¨ÙŠØ¹):</strong> <span style="font-weight:700; color:#0284c7;">${formatCurrency(totalSaleVal)}</span></div>
          </div>
        </div>

        <!-- Inventory Table -->
        <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:16px;">
          <thead>
            <tr style="background:#f1f5f9; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1;">
              <th style="padding:6px 4px; text-align:center;">#</th>
              <th style="padding:6px 6px; text-align:right;">SKU</th>
              <th style="padding:6px 6px; text-align:right;">Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</th>
              <th style="padding:6px 6px; text-align:right;">Ø§Ø³Ù… Ø§Ù„Ù…Ø§Ø¯Ø©</th>
              <th style="padding:6px 6px; text-align:right;">Ø§Ù„ØªØµÙ†ÙŠÙ</th>
              <th style="padding:6px 6px; text-align:right;">Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹</th>
              <th style="padding:6px 6px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
              <th style="padding:6px 6px; text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡</th>
              <th style="padding:6px 6px; text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹</th>
              <th style="padding:6px 6px; text-align:left;">Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø®Ø²ÙˆÙ†</th>
              <th style="padding:6px 6px; text-align:center;">Ø§Ù„Ø­Ø§Ù„Ø©</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows || '<tr><td colspan="11" style="text-align:center; padding:20px;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ÙˆØ§Ø¯</td></tr>'}
          </tbody>
          <tfoot>
            <tr style="background:#e2e8f0; font-weight:700; border-top:2px solid #0f172a; border-bottom:2px solid #0f172a;">
              <td colspan="6" style="padding:8px 6px; text-align:right;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</td>
              <td style="padding:8px 6px; text-align:center;">${formatNumber(totalQty, 2)}</td>
              <td style="padding:8px 6px; text-align:left;">â€”</td>
              <td style="padding:8px 6px; text-align:left;">â€”</td>
              <td style="padding:8px 6px; text-align:left; color:#16a34a;">${formatCurrency(totalCostVal)}</td>
              <td style="padding:8px 6px; text-align:center;">${list.length} ØµÙ†Ù</td>
            </tr>
          </tfoot>
        </table>

        <!-- Signatures & Footer -->
        <div style="display:flex; justify-content:space-between; margin-top:30px; padding-top:10px; font-size:12px;">
          <div style="text-align:center; width:200px;">
            <div>Ø£Ù…ÙŠÙ† Ø§Ù„Ù…Ø®Ø²Ù† / Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„</div>
            <div style="margin-top:40px; border-top:1px dashed #94a3b8; padding-top:4px; color:#64748b;">Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ ÙˆØ§Ù„Ø®ØªÙ…</div>
          </div>
          <div style="text-align:center; width:200px;">
            <div>Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© / Ø§Ù„Ù…Ø­Ø§Ø³Ø¨Ø©</div>
            <div style="margin-top:40px; border-top:1px dashed #94a3b8; padding-top:4px; color:#64748b;">Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ ÙˆØ§Ù„Ø®ØªÙ…</div>
          </div>
        </div>
      </div>
    `;

    openPrintWindow(html, { preview: true, title: "ØªÙ‚Ø±ÙŠØ± Ø¬Ø±Ø¯ Ø§Ù„Ù…Ø®Ø²ÙˆÙ†" });
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø¥Ø¹Ø¯Ø§Ø¯ Ù…Ù„Ù Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©: " + err.message, "error");
  }
}

// ==========================================================
// 6. WAREHOUSES MANAGEMENT & ADMIN-ONLY DELETION
// ==========================================================

function openWarehousesModal() {
  const modal = document.getElementById("warehousesModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderWarehousesTable();
}

function closeWarehousesModal() {
  const modal = document.getElementById("warehousesModal");
  if (modal) modal.classList.add("hidden");
  const formArea = document.getElementById("addWarehouseFormArea");
  if (formArea) formArea.classList.add("hidden");
}

function toggleAddWarehouseForm() {
  const el = document.getElementById("addWarehouseFormArea");
  if (el) el.classList.toggle("hidden");
}

async function renderWarehousesTable() {
  const container = document.getElementById("warehousesTableArea");
  if (!container) return;

  container.innerHTML = '<div style="text-align:center; padding:18px; color:#64748b;">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª...</div>';

  try {
    WAREHOUSES = await Api.get("/api/warehouses?activeOnly=false") || [];
  } catch (e) {
    WAREHOUSES = [];
  }

  const isAdmin = Auth.hasRole("ROLE_ADMIN");

  if (!WAREHOUSES.length) {
    container.innerHTML = '<div style="text-align:center; padding:24px; color:#64748b;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª Ù…Ø³Ø¬Ù„Ø© ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù….</div>';
    return;
  }

  let html = `
    <table class="table-sm" style="width:100%; border-collapse:collapse; margin-top:8px;">
      <thead>
        <tr style="background:#f1f5f9; border-bottom:2px solid #cbd5e1; text-align:right;">
          <th style="padding:10px 8px;">Ø§Ù„Ø±Ù…Ø²</th>
          <th style="padding:10px 8px;">Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹</th>
          <th style="padding:10px 8px;">Ø§Ù„Ø¹Ù†ÙˆØ§Ù† / Ø§Ù„Ù‡Ø§ØªÙ</th>
          <th style="padding:10px 8px; text-align:center;">Ø§Ù„Ù†ÙˆØ¹</th>
          <th style="padding:10px 8px; text-align:center;">Ø§Ù„Ø­Ø§Ù„Ø©</th>
          <th style="padding:10px 8px; text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
        </tr>
      </thead>
      <tbody>
  `;

  WAREHOUSES.forEach(w => {
    const isDefault = Boolean(w.isDefault);
    const isActive = Boolean(w.active);

    let actionHtml = '';
    if (isDefault) {
      actionHtml = '<span class="badge" style="background:#e0f2fe; color:#0369a1; font-size:11px;">Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù… (Ù…Ø­Ù…ÙŠ)</span>';
    } else if (isAdmin) {
      actionHtml = `<button class="btn btn-outline" style="color:#ef4444; border-color:#fca5a5; padding:3px 8px; font-size:12px; cursor:pointer;" onclick="deleteWarehousePrompt(${w.id}, '${escapeHtml(w.name)}')">ðŸ—‘ï¸ Ø­Ø°Ù</button>`;
    } else {
      actionHtml = '<span class="text-muted" style="font-size:11px;" title="Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª Ù…Ø­ØµÙˆØ± Ù„Ù„Ù…Ø¯ÙŠØ± ÙÙ‚Ø·">ðŸ”’ Ù…Ù‚ØªØµØ± Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø¯ÙŠØ±</span>';
    }

    html += `
      <tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:10px 8px; font-family:'Almarai'; font-weight:700;">${escapeHtml(w.code)}</td>
        <td style="padding:10px 8px;"><strong>${escapeHtml(w.name)}</strong></td>
        <td style="padding:10px 8px; font-size:12px; color:#475569;">${escapeHtml(w.address || 'â€”')} ${w.phone ? ' â€¢ ' + escapeHtml(w.phone) : ''}</td>
        <td style="padding:10px 8px; text-align:center;">
          ${isDefault ? '<span class="badge" style="background:#fef3c7; color:#92400e; font-size:11px;">Ø§ÙØªØ±Ø§Ø¶ÙŠ</span>' : '<span style="font-size:12px; color:#64748b;">ÙØ±Ø¹ÙŠ</span>'}
        </td>
        <td style="padding:10px 8px; text-align:center;">
          ${isActive ? '<span class="badge" style="background:#dcfce7; color:#166534; font-size:11px;">Ù†Ø´Ø·</span>' : '<span class="badge" style="background:#fee2e2; color:#991b1b; font-size:11px;">Ù…Ø¹Ø·Ù„</span>'}
        </td>
        <td style="padding:10px 8px; text-align:center;">
          ${actionHtml}
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

async function submitCreateWarehouse(e) {
  e.preventDefault();
  const btn = document.getElementById("saveWhBtn");
  if (btn) btn.disabled = true;

  const name = document.getElementById("whFormName").value.trim();
  const code = document.getElementById("whFormCode").value.trim() || null;
  const address = document.getElementById("whFormAddress").value.trim() || null;
  const phone = document.getElementById("whFormPhone").value.trim() || null;

  try {
    await Api.post("/api/warehouses", { name, code, address, phone, active: true });
    toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø¨Ù†Ø¬Ø§Ø­", "success");
    document.getElementById("newWarehouseForm").reset();
    document.getElementById("addWarehouseFormArea").classList.add("hidden");
    await initInventoryPage();
    await renderWarehousesTable();
  } catch (err) {
    alert("ÙØ´Ù„ Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹"));
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function deleteWarehousePrompt(id, name) {
  if (!Auth.hasRole("ROLE_ADMIN")) {
    alert("Ø¹Ø°Ø±Ù‹Ø§ØŒ Ø®Ø§ØµÙŠØ© Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª Ù…Ø­ØµÙˆØ±Ø© Ø­ØµØ±ÙŠØ§Ù‹ Ø¨Ø§Ù„Ù…Ø¯ÙŠØ± (ADMIN).");
    return;
  }

  const confirmMsg = `Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø±ØºØ¨ØªÙƒ ÙÙŠ Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ [${name}] Ù†Ù‡Ø§Ø¦ÙŠÙ‹Ø§ØŸ\n\nØªÙ†Ø¨ÙŠÙ‡: Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø¥Ø°Ø§ ÙƒØ§Ù† ÙŠØ­ØªÙˆÙŠ Ø¹Ù„Ù‰ Ø¨Ø¶Ø§Ø¹Ø© Ø£Ùˆ ÙƒØ§Ù† Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù…Ø¤Ø³Ø³Ø©.`;
  if (!confirm(confirmMsg)) return;

  try {
    await Api.del("/api/warehouses/" + id);
    toast(`ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ [${name}] Ø¨Ù†Ø¬Ø§Ø­`, "success");
    await initInventoryPage();
    await renderWarehousesTable();
    await refreshAll();
  } catch (err) {
    alert("ØªØ¹Ø°Ø± Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ù…Ø­Ø§ÙˆÙ„Ø© Ø§Ù„Ø­Ø°Ù"));
  }
}



