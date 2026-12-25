/* LibrairiePro - Unified Products & Purchases Page Logic
 * Features:
 * 1. Products Catalog & Multi-Tier Pricing (Super gros, Gros, Demi-gros, DÃ©tail, Box)
 * 2. New Purchase Invoice with instant product addition & "+ Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯" modal
 * 3. Purchase Orders History, Receiving, Accounting sync, and PDF Printing
 * 4. Cost Price Change Detection & Selling Price Update Proposal Modal
 */

// Shared State
let PRODUCTS = [];
let CATEGORIES = [];
let BRANDS = [];
let UNITS = [];
let WAREHOUSES = [];
let SUPPLIERS = [];
let ORDERS = [];

// Products Catalog State
let EDITING_PRODUCT_ID = null;
let ORIGINAL_PRODUCT_DATA = null;
let CURRENT_PRODUCTS_PAGE = 0;
const PRODUCTS_PAGE_SIZE = 20;

// Purchase Order Creation State
let PURCHASE_LINES = [];
let ACTIVE_UNIFIED_TAB = "products"; // "products" | "new-purchase" | "purchase-history"
let PENDING_PRICE_CHANGE_CALLBACK = null;

// Purchase Orders History State
let CURRENT_ORDERS_PAGE = 0;
const ORDERS_PAGE_SIZE = 20;
let CURRENT_VIEWED_ORDER = null;

// ==========================================================
// 1. INITIALIZATION & REFERENCE DATA
// ==========================================================

async function loadAllRefData() {
  const [cats, brands, units, whs, sups] = await Promise.all([
    Api.get("/api/categories?onlyActive=false").catch(() => []),
    Api.get("/api/brands?onlyActive=false").catch(() => []),
    Api.get("/api/units?onlyActive=false").catch(() => []),
    Api.get("/api/warehouses?activeOnly=false").catch(() => []),
    Api.get("/api/suppliers?size=500&active=true").catch(() => ({ content: [] }))
  ]);

  CATEGORIES = Array.isArray(cats) ? cats : (cats.content || []);
  BRANDS = Array.isArray(brands) ? brands : (brands.content || []);
  UNITS = Array.isArray(units) ? units : (units.content || []);
  WAREHOUSES = Array.isArray(whs) ? whs : (whs.content || []);
  SUPPLIERS = Array.isArray(sups) ? sups : (sups.content || []);
}

function fillAllSelects() {
  // Category selects
  const catOptions = '<option value="">â€” Ø§Ø®ØªØ± ÙØ¦Ø© * â€”</option>' +
    CATEGORIES.map(c => `<option value="${c.id}">${escapeHtml(c.name)}${c.nameAr ? " / " + escapeHtml(c.nameAr) : ""}</option>`).join("");
  const formCat = document.getElementById("formCategory");
  const qpCat = document.getElementById("qpCategory");
  const filterCat = document.getElementById("filterCategory");
  if (formCat) formCat.innerHTML = catOptions;
  if (qpCat) qpCat.innerHTML = catOptions;
  if (filterCat) filterCat.innerHTML = '<option value="">ÙƒÙ„ Ø§Ù„ÙØ¦Ø§Øª</option>' + CATEGORIES.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");

  // Brand selects
  const brandOptions = '<option value="">â€” Ø¨Ø¯ÙˆÙ† Ø¹Ù„Ø§Ù…Ø© ØªØ¬Ø§Ø±ÙŠØ© â€”</option>' +
    BRANDS.map(b => `<option value="${b.id}">${escapeHtml(b.name)}${b.nameAr ? " / " + escapeHtml(b.nameAr) : ""}</option>`).join("");
  const formBrand = document.getElementById("formBrand");
  const qpBrand = document.getElementById("qpBrand");
  const filterBrand = document.getElementById("filterBrand");
  if (formBrand) formBrand.innerHTML = brandOptions;
  if (qpBrand) qpBrand.innerHTML = brandOptions;
  if (filterBrand) filterBrand.innerHTML = '<option value="">ÙƒÙ„ Ø§Ù„Ø¹Ù„Ø§Ù…Ø§Øª</option>' + BRANDS.map(b => `<option value="${b.id}">${escapeHtml(b.name)}</option>`).join("");

  // Unit selects
  const unitOptions = '<option value="">â€” Ø¨Ø¯ÙˆÙ† ÙˆØ­Ø¯Ø© â€”</option>' +
    UNITS.map(u => `<option value="${u.id}">${escapeHtml(u.name)}${u.symbol ? " (" + escapeHtml(u.symbol) + ")" : ""}</option>`).join("");
  const formUnit = document.getElementById("formUnit");
  const qpUnit = document.getElementById("qpUnit");
  if (formUnit) formUnit.innerHTML = unitOptions;
  if (qpUnit) qpUnit.innerHTML = unitOptions;

  // Warehouse selects
  const whOptions = WAREHOUSES.length
    ? WAREHOUSES.map(w => `<option value="${w.id}">${escapeHtml(w.name)}${w.isDefault ? " (Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ)" : ""}</option>`).join("")
    : '<option value="">â€” Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ â€”</option>';
  const formWh = document.getElementById("formWarehouse");
  const qpWh = document.getElementById("qpWarehouse");
  const poWh = document.getElementById("poWarehouse");
  const filterWh = document.getElementById("filterWarehouse");
  if (formWh) formWh.innerHTML = whOptions;
  if (qpWh) qpWh.innerHTML = whOptions;
  if (poWh) poWh.innerHTML = whOptions;
  if (filterWh) filterWh.innerHTML = '<option value="">Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹: Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª âŒ„</option>' + whOptions;

  // Supplier selects
  const supOptions = '<option value="">â€” Ø§Ø®ØªØ± Ù…ÙˆØ±Ø¯ Ø§Ù„ÙØ§ØªÙˆØ±Ø© * â€”</option>' +
    SUPPLIERS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}${s.phone ? " (" + s.phone + ")" : ""}${s.currentDebt ? " â€” Ø¯ÙŠÙ†: " + formatCurrency(s.currentDebt) : ""}</option>`).join("");
  const poSup = document.getElementById("poSupplier");
  if (poSup) poSup.innerHTML = supOptions;

  // Purchase product selector
  fillPurchaseProductSelect();
}

function fillPurchaseProductSelect() {
  const pSel = document.getElementById("purchaseProductSelect");
  if (!pSel) return;
  pSel.innerHTML = '<option value="">â€” Ø§Ø®ØªØ± Ù…Ù†ØªØ¬Ù‹Ø§ Ù„Ø¥Ø¶Ø§ÙØªÙ‡ Ù„Ù„ÙØ§ØªÙˆØ±Ø© â€”</option>' +
    PRODUCTS.map(p => {
      const barcodeStr = p.barcode ? ` [${p.barcode}]` : "";
      return `<option value="${p.id}">${escapeHtml(p.name)}${barcodeStr} â€” ØªÙƒÙ„ÙØ©: ${formatCurrency(p.costPrice)}</option>`;
    }).join("");
}

// ==========================================================
// 2. UNIFIED TABS CONTROLLER
// ==========================================================

function switchUnifiedTab(tab) {
  if (!tab) tab = "new-purchase";
  ACTIVE_UNIFIED_TAB = tab;
  try { window.location.hash = tab; } catch (e) {}

  document.querySelectorAll("#unifiedTabs .tab").forEach(t => {
    t.classList.toggle("active", t.dataset.unifiedTab === tab);
  });

  const npPanel = document.getElementById("panelNewPurchase");
  const pPanel = document.getElementById("panelProducts");
  const phPanel = document.getElementById("panelPurchaseHistory");

  if (npPanel) npPanel.style.display = tab === "new-purchase" ? "block" : "none";
  if (pPanel) pPanel.style.display = tab === "products" ? "block" : "none";
  if (phPanel) phPanel.style.display = tab === "purchase-history" ? "block" : "none";

  if (tab === "new-purchase") initNewPurchaseForm();
  if (tab === "products") loadProducts();
  if (tab === "purchase-history") loadOrders();
}

// ==========================================================
// 3. SECTION 1: PRODUCTS CATALOG & 5-TIER PRICING
// ==========================================================

async function loadProducts() {
  const q = document.getElementById("searchInput")?.value.trim() || "";
  const categoryId = document.getElementById("filterCategory")?.value || "";
  const brandId = document.getElementById("filterBrand")?.value || "";
  const warehouseId = document.getElementById("filterWarehouse")?.value || "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (categoryId) params.set("categoryId", categoryId);
  if (brandId) params.set("brandId", brandId);
  if (warehouseId) params.set("warehouseId", warehouseId);
  params.set("page", CURRENT_PRODUCTS_PAGE);
  params.set("size", PRODUCTS_PAGE_SIZE);

  try {
    const result = await Api.get("/api/products?" + params.toString());
    PRODUCTS = result.content || [];
    renderProductsTable(PRODUCTS);
    renderProductsPagination(result);
    fillPurchaseProductSelect();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª: " + err.message, "error");
  }
}

function renderProductsTable(list) {
  const container = document.getElementById("productsTableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state">
          <h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù†ØªØ¬Ø§Øª Ù…Ø³Ø¬Ù„Ø©</h3>
          <p>Ø£Ø¶Ù Ù…Ù†ØªØ¬Ù‹Ø§ Ø¬Ø¯ÙŠØ¯Ù‹Ø§ Ø£Ùˆ Ø³Ø¬Ù„ ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡ Ù„Ù„Ø¨Ø¯Ø¡.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(p => {
    const hasBarcode = !!(p.barcode || p.sku);
    return `
    <tr>
      <td>${p.id}</td>
      <td><span class="badge badge-muted" style="font-family:'Almarai';">${escapeHtml(p.sku)}</span></td>
      <td><span style="font-family:'Almarai'; font-weight:700; font-size:12px;">${escapeHtml(p.barcode || "â€”")}</span></td>
      <td>
        <strong>${escapeHtml(p.name)}</strong>
        ${p.nameAr ? `<br><small class="text-muted">${escapeHtml(p.nameAr)}</small>` : ""}
        ${(p.categoryName || p.brandName) ? `<div style="font-size:11px; color:#64748b; margin-top:2px;">ðŸ“ ${escapeHtml(p.categoryName || "â€”")}${p.brandName ? " | ðŸ·ï¸ " + escapeHtml(p.brandName) : ""}</div>` : ""}
      </td>
      <td><span class="badge badge-outline">ðŸ¢ ${escapeHtml(p.warehouseName || "Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ")}</span></td>
      <td><strong style="color:#0f172a;">${formatCurrency(p.costPrice)}</strong></td>
      <td><span style="font-weight:700; color:var(--primary);">${formatCurrency(p.salePrice)}</span></td>
      <td>${formatCurrency(p.demiWholesalePrice || 0)}</td>
      <td>${formatCurrency(p.wholesalePrice || 0)}</td>
      <td>${formatCurrency(p.superWholesalePrice || 0)}</td>
      <td>${formatCurrency(p.boxPrice || 0)}</td>
      <td style="font-weight:700;">${formatNumber(p.currentStock, 0)} ${escapeHtml(p.unitSymbol || "")}</td>
      <td>${p.active ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" onclick="openEditModal(${p.id})">ØªØ¹Ø¯ÙŠÙ„</button>
        ${hasBarcode ? `<button class="btn btn-outline" onclick="printProductLabel(${p.id})" title="Ø·Ø¨Ø§Ø¹Ø© Ù…Ù„ØµÙ‚">ðŸ·ï¸</button>` : ""}
        <button class="btn btn-danger" onclick="handleDeleteProduct(${p.id})">Ø­Ø°Ù</button>
      </td>
    </tr>`;
  }).join("");

  container.innerHTML = `
    <div class="table-wrapper" style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>#</th><th>SKU</th><th>Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</th><th>Ø§Ù„Ø§Ø³Ù…</th><th>Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹</th>
            <th>Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡</th><th>Ø³Ø¹Ø± Ø§Ù„Ù‚Ø·Ø¹Ø©</th><th>Ù†ØµÙ Ø§Ù„Ø¬Ù…Ù„Ø©</th><th>Ø§Ù„Ø¬Ù…Ù„Ø©</th><th>Ø§Ù„Ø¬Ù…Ù„Ø© Ø§Ù„ÙƒØ¨Ø±Ù‰</th><th>Ø§Ù„Ø¨ÙˆÙƒØ³</th>
            <th>Ø§Ù„Ù…Ø®Ø²ÙˆÙ†</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderProductsPagination(result) {
  const el = document.getElementById("productsPaginationArea");
  if (!el) return;
  const totalPages = result.totalPages || 1;
  const current = result.number || 0;
  if (totalPages <= 1) { el.innerHTML = ""; return; }

  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < totalPages; i++) {
    const active = i === current ? "btn-primary" : "btn-outline";
    html += `<button class="btn ${active}" onclick="CURRENT_PRODUCTS_PAGE=${i}; loadProducts();">${i + 1}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
}

// ----------------------------------------------------------
// Multi-Tier Price Mathematical Calculations & Rounding
// ------------------------------------------------=========

function roundPrice(val, rule) {
  val = Number(val) || 0;
  if (val <= 0 || !rule || rule === "NONE") return Math.round(val * 100) / 100;
  const step = Number(rule);
  if (!step || isNaN(step)) return Math.round(val * 100) / 100;
  return Math.round(val / step) * step;
}

/**
 * Calculates sale price based on cost, mode (MARKUP/MARGIN/MANUAL), and rate.
 * - Markup: cost * (1 + rate / 100)
 * - Margin: cost / (1 - rate / 100)
 */
function calculateTierPrice(cost, mode, rate, roundingRule = "NONE") {
  cost = Number(cost) || 0;
  rate = Number(rate) || 0;
  if (cost <= 0) return 0;

  let price = 0;
  if (mode === "MARKUP") {
    price = cost * (1 + rate / 100);
  } else if (mode === "MARGIN") {
    if (rate >= 100) rate = 99.99; // Disallow margin >= 100%
    price = cost / (1 - rate / 100);
  } else {
    return null; // MANUAL: keep current
  }

  return roundPrice(price, roundingRule);
}

function updateTierProfitBadge(badgeId, cost, price) {
  const badge = document.getElementById(badgeId);
  if (!badge) return;
  cost = Number(cost) || 0;
  price = Number(price) || 0;

  const profit = price - cost;
  const marginPct = price > 0 ? (profit / price * 100) : 0;

  badge.textContent = `Ø±Ø¨Ø­: ${formatCurrency(profit)} (${marginPct.toFixed(1)}%)`;
  badge.className = "tier-profit-badge";
  if (profit > 0) {
    const minProfit = Number(document.getElementById("formMinProfitMarginRate")?.value) || 5;
    if (marginPct < minProfit) {
      badge.classList.add("warning");
    } else {
      badge.classList.add("positive");
    }
  } else if (profit < 0) {
    badge.classList.add("negative");
  }
}

function onCostPriceInputChanged() {
  recalculateAllTiers();
}

function onBoxFactorChanged() {
  const boxMode = document.getElementById("formBoxPricingType")?.value;
  if (boxMode === "AUTO_PIECES") {
    const factor = Number(document.getElementById("formConversionFactor")?.value) || 1;
    const unitPrice = Number(document.getElementById("formSalePrice")?.value) || 0;
    const boxPrice = roundPrice(unitPrice * factor, document.getElementById("formPriceRounding")?.value);
    document.getElementById("formBoxPrice").value = boxPrice;
    const cost = Number(document.getElementById("formCostPrice")?.value) || 0;
    updateTierProfitBadge("boxProfitBadge", cost * factor, boxPrice);
  }
}

function onTierModeChanged(tierKey) {
  recalculateTier(tierKey);
}

function onTierRateChanged(tierKey) {
  recalculateTier(tierKey);
}

function onTierPriceDirectChanged(tierKey) {
  // If user directly types into price input, update profit badge
  const cost = Number(document.getElementById("formCostPrice")?.value) || 0;
  const factor = Number(document.getElementById("formConversionFactor")?.value) || 1;
  const rounding = document.getElementById("formPriceRounding")?.value || "NONE";

  if (tierKey === "retail") {
    const modeEl = document.getElementById("formRetailPricingType");
    if (modeEl && modeEl.value !== "MANUAL") modeEl.value = "MANUAL";
    const price = Number(document.getElementById("formSalePrice").value) || 0;
    updateTierProfitBadge("retailProfitBadge", cost, price);
    onBoxFactorChanged();
  } else if (tierKey === "demiWholesale") {
    const modeEl = document.getElementById("formDemiWholesalePricingType");
    if (modeEl && modeEl.value !== "MANUAL") modeEl.value = "MANUAL";
    const price = Number(document.getElementById("formDemiWholesalePrice").value) || 0;
    updateTierProfitBadge("demiWholesaleProfitBadge", cost, price);
  } else if (tierKey === "wholesale") {
    const modeEl = document.getElementById("formWholesalePricingType");
    if (modeEl && modeEl.value !== "MANUAL") modeEl.value = "MANUAL";
    const price = Number(document.getElementById("formWholesalePrice").value) || 0;
    updateTierProfitBadge("wholesaleProfitBadge", cost, price);
  } else if (tierKey === "superWholesale") {
    const modeEl = document.getElementById("formSuperWholesalePricingType");
    if (modeEl && modeEl.value !== "MANUAL") modeEl.value = "MANUAL";
    const price = Number(document.getElementById("formSuperWholesalePrice").value) || 0;
    updateTierProfitBadge("superWholesaleProfitBadge", cost, price);
  } else if (tierKey === "box") {
    const modeEl = document.getElementById("formBoxPricingType");
    if (modeEl && modeEl.value !== "MANUAL") modeEl.value = "MANUAL";
    const price = Number(document.getElementById("formBoxPrice").value) || 0;
    updateTierProfitBadge("boxProfitBadge", cost * factor, price);
  }
}

function recalculateTier(tierKey) {
  const cost = Number(document.getElementById("formCostPrice")?.value) || 0;
  const factor = Number(document.getElementById("formConversionFactor")?.value) || 1;
  const rounding = document.getElementById("formPriceRounding")?.value || "NONE";

  if (tierKey === "retail") {
    const mode = document.getElementById("formRetailPricingType").value;
    const rate = Number(document.getElementById("formRetailMarginRate").value) || 0;
    if (mode !== "MANUAL") {
      const p = calculateTierPrice(cost, mode, rate, rounding);
      if (p !== null) document.getElementById("formSalePrice").value = p;
    }
    const curP = Number(document.getElementById("formSalePrice").value) || 0;
    updateTierProfitBadge("retailProfitBadge", cost, curP);
    onBoxFactorChanged();
  } else if (tierKey === "demiWholesale") {
    const mode = document.getElementById("formDemiWholesalePricingType").value;
    const rate = Number(document.getElementById("formDemiWholesaleMarginRate").value) || 0;
    if (mode !== "MANUAL") {
      const p = calculateTierPrice(cost, mode, rate, rounding);
      if (p !== null) document.getElementById("formDemiWholesalePrice").value = p;
    }
    const curP = Number(document.getElementById("formDemiWholesalePrice").value) || 0;
    updateTierProfitBadge("demiWholesaleProfitBadge", cost, curP);
  } else if (tierKey === "wholesale") {
    const mode = document.getElementById("formWholesalePricingType").value;
    const rate = Number(document.getElementById("formWholesaleMarginRate").value) || 0;
    if (mode !== "MANUAL") {
      const p = calculateTierPrice(cost, mode, rate, rounding);
      if (p !== null) document.getElementById("formWholesalePrice").value = p;
    }
    const curP = Number(document.getElementById("formWholesalePrice").value) || 0;
    updateTierProfitBadge("wholesaleProfitBadge", cost, curP);
  } else if (tierKey === "superWholesale") {
    const mode = document.getElementById("formSuperWholesalePricingType").value;
    const rate = Number(document.getElementById("formSuperWholesaleMarginRate").value) || 0;
    if (mode !== "MANUAL") {
      const p = calculateTierPrice(cost, mode, rate, rounding);
      if (p !== null) document.getElementById("formSuperWholesalePrice").value = p;
    }
    const curP = Number(document.getElementById("formSuperWholesalePrice").value) || 0;
    updateTierProfitBadge("superWholesaleProfitBadge", cost, curP);
  } else if (tierKey === "box") {
    const mode = document.getElementById("formBoxPricingType").value;
    const boxCost = cost * factor;
    if (mode === "AUTO_PIECES") {
      onBoxFactorChanged();
    } else if (mode !== "MANUAL") {
      const rate = Number(document.getElementById("formBoxMarginRate").value) || 0;
      const p = calculateTierPrice(boxCost, mode, rate, rounding);
      if (p !== null) document.getElementById("formBoxPrice").value = p;
    }
    const curP = Number(document.getElementById("formBoxPrice").value) || 0;
    updateTierProfitBadge("boxProfitBadge", boxCost, curP);
  }
}

function recalculateAllTiers() {
  recalculateTier("retail");
  recalculateTier("demiWholesale");
  recalculateTier("wholesale");
  recalculateTier("superWholesale");
  recalculateTier("box");
}

// ----------------------------------------------------------
// Product Modal Tabs & Open/Close & Submit
// ----------------------------------------------------------

function switchProductModalTab(tabName) {
  if (!tabName) tabName = "basic";
  const backdrop = document.getElementById("modalBackdrop");
  if (!backdrop) return;
  backdrop.querySelectorAll(".tabs .tab[data-tab]").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
  });
  backdrop.querySelectorAll(".tab-panel[data-panel]").forEach(panel => {
    panel.classList.toggle("active", panel.getAttribute("data-panel") === tabName);
  });
}

function openCreateModal() {
  EDITING_PRODUCT_ID = null;
  ORIGINAL_PRODUCT_DATA = null;
  document.getElementById("modalTitle").textContent = "Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯";
  document.getElementById("productForm").reset();
  switchProductModalTab("basic");
  document.getElementById("formActive").checked = true;
  document.getElementById("formTrackStock").checked = true;
  document.getElementById("formCostPrice").value = "0";
  document.getElementById("formMinProfitMarginRate").value = "5";
  document.getElementById("formSalePrice").value = "0";
  document.getElementById("formDemiWholesalePrice").value = "0";
  document.getElementById("formWholesalePrice").value = "0";
  document.getElementById("formSuperWholesalePrice").value = "0";
  document.getElementById("formBoxPrice").value = "0";
  document.getElementById("formTaxRate").value = "0";
  document.getElementById("formMinStock").value = "0";
  document.getElementById("formConversionFactor").value = "1";

  fillAllSelects();

  const defWh = WAREHOUSES.find(w => w.isDefault) || WAREHOUSES[0];
  if (defWh && document.getElementById("formWarehouse")) {
    document.getElementById("formWarehouse").value = defWh.id;
  }

  recalculateAllTiers();
  showModal();
}

function openEditModal(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  EDITING_PRODUCT_ID = id;
  ORIGINAL_PRODUCT_DATA = JSON.parse(JSON.stringify(p));

  document.getElementById("modalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ù…Ù†ØªØ¬ #" + id;
  document.getElementById("formSku").value = p.sku || "";
  document.getElementById("formBarcode").value = p.barcode || "";
  document.getElementById("formName").value = p.name || "";
  document.getElementById("formNameAr").value = p.nameAr || "";
  document.getElementById("formDescription").value = p.description || "";
  document.getElementById("formCostPrice").value = p.costPrice ?? 0;
  document.getElementById("formMinProfitMarginRate").value = p.minProfitMarginRate ?? 5;

  document.getElementById("formRetailPricingType").value = p.retailPricingType || "MANUAL";
  document.getElementById("formRetailMarginRate").value = p.retailMarginRate ?? 20;
  document.getElementById("formSalePrice").value = p.salePrice ?? 0;

  document.getElementById("formDemiWholesalePricingType").value = p.demiWholesalePricingType || "MANUAL";
  document.getElementById("formDemiWholesaleMarginRate").value = p.demiWholesaleMarginRate ?? 15;
  document.getElementById("formDemiWholesalePrice").value = p.demiWholesalePrice ?? 0;

  document.getElementById("formWholesalePricingType").value = p.wholesalePricingType || "MANUAL";
  document.getElementById("formWholesaleMarginRate").value = p.wholesaleMarginRate ?? 10;
  document.getElementById("formWholesalePrice").value = p.wholesalePrice ?? 0;

  document.getElementById("formSuperWholesalePricingType").value = p.superWholesalePricingType || "MANUAL";
  document.getElementById("formSuperWholesaleMarginRate").value = p.superWholesaleMarginRate ?? 7;
  document.getElementById("formSuperWholesalePrice").value = p.superWholesalePrice ?? 0;

  document.getElementById("formBoxPricingType").value = p.boxPricingType || "AUTO_PIECES";
  document.getElementById("formBoxMarginRate").value = p.boxMarginRate ?? 15;
  document.getElementById("formBoxPrice").value = p.boxPrice ?? 0;

  document.getElementById("formTaxRate").value = p.taxRate ?? 0;
  document.getElementById("formTrackStock").checked = !!p.trackStock;
  document.getElementById("formMinStock").value = p.minStock ?? 0;
  if (document.getElementById("formIsbn")) document.getElementById("formIsbn").value = p.isbn || "";
  if (document.getElementById("formAuthor")) document.getElementById("formAuthor").value = p.author || "";
  if (document.getElementById("formPublisher")) document.getElementById("formPublisher").value = p.publisher || "";
  if (document.getElementById("formLanguage")) document.getElementById("formLanguage").value = p.language || "";
  if (document.getElementById("formPages")) document.getElementById("formPages").value = p.pages ?? "";
  if (document.getElementById("formPublicationYear")) document.getElementById("formPublicationYear").value = p.publicationYear ?? "";
  document.getElementById("formImageUrl").value = p.imageUrl || "";
  document.getElementById("formActive").checked = !!p.active;
  document.getElementById("formConversionFactor").value = p.conversionFactor || 1;

  fillAllSelects();
  if (p.categoryId) document.getElementById("formCategory").value = p.categoryId;
  if (p.brandId) document.getElementById("formBrand").value = p.brandId;
  if (p.unitId) document.getElementById("formUnit").value = p.unitId;
  if (p.warehouseId) document.getElementById("formWarehouse").value = p.warehouseId;

  recalculateAllTiers();
  switchProductModalTab("basic");
  showModal();
}

function showModal() { document.getElementById("modalBackdrop").classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();

  const newCost = Number(document.getElementById("formCostPrice").value) || 0;

  // Check if cost price changed on an existing product
  if (EDITING_PRODUCT_ID && ORIGINAL_PRODUCT_DATA && ORIGINAL_PRODUCT_DATA.costPrice !== undefined) {
    const oldCost = Number(ORIGINAL_PRODUCT_DATA.costPrice) || 0;
    if (Math.abs(newCost - oldCost) > 0.01) {
      // Prompt price comparison dialog before final saving
      promptCostPriceChangeConfirmation({
        productName: document.getElementById("formName").value,
        oldCost: oldCost,
        newCost: newCost,
        tiers: [
          { name: "Ø³Ø¹Ø± Ø§Ù„Ù‚Ø·Ø¹Ø© (DÃ©tail)", mode: document.getElementById("formRetailPricingType").value, rate: Number(document.getElementById("formRetailMarginRate").value), currentPrice: Number(ORIGINAL_PRODUCT_DATA.salePrice) || 0, inputId: "formSalePrice" },
          { name: "Ù†ØµÙ Ø§Ù„Ø¬Ù…Ù„Ø© (Demi-gros)", mode: document.getElementById("formDemiWholesalePricingType").value, rate: Number(document.getElementById("formDemiWholesaleMarginRate").value), currentPrice: Number(ORIGINAL_PRODUCT_DATA.demiWholesalePrice) || 0, inputId: "formDemiWholesalePrice" },
          { name: "Ø§Ù„Ø¬Ù…Ù„Ø© (Gros)", mode: document.getElementById("formWholesalePricingType").value, rate: Number(document.getElementById("formWholesaleMarginRate").value), currentPrice: Number(ORIGINAL_PRODUCT_DATA.wholesalePrice) || 0, inputId: "formWholesalePrice" },
          { name: "Ø§Ù„Ø¬Ù…Ù„Ø© Ø§Ù„ÙƒØ¨Ø±Ù‰ (Super gros)", mode: document.getElementById("formSuperWholesalePricingType").value, rate: Number(document.getElementById("formSuperWholesaleMarginRate").value), currentPrice: Number(ORIGINAL_PRODUCT_DATA.superWholesalePrice) || 0, inputId: "formSuperWholesalePrice" },
          { name: "Ø§Ù„Ø¨ÙˆÙƒØ³ (Box)", mode: document.getElementById("formBoxPricingType").value, rate: Number(document.getElementById("formBoxMarginRate").value), currentPrice: Number(ORIGINAL_PRODUCT_DATA.boxPrice) || 0, inputId: "formBoxPrice", isBox: true }
        ],
        roundingRule: document.getElementById("formPriceRounding")?.value || "NONE",
        onConfirm: async (choice, updatedPrices) => {
          if (choice === "ACCEPT" && updatedPrices) {
            if (updatedPrices.formSalePrice) document.getElementById("formSalePrice").value = updatedPrices.formSalePrice;
            if (updatedPrices.formDemiWholesalePrice) document.getElementById("formDemiWholesalePrice").value = updatedPrices.formDemiWholesalePrice;
            if (updatedPrices.formWholesalePrice) document.getElementById("formWholesalePrice").value = updatedPrices.formWholesalePrice;
            if (updatedPrices.formSuperWholesalePrice) document.getElementById("formSuperWholesalePrice").value = updatedPrices.formSuperWholesalePrice;
            if (updatedPrices.formBoxPrice) document.getElementById("formBoxPrice").value = updatedPrices.formBoxPrice;
          }
          await executeSaveProduct();
        }
      });
      return;
    }
  }

  await executeSaveProduct();
}

async function executeSaveProduct() {
  const payload = {
    sku: document.getElementById("formSku").value.trim(),
    barcode: document.getElementById("formBarcode").value.trim() || null,
    name: document.getElementById("formName").value.trim(),
    nameAr: document.getElementById("formNameAr").value.trim() || null,
    description: document.getElementById("formDescription").value.trim() || null,
    categoryId: document.getElementById("formCategory").value ? Number(document.getElementById("formCategory").value) : null,
    brandId: document.getElementById("formBrand").value ? Number(document.getElementById("formBrand").value) : null,
    unitId: document.getElementById("formUnit").value ? Number(document.getElementById("formUnit").value) : null,
    warehouseId: document.getElementById("formWarehouse")?.value ? Number(document.getElementById("formWarehouse").value) : null,
    conversionFactor: Number(document.getElementById("formConversionFactor").value) || 1,

    costPrice: Number(document.getElementById("formCostPrice").value) || 0,
    salePrice: Number(document.getElementById("formSalePrice").value) || 0,
    demiWholesalePrice: Number(document.getElementById("formDemiWholesalePrice").value) || 0,
    wholesalePrice: Number(document.getElementById("formWholesalePrice").value) || 0,
    superWholesalePrice: Number(document.getElementById("formSuperWholesalePrice").value) || 0,
    boxPrice: Number(document.getElementById("formBoxPrice").value) || 0,

    retailPricingType: document.getElementById("formRetailPricingType").value,
    retailMarginRate: Number(document.getElementById("formRetailMarginRate").value) || 0,
    demiWholesalePricingType: document.getElementById("formDemiWholesalePricingType").value,
    demiWholesaleMarginRate: Number(document.getElementById("formDemiWholesaleMarginRate").value) || 0,
    wholesalePricingType: document.getElementById("formWholesalePricingType").value,
    wholesaleMarginRate: Number(document.getElementById("formWholesaleMarginRate").value) || 0,
    superWholesalePricingType: document.getElementById("formSuperWholesalePricingType").value,
    superWholesaleMarginRate: Number(document.getElementById("formSuperWholesaleMarginRate").value) || 0,
    boxPricingType: document.getElementById("formBoxPricingType").value,
    boxMarginRate: Number(document.getElementById("formBoxMarginRate").value) || 0,
    minProfitMarginRate: Number(document.getElementById("formMinProfitMarginRate").value) || 0,

    taxRate: Number(document.getElementById("formTaxRate").value) || 0,
    trackStock: document.getElementById("formTrackStock").checked,
    minStock: Number(document.getElementById("formMinStock").value) || 0,
    isbn: document.getElementById("formIsbn")?.value.trim() || (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.isbn : null),
    author: document.getElementById("formAuthor")?.value.trim() || (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.author : null),
    publisher: document.getElementById("formPublisher")?.value.trim() || (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.publisher : null),
    language: document.getElementById("formLanguage")?.value.trim() || (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.language : null),
    pages: document.getElementById("formPages")?.value ? Number(document.getElementById("formPages").value) : (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.pages : null),
    publicationYear: document.getElementById("formPublicationYear")?.value ? Number(document.getElementById("formPublicationYear").value) : (ORIGINAL_PRODUCT_DATA ? ORIGINAL_PRODUCT_DATA.publicationYear : null),
    imageUrl: document.getElementById("formImageUrl").value.trim() || null,
    active: document.getElementById("formActive").checked
  };

  try {
    if (EDITING_PRODUCT_ID) {
      await Api.put("/api/products/" + EDITING_PRODUCT_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ù†ØªØ¬ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªÙˆØ«ÙŠÙ‚ ØªØ§Ø±ÙŠØ® Ø§Ù„Ø£Ø³Ø¹Ø§Ø±", "success");
    } else {
      await Api.post("/api/products", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù…Ù†ØªØ¬ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    hideModal();
    await loadProducts();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function handleDeleteProduct(id) {
  if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ù…Ù†ØªØ¬ØŸ")) return;
  try {
    await Api.del("/api/products/" + id);
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ù…Ù†ØªØ¬", "success");
    await loadProducts();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

function printProductLabel(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (p) printLabels([p], { perRow: 2 });
}

// ==========================================================
// 4. COST PRICE CHANGE CONFIRMATION MODAL LOGIC
// ==========================================================

function onProposedPriceManuallyChanged(inputId, val, effCost, currentPrice) {
  const num = Number(val) || 0;
  if (!window.__proposedPriceChanges) window.__proposedPriceChanges = {};
  window.__proposedPriceChanges[inputId] = num;

  const row = document.querySelector(`input[data-tier-input="${inputId}"]`)?.closest("tr");
  if (!row) return;
  const priceDiff = num - currentPrice;
  const profit = num - effCost;
  const marginPct = num > 0 ? (profit / num * 100) : 0;

  const diffTd = row.cells[3];
  const profitTd = row.cells[4];
  const statusTd = row.cells[5];

  if (diffTd) {
    diffTd.style.color = priceDiff > 0 ? '#16a34a' : (priceDiff < 0 ? '#dc2626' : 'var(--text-muted)');
    diffTd.style.fontWeight = '700';
    diffTd.textContent = (priceDiff > 0 ? '+' : '') + formatCurrency(priceDiff);
  }
  if (profitTd) {
    profitTd.textContent = `${formatCurrency(profit)} (${marginPct.toFixed(1)}%)`;
  }
  if (statusTd) {
    if (profit < 0) statusTd.innerHTML = '<span class="badge badge-danger">â›” Ø¨ÙŠØ¹ Ø¨Ø®Ø³Ø§Ø±Ø©!</span>';
    else if (marginPct < 5) statusTd.innerHTML = '<span class="badge badge-warning">âš ï¸ Ù‡Ø§Ù…Ø´ Ù…Ù†Ø®ÙØ¶</span>';
    else statusTd.innerHTML = '<span class="badge badge-success">Ø±Ø¨Ø­ Ù…Ø³ØªÙ‚Ø±</span>';
  }
}

function promptCostPriceChangeConfirmation({ productName, oldCost, newCost, tiers, roundingRule, onConfirm }) {
  const modal = document.getElementById("priceChangeConfirmModal");
  const noticeBox = document.getElementById("priceChangeNoticeBox");
  const tbody = document.getElementById("priceChangeTableBody");
  if (!modal || !noticeBox || !tbody) return;

  const diff = newCost - oldCost;
  const diffSign = diff > 0 ? "+" : "";

  noticeBox.innerHTML = `
    <strong>Ø§Ù„Ù…Ù†ØªØ¬: ${escapeHtml(productName)}</strong><br>
    ØªØºÙŠØ± Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ Ø§Ù„Ù…Ø±Ø¬Ø¹ÙŠ Ù…Ù†: <strong>${formatCurrency(oldCost)}</strong> Ø¥Ù„Ù‰ <strong>${formatCurrency(newCost)}</strong>
    (Ø§Ù„ÙØ§Ø±Ù‚: <span style="font-weight:700; color:${diff > 0 ? '#dc2626' : '#16a34a'};">${diffSign}${formatCurrency(diff)}</span>).
    ÙÙŠÙ…Ø§ ÙŠÙ„ÙŠ Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ù…Ù‚ØªØ±Ø­Ø© ÙˆÙÙ‚ Ù†Ø³Ø¨ Ø§Ù„Ù‡Ø§Ù…Ø´ ÙˆÙ‚ÙˆØ§Ø¹Ø¯ Ø§Ù„ØªÙ‚Ø±ÙŠØ¨:
  `;

  const proposedValues = {};
  const rows = tiers.map(t => {
    let proposed = t.currentPrice;
    let autoCalculated = false;

    if (t.mode === "AUTO_PIECES" && t.isBox) {
      const unitP = proposedValues["formSalePrice"] || t.currentPrice;
      const factor = Number(document.getElementById("formConversionFactor")?.value) || 1;
      proposed = roundPrice(unitP * factor, roundingRule);
      autoCalculated = true;
    } else if (t.mode === "MARKUP" || t.mode === "MARGIN") {
      const calcCost = t.isBox ? (newCost * (Number(document.getElementById("formConversionFactor")?.value) || 1)) : newCost;
      proposed = calculateTierPrice(calcCost, t.mode, t.rate, roundingRule) || t.currentPrice;
      autoCalculated = true;
    }

    if (t.inputId) proposedValues[t.inputId] = proposed;

    const priceDiff = proposed - t.currentPrice;
    const effCost = t.isBox ? (newCost * (Number(document.getElementById("formConversionFactor")?.value) || 1)) : newCost;
    const profit = proposed - effCost;
    const marginPct = proposed > 0 ? (profit / proposed * 100) : 0;

    let statusHtml = '<span class="badge badge-success">Ø±Ø¨Ø­ Ù…Ø³ØªÙ‚Ø±</span>';
    if (profit < 0) {
      statusHtml = '<span class="badge badge-danger">â›” Ø¨ÙŠØ¹ Ø¨Ø®Ø³Ø§Ø±Ø©!</span>';
    } else if (marginPct < 5) {
      statusHtml = '<span class="badge badge-warning">âš ï¸ Ù‡Ø§Ù…Ø´ Ù…Ù†Ø®ÙØ¶</span>';
    }

    return `
      <tr>
        <td style="text-align:right;"><strong>${t.name}</strong> <small class="text-muted">(${t.mode === 'MANUAL' ? 'ÙŠØ¯ÙˆÙŠ' : (t.mode === 'MARKUP' ? 'Ø²ÙŠØ§Ø¯Ø© +' + t.rate + '%' : 'Ù‡Ø§Ù…Ø´ ' + t.rate + '%')})</small></td>
        <td>${formatCurrency(t.currentPrice)}</td>
        <td style="width:130px;">
          <input type="number" step="0.01" class="form-control" style="font-weight:700; color:var(--primary); text-align:center; padding:4px;"
                 value="${proposed}" data-tier-input="${t.inputId}"
                 oninput="onProposedPriceManuallyChanged('${t.inputId}', this.value, ${effCost}, ${t.currentPrice})">
        </td>
        <td style="color:${priceDiff > 0 ? '#16a34a' : (priceDiff < 0 ? '#dc2626' : 'var(--text-muted)')}; font-weight:700;">
          ${priceDiff > 0 ? '+' : ''}${formatCurrency(priceDiff)}
        </td>
        <td>${formatCurrency(profit)} (${marginPct.toFixed(1)}%)</td>
        <td>${statusHtml}</td>
      </tr>
    `;
  }).join("");

  tbody.innerHTML = rows;
  PENDING_PRICE_CHANGE_CALLBACK = onConfirm;
  window.__proposedPriceChanges = proposedValues;

  modal.classList.remove("hidden");
}

function resolvePriceChangeChoice(choice) {
  if (choice === "MANUAL") {
    toast("ÙŠÙ…ÙƒÙ†Ùƒ ØªØ¹Ø¯ÙŠÙ„ Ø£ÙŠ Ø³Ø¹Ø± ÙÙŠ Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø¬Ø¯ÙˆÙ„ Ø£Ø¹Ù„Ø§Ù‡ Ù…Ø¨Ø§Ø´Ø±Ø©ØŒ Ø«Ù… Ø§Ù„Ù†Ù‚Ø± Ø¹Ù„Ù‰ Â«Ø§Ø¹ØªÙ…Ø§Ø¯ Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©Â»", "info");
    const firstInput = document.querySelector("#priceChangeTableBody input");
    if (firstInput) { firstInput.focus(); firstInput.select(); }
    return;
  }

  closePriceChangeModal();
  if (typeof PENDING_PRICE_CHANGE_CALLBACK === "function") {
    PENDING_PRICE_CHANGE_CALLBACK(choice, window.__proposedPriceChanges);
    PENDING_PRICE_CHANGE_CALLBACK = null;
  }
}

function closePriceChangeModal() {
  const m = document.getElementById("priceChangeConfirmModal");
  if (m) m.classList.add("hidden");
}

// ==========================================================
// 5. SECTION 2: NEW PURCHASE INVOICE & QUICK ADD MODAL
// ==========================================================

function initNewPurchaseForm() {
  const dateEl = document.getElementById("poOrderDate");
  if (dateEl && !dateEl.value) {
    dateEl.value = new Date().toISOString().slice(0, 10);
  }
  const invEl = document.getElementById("poInvoiceNumber");
  if (invEl && !invEl.value) {
    invEl.value = "FAC-SUP-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.floor(Math.random() * 900 + 100);
  }
  fillAllSelects();
  renderPurchaseLines();
}

function addProductToPurchase(productId, customCost = null) {
  const p = PRODUCTS.find(x => x.id === productId);
  if (!p) return;

  const cost = customCost !== null ? Number(customCost) : Number(p.costPrice || 0);
  const existing = PURCHASE_LINES.find(l => l.productId === p.id);

  if (existing) {
    existing.quantityOrdered += 1;
    if (customCost !== null) existing.unitCost = cost;
  } else {
    PURCHASE_LINES.push({
      productId: p.id,
      productName: p.name,
      productSku: p.sku || "",
      productBarcode: p.barcode || "",
      quantityOrdered: 1,
      unitCost: cost,
      referenceCostPrice: Number(p.costPrice || 0),
      discount: 0,
      taxRate: Number(p.taxRate || 0)
    });
  }

  renderPurchaseLines();
  toast(`ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© "${p.name}" Ø¥Ù„Ù‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø©`, "success");
}

function addSelectedPurchaseProduct() {
  const sel = document.getElementById("purchaseProductSelect");
  const pid = Number(sel.value);
  if (!pid) {
    toast("Ø§Ø®ØªØ± Ù…Ù†ØªØ¬Ù‹Ø§ Ø£ÙˆÙ„Ø§Ù‹", "warning");
    return;
  }
  addProductToPurchase(pid);
  sel.value = "";
}

function handlePurchaseBarcodeKey(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    const code = e.target.value.trim();
    if (!code) return;
    const p = PRODUCTS.find(x => x.barcode === code || x.sku === code.toUpperCase());
    if (p) {
      addProductToPurchase(p.id);
      e.target.value = "";
    } else {
      toast(`Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ù…Ù†ØªØ¬ Ø¨Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯: ${code}. ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø²Ø± "+ Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯" Ù„Ø¥Ù†Ø´Ø§Ø¦Ù‡ ÙÙˆØ±Ù‹Ø§!`, "warning");
    }
  }
}

function updatePurchaseLine(index, field, value) {
  if (!PURCHASE_LINES[index]) return;
  const numVal = parseFloat(value);
  PURCHASE_LINES[index][field] = isNaN(numVal) ? 0 : numVal;

  const l = PURCHASE_LINES[index];
  const base = (l.quantityOrdered || 0) * (l.unitCost || 0) - (l.discount || 0);
  const lineTot = base + base * ((l.taxRate || 0) / 100);

  const totalEl = document.getElementById("purchaseLineTotal_" + index);
  if (totalEl) {
    totalEl.textContent = formatCurrency(lineTot);
  }
  renderPurchaseTotals();
}

function removePurchaseLine(index) {
  PURCHASE_LINES.splice(index, 1);
  renderPurchaseLines();
}

function clearPurchaseForm() {
  if (PURCHASE_LINES.length && !confirm("Ø¥ÙØ±Ø§Øº Ø¬Ù…ÙŠØ¹ Ø£Ø³Ø·Ø± Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø­Ø§Ù„ÙŠØ©ØŸ")) return;
  PURCHASE_LINES = [];
  document.getElementById("poDiscountAmount").value = "0";
  document.getElementById("poPaidAmount").value = "0";
  document.getElementById("poNotes").value = "";
  renderPurchaseLines();
}

function renderPurchaseLines() {
  const container = document.getElementById("purchaseLinesArea");
  if (!container) return;

  if (!PURCHASE_LINES.length) {
    container.innerHTML = `
      <div class="empty-state" style="padding:24px; text-align:center;">
        ðŸ“¦ Ù„Ù… ØªØªÙ… Ø¥Ø¶Ø§ÙØ© Ø£ÙŠ Ù…Ù†ØªØ¬Ø§Øª Ø¥Ù„Ù‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø¨Ø¹Ø¯.<br>
        <small class="text-muted">Ø§Ù…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ØŒ Ø§Ø®ØªØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©ØŒ Ø£Ùˆ Ø§Ø¶ØºØ· "+ Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯" Ù„Ø¥Ù†Ø´Ø§Ø¡ ÙˆØ¥Ø¯Ø±Ø§Ø¬ Ù…Ø§Ø¯Ø© Ø¬Ø¯ÙŠØ¯Ø© ÙÙˆØ±Ù‹Ø§.</small>
      </div>`;
    renderPurchaseTotals();
    return;
  }

  const rows = PURCHASE_LINES.map((l, i) => {
    const isPriceChanged = l.referenceCostPrice > 0 && Math.abs(l.unitCost - l.referenceCostPrice) > 0.01;
    const base = l.quantityOrdered * l.unitCost - (l.discount || 0);
    const lineTot = base + base * ((l.taxRate || 0) / 100);

    return `
      <tr>
        <td>${i + 1}</td>
        <td>
          <strong>${escapeHtml(l.productName)}</strong>
          ${l.productBarcode ? `<br><small class="text-muted font-mono">${escapeHtml(l.productBarcode)}</small>` : ""}
          ${isPriceChanged ? `<br><span class="badge badge-warning" style="font-size:10px;">Ø§Ù„Ø³Ø¹Ø± Ø§Ù„Ù…Ø±Ø¬Ø¹ÙŠ: ${formatCurrency(l.referenceCostPrice)}</span>` : ""}
        </td>
        <td>
          <input type="number" step="0.001" min="0.001" value="${l.quantityOrdered}" class="form-control"
                 style="width:85px; padding:4px; text-align:center;" oninput="updatePurchaseLine(${i}, 'quantityOrdered', this.value)">
        </td>
        <td>
          <input type="number" step="0.01" min="0" value="${l.unitCost}" class="form-control"
                 style="width:105px; padding:4px; font-weight:700; color:#0f172a;" oninput="updatePurchaseLine(${i}, 'unitCost', this.value)">
        </td>
        <td>
          <input type="number" step="0.01" min="0" value="${l.discount || 0}" class="form-control"
                 style="width:80px; padding:4px;" oninput="updatePurchaseLine(${i}, 'discount', this.value)">
        </td>
        <td>
          <input type="number" step="0.1" min="0" value="${l.taxRate || 0}" class="form-control"
                 style="width:70px; padding:4px;" oninput="updatePurchaseLine(${i}, 'taxRate', this.value)">
        </td>
        <td id="purchaseLineTotal_${i}" style="font-weight:700; color:var(--primary);">${formatCurrency(lineTot)}</td>
        <td>
          <button type="button" class="btn btn-close" onclick="removePurchaseLine(${i})" title="Ø¥Ø²Ø§Ù„Ø©">Ã—</button>
        </td>
      </tr>
    `;
  }).join("");

  container.innerHTML = `
    <div class="table-wrapper" style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th style="width:30px;">#</th>
            <th>Ø§Ù„Ù…Ù†ØªØ¬</th>
            <th style="width:90px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
            <th style="width:110px;">Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ Ø§Ù„ÙØ¹Ù„ÙŠ</th>
            <th style="width:85px;">Ø§Ù„Ø®ØµÙ…</th>
            <th style="width:75px;">Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© %</th>
            <th style="width:110px;">Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th>
            <th style="width:40px;"></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  renderPurchaseTotals();
}

function renderPurchaseTotals() {
  let subtotal = 0;
  let taxTotal = 0;

  PURCHASE_LINES.forEach(l => {
    const base = l.quantityOrdered * l.unitCost - (l.discount || 0);
    subtotal += base;
    taxTotal += base * ((l.taxRate || 0) / 100);
  });

  const discount = Number(document.getElementById("poDiscountAmount")?.value) || 0;
  const grandTotal = Math.max(0, subtotal + taxTotal - discount);

  const subtotalEl = document.getElementById("poSubtotalPreview");
  const taxEl = document.getElementById("poTaxPreview");
  const totalEl = document.getElementById("poGrandTotalPreview");
  const paidInput = document.getElementById("poPaidAmount");
  const debtEl = document.getElementById("poRemainingDebtPreview");

  if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
  if (taxEl) taxEl.textContent = formatCurrency(taxTotal);
  if (totalEl) totalEl.textContent = formatCurrency(grandTotal);

  const paid = Number(paidInput?.value) || 0;
  const debt = Math.max(0, grandTotal - paid);
  if (debtEl) {
    debtEl.textContent = formatCurrency(debt);
    debtEl.style.color = debt > 0 ? "var(--danger)" : "var(--success)";
  }
}

function onPurchasePaidChanged() {
  renderPurchaseTotals();
}

// ----------------------------------------------------------
// Quick Add Product Modal Flow (+ Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯)
// ----------------------------------------------------------

function openQuickProductModal() {
  document.getElementById("quickProductForm").reset();
  fillAllSelects();

  const defWh = WAREHOUSES.find(w => w.isDefault) || WAREHOUSES[0];
  if (defWh && document.getElementById("qpWarehouse")) {
    document.getElementById("qpWarehouse").value = defWh.id;
  }
  document.getElementById("qpConversionFactor").value = "1";
  document.getElementById("qpCostPrice").value = "0";
  document.getElementById("qpSalePrice").value = "0";
  document.getElementById("qpDemiWholesalePrice").value = "0";
  document.getElementById("qpWholesalePrice").value = "0";
  document.getElementById("qpSuperWholesalePrice").value = "0";
  document.getElementById("qpBoxPrice").value = "0";

  document.getElementById("quickProductModal").classList.remove("hidden");
  setTimeout(() => document.getElementById("qpName").focus(), 100);
}

function closeQuickProductModal() {
  document.getElementById("quickProductModal").classList.add("hidden");
}

function generateQuickBarcode() {
  const code = "613" + Math.floor(100000000 + Math.random() * 900000000);
  document.getElementById("qpBarcode").value = code;
}

function calcQuickPrices() {
  const cost = Number(document.getElementById("qpCostPrice")?.value) || 0;
  const mode = document.getElementById("qpPricingMode")?.value || "MARKUP_STANDARD";
  const factor = Number(document.getElementById("qpConversionFactor")?.value) || 1;
  const rounding = document.getElementById("qpRoundingRule")?.value || "10";

  if (mode === "MANUAL") {
    return;
  }

  let retail = cost;
  let demi = cost;
  let wholesale = cost;
  let superWholesale = cost;

  if (mode === "MARKUP_STANDARD") {
    retail = cost * 1.20;
    demi = cost * 1.15;
    wholesale = cost * 1.10;
    superWholesale = cost * 1.07;
  } else if (mode === "MARKUP_HIGH") {
    retail = cost * 1.30;
    demi = cost * 1.25;
    wholesale = cost * 1.18;
    superWholesale = cost * 1.12;
  } else if (mode === "MARGIN_20") {
    retail = cost / 0.80;
    demi = cost / 0.85;
    wholesale = cost / 0.90;
    superWholesale = cost / 0.93;
  }

  retail = roundPrice(retail, rounding);
  demi = roundPrice(demi, rounding);
  wholesale = roundPrice(wholesale, rounding);
  superWholesale = roundPrice(superWholesale, rounding);
  const box = roundPrice(retail * factor, rounding);

  if (document.getElementById("qpSalePrice")) document.getElementById("qpSalePrice").value = retail;
  if (document.getElementById("qpDemiWholesalePrice")) document.getElementById("qpDemiWholesalePrice").value = demi;
  if (document.getElementById("qpWholesalePrice")) document.getElementById("qpWholesalePrice").value = wholesale;
  if (document.getElementById("qpSuperWholesalePrice")) document.getElementById("qpSuperWholesalePrice").value = superWholesale;
  if (document.getElementById("qpBoxPrice")) document.getElementById("qpBoxPrice").value = box;
}

async function submitQuickProduct(e) {
  e.preventDefault();

  const name = document.getElementById("qpName").value.trim();
  const categoryId = document.getElementById("qpCategory").value ? Number(document.getElementById("qpCategory").value) : null;
  const brandId = document.getElementById("qpBrand")?.value ? Number(document.getElementById("qpBrand").value) : null;
  const warehouseId = document.getElementById("qpWarehouse").value ? Number(document.getElementById("qpWarehouse").value) : null;
  const unitId = document.getElementById("qpUnit").value ? Number(document.getElementById("qpUnit").value) : null;
  const conversionFactor = Number(document.getElementById("qpConversionFactor").value) || 1;
  const costPrice = Number(document.getElementById("qpCostPrice").value) || 0;
  const barcode = document.getElementById("qpBarcode").value.trim() || null;

  const salePrice = Number(document.getElementById("qpSalePrice").value) || costPrice;
  const demiWholesalePrice = Number(document.getElementById("qpDemiWholesalePrice").value) || roundPrice(costPrice * 1.15, "10");
  const wholesalePrice = Number(document.getElementById("qpWholesalePrice").value) || roundPrice(costPrice * 1.10, "10");
  const superWholesalePrice = Number(document.getElementById("qpSuperWholesalePrice").value) || roundPrice(costPrice * 1.07, "10");
  const boxPrice = Number(document.getElementById("qpBoxPrice").value) || roundPrice(salePrice * conversionFactor, "10");

  // Auto SKU
  // Get a unique SKU from the server (avoids collisions across rapid creations)
    let sku;
    try {
      const resp = await Api.get("/api/products/next-sku?categoryId=" + (categoryId || ""));
      sku = resp.sku;
    } catch (e) {
      // Fallback: timestamp + random suffix (still low collision)
      sku = "PRD-" + Date.now().toString(36).toUpperCase().slice(-6)
                + Math.random().toString(36).toUpperCase().slice(2, 4);
    }

  const payload = {
    sku: sku,
    barcode: barcode,
    name: name,
    nameAr: name,
    categoryId: categoryId,
    brandId: brandId,
    warehouseId: warehouseId,
    unitId: unitId,
    conversionFactor: conversionFactor,
    costPrice: costPrice,
    salePrice: salePrice,
    wholesalePrice: wholesalePrice,
    superWholesalePrice: superWholesalePrice,
    demiWholesalePrice: demiWholesalePrice,
    boxPrice: boxPrice,
    retailPricingType: "MARKUP",
    retailMarginRate: 20,
    wholesalePricingType: "MARKUP",
    wholesaleMarginRate: 10,
    superWholesalePricingType: "MARKUP",
    superWholesaleMarginRate: 7,
    demiWholesalePricingType: "MARKUP",
    demiWholesaleMarginRate: 15,
    boxPricingType: "AUTO_PIECES",
    boxMarginRate: 15,
    minProfitMarginRate: 5,
    taxRate: 0,
    trackStock: true,
    minStock: 0,
    active: true
  };

  try {
    const created = await Api.post("/api/products", payload);
    toast(`ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„Ù…Ù†ØªØ¬ "${created.name}" Ø¨Ù†Ø¬Ø§Ø­ ÙˆØ¥Ø¯Ø±Ø§Ø¬Ù‡ ÙÙŠ Ø§Ù„ÙØ§ØªÙˆØ±Ø©`, "success");

    closeQuickProductModal();

    // Reload products catalog in background
    await loadProducts();

    // Immediately push to active purchase lines with zero data loss
    addProductToPurchase(created.id, costPrice);
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ù†ØªØ¬: " + err.message, "error");
  }
}

// ----------------------------------------------------------
// Submitting Purchase Order (Draft vs Receive & Confirm)
// ----------------------------------------------------------

async function submitPurchaseOrder(isImmediateReceive = false) {
  if (!PURCHASE_LINES.length) {
    toast("Ø£Ø¶Ù Ù…Ù†ØªØ¬Ù‹Ø§ ÙˆØ§Ø­Ø¯Ù‹Ø§ Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ø¥Ù„Ù‰ ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø´Ø±Ø§Ø¡", "warning");
    return;
  }

  const supplierId = Number(document.getElementById("poSupplier")?.value);
  if (!supplierId) {
    toast("ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…ÙˆØ±Ø¯ Ø£ÙˆÙ„Ø§Ù‹", "error");
    document.getElementById("poSupplier")?.focus();
    return;
  }

  const warehouseId = Number(document.getElementById("poWarehouse")?.value) || null;
  const orderDate = document.getElementById("poOrderDate")?.value || null;
  const notes = document.getElementById("poNotes")?.value.trim() || null;
  const discountAmount = Number(document.getElementById("poDiscountAmount")?.value) || 0;
  const paidAmount = Number(document.getElementById("poPaidAmount")?.value) || 0;
  const paymentMethod = document.getElementById("poPaymentMethod")?.value || "CASH";

  // Check if any product has a cost price change
  if (isImmediateReceive) {
    const changedLines = PURCHASE_LINES.filter(l => l.referenceCostPrice > 0 && Math.abs(l.unitCost - l.referenceCostPrice) > 0.01);
    if (changedLines.length > 0) {
      // Pick first changed item to review
      const item = changedLines[0];
      const prod = PRODUCTS.find(x => x.id === item.productId);
      if (prod) {
        promptCostPriceChangeConfirmation({
          productName: prod.name,
          oldCost: item.referenceCostPrice,
          newCost: item.unitCost,
          tiers: [
            { name: "Ø³Ø¹Ø± Ø§Ù„Ù‚Ø·Ø¹Ø© (DÃ©tail)", mode: prod.retailPricingType || "MARKUP", rate: prod.retailMarginRate || 20, currentPrice: Number(prod.salePrice) || 0, inputId: "formSalePrice" },
            { name: "Ù†ØµÙ Ø§Ù„Ø¬Ù…Ù„Ø© (Demi-gros)", mode: prod.demiWholesalePricingType || "MARKUP", rate: prod.demiWholesaleMarginRate || 15, currentPrice: Number(prod.demiWholesalePrice) || 0, inputId: "formDemiWholesalePrice" },
            { name: "Ø§Ù„Ø¬Ù…Ù„Ø© (Gros)", mode: prod.wholesalePricingType || "MARKUP", rate: prod.wholesaleMarginRate || 10, currentPrice: Number(prod.wholesalePrice) || 0, inputId: "formWholesalePrice" },
            { name: "Ø§Ù„Ø¬Ù…Ù„Ø© Ø§Ù„ÙƒØ¨Ø±Ù‰ (Super gros)", mode: prod.superWholesalePricingType || "MARKUP", rate: prod.superWholesaleMarginRate || 5, currentPrice: Number(prod.superWholesalePrice) || 0, inputId: "formSuperWholesalePrice" },
            { name: "Ø§Ù„Ø¨ÙˆÙƒØ³ (Box)", mode: prod.boxPricingType || "AUTO_PIECES", rate: prod.boxMarginRate || 15, currentPrice: Number(prod.boxPrice) || 0, inputId: "formBoxPrice", isBox: true }
          ],
          roundingRule: "10",
          onConfirm: async (choice, updatedPrices) => {
            if (choice === "CANCEL") {
              toast("ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø¹Ù…Ù„ÙŠØ© Ø§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯ Ø¨Ù†Ø§Ø¡Ù‹ Ø¹Ù„Ù‰ Ø·Ù„Ø¨Ùƒ", "info");
              return;
            }
            if (choice === "ACCEPT" && updatedPrices) {
              try {
                // Update product selling prices directly
                await Api.put("/api/products/" + prod.id, {
                  ...prod,
                  costPrice: item.unitCost,
                  salePrice: updatedPrices.formSalePrice || prod.salePrice,
                  demiWholesalePrice: updatedPrices.formDemiWholesalePrice || prod.demiWholesalePrice,
                  wholesalePrice: updatedPrices.formWholesalePrice || prod.wholesalePrice,
                  superWholesalePrice: updatedPrices.formSuperWholesalePrice || prod.superWholesalePrice,
                  boxPrice: updatedPrices.formBoxPrice || prod.boxPrice
                });
                toast(`ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯ Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ù„Ù€ "${prod.name}" Ø¨Ù†Ø¬Ø§Ø­`, "success");
              } catch (e) {
                console.error("Price update error:", e);
              }
            } else if (choice === "KEEP") {
              try {
                // Update only cost price reference, keep current selling prices intact
                await Api.put("/api/products/" + prod.id, {
                  ...prod,
                  costPrice: item.unitCost
                });
                toast(`ØªÙ… Ø§Ù„Ø§Ø­ØªÙØ§Ø¸ Ø¨Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ø­Ø§Ù„ÙŠØ© Ù„Ù€ "${prod.name}" Ø¯ÙˆÙ† ØªØºÙŠÙŠØ±`, "info");
              } catch (e) {
                console.error("Price update error:", e);
              }
            }
            // Proceed to execute purchase creation and receiving
            await executeSavePurchaseOrder(supplierId, warehouseId, orderDate, notes, discountAmount, paidAmount, paymentMethod, isImmediateReceive);
          }
        });
        return;
      }
    }
  }

  await executeSavePurchaseOrder(supplierId, warehouseId, orderDate, notes, discountAmount, paidAmount, paymentMethod, isImmediateReceive);
}

async function executeSavePurchaseOrder(supplierId, warehouseId, orderDate, notes, discountAmount, paidAmount, paymentMethod, isImmediateReceive) {
  const payload = {
    supplierId: supplierId,
    orderDate: orderDate,
    expectedDate: null,
    discountAmount: discountAmount,
    notes: notes,
    lines: PURCHASE_LINES.map(l => ({
      productId: l.productId,
      productName: l.productName,
      productSku: l.productSku,
      quantityOrdered: l.quantityOrdered,
      unitCost: l.unitCost,
      discount: l.discount || 0,
      taxRate: l.taxRate || 0
    }))
  };

  try {
    const createdPo = await Api.post("/api/purchases", payload);

    if (isImmediateReceive) {
      // Receive all lines immediately
      const receivePayload = {
        lines: createdPo.lines.map(l => ({
          lineId: l.id,
          quantityReceived: l.quantityOrdered
        })),
        paidAmount: paidAmount,
        paymentMethod: paymentMethod,
        notes: "Ø§Ø³ØªÙ„Ø§Ù… ÙˆØ§Ø¹ØªÙ…Ø§Ø¯ ÙÙˆØ±ÙŠ Ø¹Ù†Ø¯ Ø§Ù„ØªØ³Ø¬ÙŠÙ„"
      };

      await Api.post(`/api/purchases/${createdPo.id}/receive`, receivePayload);
      toast(`ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯ ÙˆØ§Ø³ØªÙ„Ø§Ù… ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø´Ø±Ø§Ø¡ (${createdPo.orderNumber}) ÙˆØªØ±Ø­ÙŠÙ„Ù‡Ø§ Ù…Ø­Ø§Ø³Ø¨ÙŠÙ‹Ø§ ÙˆÙ…Ø®Ø²Ù†ÙŠÙ‹Ø§ Ø¨Ù†Ø¬Ø§Ø­`, "success");
    } else {
      toast(`ØªÙ… Ø­ÙØ¸ Ø£Ù…Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ (${createdPo.orderNumber}) ÙƒÙ…Ø³ÙˆØ¯Ø©`, "success");
    }

    // Reset purchase lines and switch to orders history
    PURCHASE_LINES = [];
    renderPurchaseLines();
    await loadAllRefData();
    switchUnifiedTab("purchase-history");
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ø´Ø±Ø§Ø¡: " + err.message, "error");
  }
}

// ==========================================================
// 6. SECTION 3: PURCHASE ORDERS HISTORY & PRINTING
// ==========================================================

async function loadOrders() {
  const q = document.getElementById("searchOrderInput")?.value.trim() || "";
  const status = document.getElementById("filterOrderStatus")?.value || "";

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  params.set("page", CURRENT_ORDERS_PAGE);
  params.set("size", ORDERS_PAGE_SIZE);

  try {
    const result = await Api.get("/api/purchases?" + params.toString());
    ORDERS = result.content || [];
    renderOrdersTable(ORDERS);
    renderOrdersPagination(result);
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ø³Ø¬Ù„ Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª: " + err.message, "error");
  }
}

function purchaseStatusBadge(s) {
  const map = { DRAFT: "badge-muted", PARTIAL: "badge-warning", RECEIVED: "badge-success", CANCELLED: "badge-danger" };
  const labels = { DRAFT: "Ù…Ø³ÙˆØ¯Ø©", PARTIAL: "Ø§Ø³ØªÙ„Ø§Ù… Ø¬Ø²Ø¦ÙŠ", RECEIVED: "Ù…Ø¹ØªÙ…Ø¯ ÙˆÙ…Ø³ØªÙ„Ù…", CANCELLED: "Ù…Ù„ØºÙ‰" };
  return `<span class="badge ${map[s] || 'badge-muted'}">${labels[s] || s}</span>`;
}

function renderOrdersTable(list) {
  const container = document.getElementById("ordersTableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state">
          <h3>Ù„Ø§ ØªÙˆØ¬Ø¯ ÙÙˆØ§ØªÙŠØ± Ø´Ø±Ø§Ø¡ Ù…Ø³Ø¬Ù„Ø©</h3>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(o => `
    <tr>
      <td>${o.id}</td>
      <td><strong class="font-mono">${escapeHtml(o.orderNumber)}</strong></td>
      <td><strong>${escapeHtml(o.supplierName || "â€”")}</strong></td>
      <td>${o.orderDate}</td>
      <td>${purchaseStatusBadge(o.status)}</td>
      <td><strong>${formatCurrency(o.total)}</strong></td>
      <td>${formatCurrency(o.paidAmount)}</td>
      <td style="color:${o.balance > 0 ? 'var(--danger)' : 'var(--success)'}; font-weight:700;">${formatCurrency(o.balance)}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-outline" onclick="openViewOrderModal(${o.id})">Ø¹Ø±Ø¶</button>
        ${o.status !== "RECEIVED" && o.status !== "CANCELLED" ? `<button class="btn btn-primary" onclick="openReceiveOrderModal(${o.id})">Ø§Ø³ØªÙ„Ø§Ù…</button>` : ""}
        <button class="btn btn-outline" onclick="printPurchaseOrder(${o.id})" title="Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙØ§ØªÙˆØ±Ø©">ðŸ–¨ï¸</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper" style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>#</th><th>Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø©</th><th>Ø§Ù„Ù…ÙˆØ±Ø¯</th><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th><th>Ø§Ù„Ù…Ø¯ÙÙˆØ¹</th><th>Ø§Ù„Ø¨Ø§Ù‚ÙŠ</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderOrdersPagination(result) {
  const el = document.getElementById("ordersPaginationArea");
  if (!el) return;
  const total = result.totalPages || 1;
  const cur = result.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }

  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < total; i++) {
    const active = i === cur ? "btn-primary" : "btn-outline";
    html += `<button class="btn ${active}" onclick="CURRENT_ORDERS_PAGE=${i}; loadOrders();">${i + 1}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
}

async function openViewOrderModal(id) {
  try {
    const o = await Api.get("/api/purchases/" + id);
    CURRENT_VIEWED_ORDER = o;

    const rows = (o.lines || []).map((l, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(l.productName)}</strong></td>
        <td>${formatNumber(l.quantityOrdered, 2)}</td>
        <td>${formatNumber(l.quantityReceived, 2)}</td>
        <td>${formatCurrency(l.unitCost)}</td>
        <td><strong>${formatCurrency(l.lineTotal)}</strong></td>
      </tr>
    `).join("");

    document.getElementById("viewOrderBody").innerHTML = `
      <div class="alert alert-info" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <strong>ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡: ${escapeHtml(o.orderNumber)}</strong> | Ø§Ù„Ù…ÙˆØ±Ø¯: <strong>${escapeHtml(o.supplierName || "")}</strong>
          <br><small>ØªØ§Ø±ÙŠØ® Ø§Ù„Ø£Ù…Ø±: ${o.orderDate}</small>
        </div>
        <div>${purchaseStatusBadge(o.status)}</div>
      </div>
      <table style="width:100%; margin-top:10px;">
        <thead>
          <tr>
            <th>#</th><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th>Ù…Ø·Ù„ÙˆØ¨</th><th>Ù…Ø³ØªÙ„Ù…</th><th>Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©</th><th>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="purchase-totals-box mt-2">
        <div class="total-row"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ØµØ§ÙÙŠ:</span><strong>${formatCurrency(o.subtotal)}</strong></div>
        <div class="total-row"><span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©:</span><strong>${formatCurrency(o.taxAmount)}</strong></div>
        <div class="total-row"><span>Ø§Ù„Ø®ØµÙ…:</span><strong>-${formatCurrency(o.discountAmount)}</strong></div>
        <div class="total-row grand"><span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø¹Ø§Ù…:</span><strong>${formatCurrency(o.total)}</strong></div>
        <div class="total-row"><span>Ø§Ù„Ù…Ø¯ÙÙˆØ¹ Ù„Ù„Ù…ÙˆØ±Ø¯:</span><strong>${formatCurrency(o.paidAmount)}</strong></div>
        <div class="total-row" style="color:var(--danger); font-weight:700;"><span>Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ ÙÙŠ Ø§Ù„Ø°Ù…Ø©:</span><strong>${formatCurrency(o.balance)}</strong></div>
      </div>
    `;

    document.getElementById("viewOrderModal").classList.remove("hidden");
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

function closeViewOrderModal() {
  document.getElementById("viewOrderModal").classList.add("hidden");
}

function printCurrentViewedOrder() {
  if (CURRENT_VIEWED_ORDER) {
    printPurchaseOrder(CURRENT_VIEWED_ORDER);
  }
}

async function openReceiveOrderModal(id) {
  try {
    const o = await Api.get("/api/purchases/" + id);
    const rows = (o.lines || []).map(l => {
      const remaining = Math.max(0, Number(l.quantityOrdered) - Number(l.quantityReceived));
      return `
        <tr>
          <td><strong>${escapeHtml(l.productName)}</strong></td>
          <td>${formatNumber(l.quantityOrdered, 2)}</td>
          <td>${formatNumber(l.quantityReceived, 2)}</td>
          <td>
            <input type="number" step="0.001" value="${remaining}" max="${remaining}" min="0" data-line-id="${l.id}"
                   class="form-control receive-qty-input" style="padding:4px; width:100px; text-align:center;">
          </td>
        </tr>`;
    }).join("");

    document.getElementById("receiveOrderBody").innerHTML = `
      <div class="alert alert-info">
        Ø£Ù…Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ <strong>${escapeHtml(o.orderNumber)}</strong> Ù…Ù† Ø§Ù„Ù…ÙˆØ±Ø¯: <strong>${escapeHtml(o.supplierName)}</strong>
      </div>
      <table style="width:100%;">
        <thead><tr><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th>Ù…Ø·Ù„ÙˆØ¨</th><th>Ù…Ø³ØªÙ„Ù… Ø³Ø§Ø¨Ù‚Ù‹Ø§</th><th>Ø§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ø¢Ù†</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="form-row mt-2" style="background:#f8fafc; padding:12px; border-radius:8px;">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹ Ù„Ù„Ù…ÙˆØ±Ø¯ Ø§Ù„Ø¢Ù† (DA)</label>
          <input class="form-control" id="receiveOrderPaidAmount" type="number" step="0.01" value="${o.balance > 0 ? o.balance : 0}">
        </div>
        <div class="form-group" style="flex:1;">
          <label class="form-label">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹</label>
          <select class="form-control" id="receiveOrderPaymentMethod">
            <option value="CASH">Ù†Ù‚Ø¯ÙŠ CASH</option>
            <option value="TRANSFER">ØªØ­ÙˆÙŠÙ„ Ø¨Ù†ÙƒÙŠ</option>
            <option value="CHECK">Ø´ÙŠÙƒ</option>
          </select>
        </div>
      </div>
    `;

    document.getElementById("receiveOrderModal").dataset.orderId = id;
    document.getElementById("receiveOrderModal").classList.remove("hidden");
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

function closeReceiveOrderModal() {
  document.getElementById("receiveOrderModal").classList.add("hidden");
}

async function submitReceiveOrder(e) {
  e.preventDefault();
  const modal = document.getElementById("receiveOrderModal");
  const id = Number(modal.dataset.orderId);

  const inputs = modal.querySelectorAll(".receive-qty-input");
  const lines = [];
  inputs.forEach(inp => {
    const qty = Number(inp.value) || 0;
    if (qty > 0) lines.push({ lineId: Number(inp.dataset.lineId), quantityReceived: qty });
  });

  if (!lines.length) {
    toast("Ø£Ø¯Ø®Ù„ ÙƒÙ…ÙŠØ© Ù„Ù„Ø§Ø³ØªÙ„Ø§Ù…", "warning");
    return;
  }

  const payload = {
    lines,
    paidAmount: Number(document.getElementById("receiveOrderPaidAmount")?.value) || 0,
    paymentMethod: document.getElementById("receiveOrderPaymentMethod")?.value || "CASH",
    notes: "Ø§Ø³ØªÙ„Ø§Ù… Ù…Ù† Ø³Ø¬Ù„ Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª"
  };

  try {
    await Api.post(`/api/purchases/${id}/receive`, payload);
    toast("ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ø¨Ø¶Ø§Ø¹Ø© ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø¨Ù†Ø¬Ø§Ø­", "success");
    closeReceiveOrderModal();
    await loadAllRefData();
    await loadOrders();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function printPurchaseOrder(orderOrId) {
  try {
    const o = typeof orderOrId === "object" ? orderOrId : await Api.get("/api/purchases/" + orderOrId);
    const reg = await getRegisterForPrint(o.commercialRegisterId);

    const rows = (o.lines || []).map((l, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${escapeHtml(l.productName)}</strong></td>
        <td style="text-align:center;">${formatNumber(l.quantityOrdered, 2)}</td>
        <td style="text-align:center;">${formatCurrency(l.unitCost)}</td>
        <td style="text-align:center;">${formatNumber(l.taxRate || 0)}%</td>
        <td style="text-align:center; font-weight:700;">${formatCurrency(l.lineTotal)}</td>
      </tr>
    `).join("");

    const html = `
      <div class="invoice-a4">
        <div class="header">
          <div>
            <div class="store-name">${escapeHtml(reg.tradeName || 'LibrairiePro')}</div>
            <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
            <div class="legal-info" style="font-size:11px; color:#475569;">
              RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
            </div>
          </div>
          <div style="text-align:left;">
            <div class="invoice-title" style="color:#2563eb;">ÙØ§ØªÙˆØ±Ø© Ù…Ø´ØªØ±ÙŠØ§Øª / Ø£Ù…Ø± Ø´Ø±Ø§Ø¡</div>
            <div style="font-size:12px; color:#64748b; font-weight:700;">BON DE COMMANDE / ACHAT</div>
            <div class="invoice-meta">
              <div><strong>Ø§Ù„Ø±Ù‚Ù…:</strong> ${escapeHtml(o.orderNumber)}</div>
              <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${o.orderDate}</div>
              <div><strong>Ø§Ù„Ø­Ø§Ù„Ø©:</strong> ${escapeHtml(o.status)}</div>
            </div>
          </div>
        </div>

        <div class="customer-box">
          <strong>Ø§Ù„Ù…ÙˆØ±Ù‘Ø¯:</strong> ${escapeHtml(o.supplierName || "â€”")}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:30px;">#</th><th>Ø§Ù„Ù…Ù†ØªØ¬</th><th style="width:80px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
              <th style="width:100px; text-align:center;">Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©</th><th style="width:70px; text-align:center;">Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©</th>
              <th style="width:120px; text-align:center;">Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="totals">
          <div class="row"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ØµØ§ÙÙŠ:</span><span>${formatCurrency(o.subtotal)}</span></div>
          <div class="row"><span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©:</span><span>${formatCurrency(o.taxAmount)}</span></div>
          ${o.discountAmount > 0 ? `<div class="row"><span>Ø§Ù„Ø®ØµÙ…:</span><span>-${formatCurrency(o.discountAmount)}</span></div>` : ''}
          <div class="row total"><span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</span><span>${formatCurrency(o.total)}</span></div>
          <div class="row"><span>Ø§Ù„Ù…Ø¯ÙÙˆØ¹:</span><span>${formatCurrency(o.paidAmount)}</span></div>
          <div class="row" style="color:#dc2626;"><span>Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ ÙÙŠ Ø§Ù„Ø°Ù…Ø©:</span><span>${formatCurrency(o.balance)}</span></div>
        </div>

        <div class="signatures-a4">
          <div class="signature-box"><span>Ø§Ø¹ØªÙ…Ø§Ø¯ ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ù…Ø¤Ø³Ø³Ø©</span></div>
          <div class="signature-box"><span>ØªÙˆÙ‚ÙŠØ¹ ÙˆØ®ØªÙ… Ø§Ù„Ù…ÙˆØ±Ù‘Ø¯</span></div>
        </div>
      </div>
    `;

    openPrintWindow(html, { preview: true, title: `ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡: ${o.orderNumber}` });
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙØ§ØªÙˆØ±Ø©: " + err.message, "error");
  }
}

// ==========================================================
// 7. QUICK MODALS: CATEGORY, BRAND, WAREHOUSE
// ==========================================================

function openQuickWarehouseModal() {
  document.getElementById("quickWarehouseForm").reset();
  document.getElementById("quickWarehouseModal").classList.remove("hidden");
}
function closeQuickWarehouseModal() {
  document.getElementById("quickWarehouseModal").classList.add("hidden");
}
async function submitQuickWarehouse(e) {
  e.preventDefault();
  const name = document.getElementById("quickWhName").value.trim();
  const code = document.getElementById("quickWhCode").value.trim() || ("WH-" + Date.now().toString().slice(-4));
  try {
    const res = await Api.post("/api/warehouses", { name, code, active: true });
    toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹", "success");
    closeQuickWarehouseModal();
    await loadAllRefData();
    fillAllSelects();
    if (document.getElementById("formWarehouse")) document.getElementById("formWarehouse").value = res.id;
    if (document.getElementById("qpWarehouse")) document.getElementById("qpWarehouse").value = res.id;
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

function openQuickCategoryModal() {
  document.getElementById("quickCategoryForm").reset();
  document.getElementById("quickCategoryModal").classList.remove("hidden");
}
function closeQuickCategoryModal() {
  document.getElementById("quickCategoryModal").classList.add("hidden");
}
async function submitQuickCategory(e) {
  e.preventDefault();
  const name = document.getElementById("quickCatName").value.trim();
  const nameAr = document.getElementById("quickCatNameAr").value.trim() || name;
  try {
    const res = await Api.post("/api/categories", { name, nameAr, active: true });
    toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„ÙØ¦Ø©", "success");
    closeQuickCategoryModal();
    await loadAllRefData();
    fillAllSelects();
    if (document.getElementById("formCategory")) document.getElementById("formCategory").value = res.id;
    if (document.getElementById("qpCategory")) document.getElementById("qpCategory").value = res.id;
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

function openQuickBrandModal() {
  document.getElementById("quickBrandForm").reset();
  document.getElementById("quickBrandModal").classList.remove("hidden");
}
function closeQuickBrandModal() {
  document.getElementById("quickBrandModal").classList.add("hidden");
}
async function submitQuickBrand(e) {
  e.preventDefault();
  const name = document.getElementById("quickBrandName").value.trim();
  const nameAr = document.getElementById("quickBrandNameAr").value.trim() || name;
  try {
    const res = await Api.post("/api/brands", { name, nameAr, active: true });
    toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©", "success");
    closeQuickBrandModal();
    await loadAllRefData();
    fillAllSelects();
    if (document.getElementById("formBrand")) document.getElementById("formBrand").value = res.id;
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

function regenerateSku() {
  const catId = document.getElementById("formCategory")?.value;
  if (!catId) {
    document.getElementById("formSku").value = "PRD-" + Date.now().toString().slice(-6);
    return;
  }
  Api.get("/api/products/next-sku?categoryId=" + catId)
    .then(r => { document.getElementById("formSku").value = r.sku; })
    .catch(() => { document.getElementById("formSku").value = "PRD-" + Date.now().toString().slice(-6); });
}

function generateBarcode() {
  document.getElementById("formBarcode").value = "613" + Math.floor(100000000 + Math.random() * 900000000);
}

function generateFromSku() {
  const sku = document.getElementById("formSku")?.value.trim();
  if (!sku) return;
  Api.get("/api/products/barcode/from-sku?sku=" + encodeURIComponent(sku))
    .then(r => { document.getElementById("formBarcode").value = r.barcode; })
    .catch(() => generateBarcode());
}

function clearBarcode() {
  document.getElementById("formBarcode").value = "";
}

// ==========================================================
// 8. UNIFIED PAGE DOM INJECTION & EVENT WIRING
// ==========================================================

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª");

  const pageContent = document.getElementById("pageContent");
  if (!pageContent) return;

  pageContent.innerHTML = `
    <!-- UNIFIED TOP TABS -->
    <div class="tabs" id="unifiedTabs">
      <button type="button" class="tab active" data-unified-tab="new-purchase" onclick="switchUnifiedTab('new-purchase')">
        ðŸ“¥ ØªØ³Ø¬ÙŠÙ„ Ù…Ø´ØªØ±ÙŠØ§Øª Ø¬Ø¯ÙŠØ¯Ø© (Nouvel Achat)
      </button>
      <button type="button" class="tab" data-unified-tab="products" onclick="switchUnifiedTab('products')">
        ðŸ“š Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ø£Ø³Ø¹Ø§Ø± (Catalogue)
      </button>
      <button type="button" class="tab" data-unified-tab="purchase-history" onclick="switchUnifiedTab('purchase-history')">
        ðŸ§¾ Ø³Ø¬Ù„ ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª (Historique Achats)
      </button>
    </div>

    <!-- ================================================== -->
    <!-- PANEL 1: NEW PURCHASE INVOICE                     -->
    <!-- ================================================== -->
    <div id="panelNewPurchase" class="tab-panel active" style="display:block;">
      <div class="purchase-builder-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; border-bottom:1px solid var(--border); padding-bottom:12px;">
          <div>
            <h3 style="margin:0; font-size:18px; color:#1e293b;">ðŸ“¥ ØªØ³Ø¬ÙŠÙ„ ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡ Ù…Ù† Ø§Ù„Ù…ÙˆØ±Ø¯</h3>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
              Ø£Ø¯Ø®Ù„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ÙˆØ±Ø¯ØŒ Ø£Ø¶Ù Ø§Ù„Ù…ÙˆØ§Ø¯ØŒ Ø£Ùˆ Ø£Ù†Ø´Ø¦ Ù…Ù†ØªØ¬Ø§Øª Ø¬Ø¯ÙŠØ¯Ø© ÙÙˆØ±Ù‹Ø§ Ø¯ÙˆÙ† Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„ÙØ§ØªÙˆØ±Ø©
            </div>
          </div>
          <button type="button" class="btn btn-outline" onclick="clearPurchaseForm()">ØªÙØ±ÙŠØº Ø§Ù„Ø­Ù‚ÙˆÙ„</button>
        </div>

        <!-- Supplier & Invoice Meta -->
        <div class="form-row">
          <div class="form-group" style="flex:2;">
            <label class="form-label"><strong>Ø§Ù„Ù…ÙˆØ±Ù‘Ø¯ *</strong></label>
            <select class="form-control" id="poSupplier" required></select>
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">Ø±Ù‚Ù… ÙØ§ØªÙˆØ±Ø© Ø§Ù„Ù…ÙˆØ±Ù‘Ø¯</label>
            <input class="form-control font-mono" id="poInvoiceNumber" placeholder="Ù…Ø«Ø§Ù„: FAC-2026-001">
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">ØªØ§Ø±ÙŠØ® Ø§Ù„ÙØ§ØªÙˆØ±Ø©</label>
            <input class="form-control" id="poOrderDate" type="date">
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹ Ø§Ù„Ù…Ø³ØªÙ„Ù…</label>
            <select class="form-control" id="poWarehouse"></select>
          </div>
        </div>

        <!-- Product Addition Bar with Quick Add Button -->
        <div style="background:#f1f5f9; padding:14px; border-radius:8px; margin:16px 0; border:1px solid var(--border);">
          <div style="font-weight:700; font-size:13px; color:#334155; margin-bottom:8px;">
            ðŸ›’ Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬Ø§Øª Ø¥Ù„Ù‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø© (Ø§Ù…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ØŒ Ø§Ø®ØªØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©ØŒ Ø£Ùˆ Ø£Ù†Ø´Ø¦ Ø¨Ø·Ø§Ù‚Ø© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯Ø© ÙÙˆØ±Ù‹Ø§):
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <div style="flex:1; min-width:240px;">
              <input class="form-control" id="purchaseBarcodeInput" placeholder="Ø§Ù…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙˆØ§Ø¶ØºØ· Enter Ù…Ø¨Ø§Ø´Ø±Ø©..." onkeydown="handlePurchaseBarcodeKey(event)">
            </div>
            <div style="flex:2; min-width:280px;">
              <select class="form-control" id="purchaseProductSelect"></select>
            </div>
            <button type="button" class="btn btn-primary" onclick="addSelectedPurchaseProduct()">+ Ø¥Ø¶Ø§ÙØ© Ù„Ù„ÙØ§ØªÙˆØ±Ø©</button>
            <button type="button" class="btn btn-success" onclick="openQuickProductModal()" style="font-weight:700;">
              âœ¨ + Ø¥Ø¶Ø§ÙØ© Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯
            </button>
          </div>
        </div>

        <!-- Purchase Lines Table -->
        <div id="purchaseLinesArea" style="min-height:100px;"></div>

        <!-- Summary & Totals -->
        <div class="form-row" style="margin-top:20px; align-items:flex-start;">
          <div class="form-group" style="flex:1.5;">
            <label class="form-label">Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø¹Ù„Ù‰ Ø§Ù„Ø´Ø±Ø§Ø¡</label>
            <textarea class="form-control" id="poNotes" rows="3" placeholder="Ù…Ù„Ø§Ø­Ø¸Ø§ØªØŒ Ø´Ø±ÙˆØ· Ø§Ù„Ø¯ÙØ¹ØŒ Ø±Ù‚Ù… Ø§Ù„Ø³Ù†Ø¯..."></textarea>
          </div>
          <div class="purchase-totals-box" style="flex:1;">
            <div class="total-row"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ØµØ§ÙÙŠ:</span><strong id="poSubtotalPreview">0.00 DA</strong></div>
            <div class="total-row"><span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©:</span><strong id="poTaxPreview">0.00 DA</strong></div>
            <div class="total-row">
              <span>Ø®ØµÙ… Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</span>
              <input class="form-control" id="poDiscountAmount" type="number" step="0.01" min="0" value="0"
                     style="width:100px; padding:2px 6px; text-align:left;" oninput="renderPurchaseTotals()">
            </div>
            <div class="total-row grand"><span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø¹Ø§Ù…:</span><strong id="poGrandTotalPreview">0.00 DA</strong></div>

            <hr style="margin:10px 0; border:none; border-top:1px solid var(--border);">

            <div class="form-row" style="gap:8px;">
              <div class="form-group" style="flex:1;">
                <label class="form-label" style="font-size:12px;">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹ Ù„Ù„Ù…ÙˆØ±Ø¯</label>
                <input class="form-control" id="poPaidAmount" type="number" step="0.01" min="0" value="0" oninput="onPurchasePaidChanged()">
              </div>
              <div class="form-group" style="flex:1;">
                <label class="form-label" style="font-size:12px;">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹</label>
                <select class="form-control" id="poPaymentMethod">
                  <option value="CASH">Ù†Ù‚Ø¯ÙŠ CASH</option>
                  <option value="TRANSFER">ØªØ­ÙˆÙŠÙ„ Ø¨Ù†ÙƒÙŠ</option>
                  <option value="CHECK">Ø´ÙŠÙƒ</option>
                </select>
              </div>
            </div>

            <div class="total-row" style="margin-top:6px;">
              <span>Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ ÙÙŠ Ø§Ù„Ø°Ù…Ø©:</span>
              <strong id="poRemainingDebtPreview" style="color:var(--danger);">0.00 DA</strong>
            </div>

            <div style="display:flex; gap:8px; margin-top:16px;">
              <button type="button" class="btn btn-outline" style="flex:1;" onclick="submitPurchaseOrder(false)">
                ðŸ’¾ Ø­ÙØ¸ ÙƒÙ…Ø³ÙˆØ¯Ø©
              </button>
              <button type="button" class="btn btn-primary" style="flex:1.5; font-weight:700;" onclick="submitPurchaseOrder(true)">
                ðŸ“¥ Ø§Ø¹ØªÙ…Ø§Ø¯ ÙˆØ§Ø³ØªÙ„Ø§Ù… ÙÙˆØ±ÙŠ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================== -->
    <!-- PANEL 2: PRODUCTS CATALOG & PRICING               -->
    <!-- ================================================== -->
    <div id="panelProducts" class="tab-panel" style="display:none;">
      <div class="toolbar">
        <div class="toolbar-left">
          <input class="form-control" id="searchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù…ØŒ SKUØŒ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ØŒ ISBN..." style="min-width:260px;">
          <select class="form-control" id="filterWarehouse" style="min-width:160px;"></select>
          <select class="form-control" id="filterCategory" style="min-width:140px;"></select>
          <select class="form-control" id="filterBrand" style="min-width:140px;"></select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-outline" id="exportBtn" title="ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel (.xlsx) Ø£ØµÙ„ÙŠ">ðŸ“Š ØªØµØ¯ÙŠØ± Excel</button>
          <button class="btn btn-outline" id="exportPdfBtn" title="ØªØµØ¯ÙŠØ± ÙˆØ·Ø¨Ø§Ø¹Ø© Ø¯Ù„ÙŠÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª A4">ðŸ“„ ØªØµØ¯ÙŠØ± PDF</button>
          <button class="btn btn-outline" id="importBtn" title="Ø§Ø³ØªÙŠØ±Ø§Ø¯ CSV">ðŸ“¥ Ø§Ø³ØªÙŠØ±Ø§Ø¯ CSV</button>
          <input type="file" id="importFile" accept=".csv" style="display:none;">
          <button class="btn btn-outline" id="printAllLabelsBtn" title="Ø·Ø¨Ø§Ø¹Ø© Ù…Ù„ØµÙ‚Ø§Øª">ðŸ·ï¸ Ù…Ù„ØµÙ‚Ø§Øª</button>
          <button class="btn btn-outline" id="refreshProductsBtn">ØªØ­Ø¯ÙŠØ«</button>
          <button class="btn btn-primary" onclick="openCreateModal()">+ Ù…Ù†ØªØ¬ Ø¬Ø¯ÙŠØ¯</button>
        </div>
      </div>
      <div id="productsTableArea"></div>
      <div id="productsPaginationArea"></div>
    </div>

    <!-- ================================================== -->
    <!-- PANEL 3: PURCHASE ORDERS HISTORY                  -->
    <!-- ================================================== -->
    <div id="panelPurchaseHistory" class="tab-panel" style="display:none;">
      <div class="toolbar">
        <div class="toolbar-left">
          <input class="form-control" id="searchOrderInput" placeholder="Ø¨Ø­Ø« Ø¨Ø±Ù‚Ù… Ø§Ù„Ø£Ù…Ø± Ø£Ùˆ Ø§Ù„Ù…ÙˆØ±Ø¯..." style="min-width:240px;">
          <select class="form-control" id="filterOrderStatus" style="min-width:140px;">
            <option value="">ÙƒÙ„ Ø§Ù„Ø­Ø§Ù„Ø§Øª</option>
            <option value="DRAFT">Ù…Ø³ÙˆØ¯Ø©</option>
            <option value="PARTIAL">Ø§Ø³ØªÙ„Ø§Ù… Ø¬Ø²Ø¦ÙŠ</option>
            <option value="RECEIVED">Ù…Ø¹ØªÙ…Ø¯ ÙˆÙ…Ø³ØªÙ„Ù…</option>
            <option value="CANCELLED">Ù…Ù„ØºÙ‰</option>
          </select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-outline" id="refreshOrdersBtn">ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø³Ø¬Ù„</button>
          <button class="btn btn-primary" onclick="switchUnifiedTab('new-purchase')">+ ÙØ§ØªÙˆØ±Ø© Ø´Ø±Ø§Ø¡ Ø¬Ø¯ÙŠØ¯Ø©</button>
        </div>
      </div>
      <div id="ordersTableArea"></div>
      <div id="ordersPaginationArea"></div>
    </div>
  `;

  // Attach search and filter listeners
  document.getElementById("searchInput")?.addEventListener("input", debounce(() => { CURRENT_PRODUCTS_PAGE = 0; loadProducts(); }, 300));
  document.getElementById("filterWarehouse")?.addEventListener("change", () => { CURRENT_PRODUCTS_PAGE = 0; loadProducts(); });
  document.getElementById("filterCategory")?.addEventListener("change", () => { CURRENT_PRODUCTS_PAGE = 0; loadProducts(); });
  document.getElementById("filterBrand")?.addEventListener("change", () => { CURRENT_PRODUCTS_PAGE = 0; loadProducts(); });
  document.getElementById("refreshProductsBtn")?.addEventListener("click", () => { CURRENT_PRODUCTS_PAGE = 0; loadProducts(); });

  document.getElementById("searchOrderInput")?.addEventListener("input", debounce(() => { CURRENT_ORDERS_PAGE = 0; loadOrders(); }, 300));
  document.getElementById("filterOrderStatus")?.addEventListener("change", () => { CURRENT_ORDERS_PAGE = 0; loadOrders(); });
  document.getElementById("refreshOrdersBtn")?.addEventListener("click", () => { CURRENT_ORDERS_PAGE = 0; loadOrders(); });

  // Export Excel (.xlsx)
  document.getElementById("exportBtn")?.addEventListener("click", async () => {
    try {
      toast("Ø¬Ø§Ø±ÙŠ ØªØµØ¯ÙŠØ± Ù…Ù„Ù Excel Ù„Ù„Ù…Ù†ØªØ¬Ø§Øª...", "info");
      const token = Auth.getToken();
      const res = await fetch("/api/export/products.xlsx", { headers: { Authorization: "Bearer " + token } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "products-" + new Date().toISOString().slice(0, 10) + ".xlsx";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("ØªÙ… ØªØµØ¯ÙŠØ± Ù…Ù„Ù Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ø¨ØµÙŠØºØ© Excel (.xlsx) Ø¨Ù†Ø¬Ø§Ø­", "success");
    } catch (err) { toast("ÙØ´Ù„ Ø§Ù„ØªØµØ¯ÙŠØ±: " + err.message, "error"); }
  });

  // Export PDF
  document.getElementById("exportPdfBtn")?.addEventListener("click", async () => {
    toast("Ø¬Ø§Ø±ÙŠ ØªØ¬Ù‡ÙŠØ² Ø¯Ù„ÙŠÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©...", "info");
    try {
      const q = document.getElementById("searchInput")?.value.trim() || "";
      const catId = document.getElementById("filterCategory")?.value || "";
      const brandId = document.getElementById("filterBrand")?.value || "";
      const whId = document.getElementById("filterWarehouse")?.value || "";

      const params = new URLSearchParams({ page: "0", size: "3000" });
      if (q) params.set("q", q);
      if (catId) params.set("categoryId", catId);
      if (brandId) params.set("brandId", brandId);
      if (whId) params.set("warehouseId", whId);

      const [res, reg] = await Promise.all([
        Api.get("/api/products?" + params.toString()),
        getRegisterForPrint(null)
      ]);
      const products = res.content || [];
      if (!products.length) {
        toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù†ØªØ¬Ø§Øª Ù…Ø·Ø§Ø¨Ù‚Ø© Ù„Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„ÙÙ„ØªØ±Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø©", "warning");
        return;
      }

      const totalQty = products.reduce((sum, p) => sum + Number(p.currentStock || 0), 0);
      const totalCost = products.reduce((sum, p) => sum + (Number(p.currentStock || 0) * Number(p.costPrice || 0)), 0);
      const totalSale = products.reduce((sum, p) => sum + (Number(p.currentStock || 0) * Number(p.salePrice || 0)), 0);
      const nowStr = new Date().toLocaleString("ar-DZ", { dateStyle: "long", timeStyle: "short" });

      const rows = products.map((p, idx) => `
        <tr>
          <td style="text-align:center; font-family:'Almarai';">${idx + 1}</td>
          <td style="font-family:'Almarai';">${escapeHtml(p.sku || 'â€”')}</td>
          <td style="font-family:'Almarai'; font-size:11px;">${escapeHtml(p.barcode || 'â€”')}</td>
          <td><strong>${escapeHtml(p.name)}</strong>${p.nameAr ? '<br><small style="color:#64748b;">' + escapeHtml(p.nameAr) + '</small>' : ''}</td>
          <td>${escapeHtml(p.categoryName || 'â€”')}</td>
          <td style="text-align:center; font-weight:700;">${formatNumber(p.currentStock || 0, 2)}</td>
          <td style="text-align:left;">${formatCurrency(p.costPrice || 0)}</td>
          <td style="text-align:left; font-weight:700;">${formatCurrency(p.salePrice || 0)}</td>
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
                Ø¯Ù„ÙŠÙ„ Ø§Ù„Ù…ÙˆØ§Ø¯ ÙˆØ§Ù„Ù…Ù†ØªØ¬Ø§Øª
              </div>
              <div style="font-size:11px; color:#64748b; margin-top:4px;">Catalogue des Produits</div>
              <div style="font-size:11px; color:#475569; margin-top:2px;">ØªØ§Ø±ÙŠØ® Ø§Ù„ØªÙ‚Ø±ÙŠØ±: ${nowStr}</div>
            </div>
          </div>

          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 16px; margin-bottom:16px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; font-size:12px;">
            <div><strong>Ø¹Ø¯Ø¯ Ø§Ù„Ù…ÙˆØ§Ø¯:</strong> ${products.length} Ù…Ø§Ø¯Ø©</div>
            <div><strong>Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙˆØ­Ø¯Ø§Øª:</strong> ${formatNumber(totalQty, 2)}</div>
            <div><strong>Ù‚ÙŠÙ…Ø© Ø§Ù„Ø´Ø±Ø§Ø¡:</strong> <span style="font-weight:700; color:#16a34a;">${formatCurrency(totalCost)}</span></div>
            <div><strong>Ù‚ÙŠÙ…Ø© Ø§Ù„Ø¨ÙŠØ¹:</strong> <span style="font-weight:700; color:#0284c7;">${formatCurrency(totalSale)}</span></div>
          </div>

          <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:16px;">
            <thead>
              <tr style="background:#f1f5f9; border-top:1px solid #cbd5e1; border-bottom:1px solid #cbd5e1;">
                <th style="padding:6px; text-align:center;">#</th>
                <th style="padding:6px; text-align:right;">SKU</th>
                <th style="padding:6px; text-align:right;">Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</th>
                <th style="padding:6px; text-align:right;">Ø§Ø³Ù… Ø§Ù„Ù…Ø§Ø¯Ø©</th>
                <th style="padding:6px; text-align:right;">Ø§Ù„ØªØµÙ†ÙŠÙ</th>
                <th style="padding:6px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>
                <th style="padding:6px; text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡</th>
                <th style="padding:6px; text-align:left;">Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
            <tfoot>
              <tr style="background:#e2e8f0; font-weight:700; border-top:2px solid #0f172a;">
                <td colspan="5" style="padding:8px 6px; text-align:right;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ:</td>
                <td style="padding:8px 6px; text-align:center;">${formatNumber(totalQty, 2)}</td>
                <td style="padding:8px 6px; text-align:left; color:#16a34a;">${formatCurrency(totalCost)}</td>
                <td style="padding:8px 6px; text-align:left; color:#0284c7;">${formatCurrency(totalSale)}</td>
              </tr>
            </tfoot>
          </table>

          <div style="text-align:center; margin-top:30px; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:10px;">
            Ù†Ø¸Ø§Ù… LibrairiePro â€” Ø¯Ù„ÙŠÙ„ ÙˆÙ‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©
          </div>
        </div>
      `;

      openPrintWindow(html, { preview: true, title: "Ø¯Ù„ÙŠÙ„ Ø§Ù„Ù…ÙˆØ§Ø¯ ÙˆØ§Ù„Ù…Ù†ØªØ¬Ø§Øª" });
    } catch (err) {
      toast("ÙØ´Ù„ ØªØ¬Ù‡ÙŠØ² Ø§Ù„ØªÙ‚Ø±ÙŠØ±: " + err.message, "error");
    }
  });

  // Import CSV
  document.getElementById("importBtn")?.addEventListener("click", () => document.getElementById("importFile")?.click());
  document.getElementById("importFile")?.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const token = Auth.getToken();
      const res = await fetch("/api/import/products.csv", { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ÙØ´Ù„ Ø§Ù„Ø§Ø³ØªÙŠØ±Ø§Ø¯");
      toast(`ØªÙ…: ${data.imported} Ø¬Ø¯ÙŠØ¯ØŒ ${data.updated} Ù…Ø­Ø¯Ù‘Ø«`, "success");
      await loadProducts();
    } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
    e.target.value = "";
  });

  // Print all labels
  document.getElementById("printAllLabelsBtn")?.addEventListener("click", () => {
    if (!PRODUCTS.length) { toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù†ØªØ¬Ø§Øª", "error"); return; }
    printLabels(PRODUCTS.slice(0, 60), { perRow: 3 });
  });

  // Wire product modal tabs
  document.querySelectorAll("#modalBackdrop .tabs .tab[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => switchProductModalTab(btn.getAttribute("data-tab")));
  });

  // Load Initial Data
  try {
    await loadAllRefData();
    fillAllSelects();
    await loadProducts();

    // Check supplierId from query or initial tab from hash
    const urlParams = new URLSearchParams(window.location.search);
    const targetSid = urlParams.get("supplierId");
    const initialHash = (window.location.hash || "").replace("#", "");
    if (targetSid) {
      switchUnifiedTab("new-purchase");
      const poSup = document.getElementById("poSupplier");
      if (poSup) {
        poSup.value = targetSid;
        const sup = SUPPLIERS.find(x => x.id === Number(targetSid));
        if (sup) {
          toast("ØªÙ… Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…ÙˆØ±Ø¯ Ù„Ù„ÙØ§ØªÙˆØ±Ø©: " + sup.name, "info");
        }
      }
    } else if (initialHash === "products" || initialHash === "purchase-history") {
      switchUnifiedTab(initialHash);
    } else {
      switchUnifiedTab("new-purchase");
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªÙ‡ÙŠØ¦Ø© Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©: " + err.message, "error");
  }
});



