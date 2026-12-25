/* POS - Point of Sale with Bookstore Multiservices (Photocopy, Printing, Research, etc.) */

let PRODUCTS = [];
let CUSTOMERS = [];
let POS_SERVICES = [];
let COMMERCIAL_REGISTERS = [];
let CART = [];
let CURRENT_CUSTOMER = null;
let CUSTOMER_TYPE = "RETAIL";
let ACTIVE_SERVICE_CATEGORY = "ALL";
let CURRENT_MODAL_SERVICE = null;
let CART_DISCOUNT = 0;
let IS_SUBMITTING_SALE = false;
let IS_SCANNING = false;
let LAST_PROCESSED_SALE = null;

const SERVICE_CATEGORIES = [
  { id: "ALL", label: "الكل" },
  { id: "PHOTOCOPY", label: "📄 فوتوكوبي" },
  { id: "PRINTING", label: "🖨️ طباعة" },
  { id: "RESEARCH", label: "🔬 بحوث ومذكرات" },
  { id: "SCAN", label: "📷 سكان" },
  { id: "FINISHING", label: "📚 تجليد وتغليف" },
  { id: "OTHER", label: "🌐 خدمات أخرى" }
];

async function init() {
  await loadRefData();
  const urlParams = new URLSearchParams(window.location.search);
  const targetCid = urlParams.get("customerId");
  if (targetCid) {
    const sel = document.getElementById("customerSelect");
    if (sel) {
      sel.value = targetCid;
      await onCustomerChanged();
      const c = CUSTOMERS.find(x => x.id === Number(targetCid));
      if (c) {
        toast("تم اختيار العميل للبيع: " + c.name, "info");
      }
    }
  }
  renderCart();
  const bc = document.getElementById("barcodeInput");
  if (bc) bc.focus();
}

async function loadRefData() {
  try {
    const [prod, cust, serv, regs] = await Promise.all([
      Api.get("/api/products?size=500&active=true"),
      Api.get("/api/customers?size=500&active=true"),
      Api.get("/api/pos-services?onlyActive=true"),
      Api.get("/api/commercial-registers").catch(() => [])
    ]);
    PRODUCTS = (prod && prod.content) || [];
    CUSTOMERS = (cust && cust.content) || [];
    POS_SERVICES = serv || [];
    COMMERCIAL_REGISTERS = regs || [];
    renderCustomerSelect();
    renderProductGrid();
    renderServicesBar();
  } catch (err) {
    toast("خطأ في تحميل البيانات المرجعية: " + err.message, "error");
  }
}

function renderCustomerSelect() {
  const sel = document.getElementById("customerSelect");
  if (!sel) return;
  sel.innerHTML = '<option value="">— عميل نقدي —</option>' +
    CUSTOMERS.map(c => `<option value="${c.id}">${escapeHtml(c.name)}${c.phone ? " - " + c.phone : ""}</option>`).join("");
}

/* ===== Services Bar Rendering & Handlers ===== */
function renderServicesBar() {
  const filterContainer = document.getElementById("servicesFilterBar");
  const gridContainer = document.getElementById("servicesGrid");
  if (!filterContainer || !gridContainer) return;

  // Render category filters
  filterContainer.innerHTML = SERVICE_CATEGORIES.map(cat => `
    <button type="button" class="service-filter-btn ${ACTIVE_SERVICE_CATEGORY === cat.id ? 'active' : ''}"
      onclick="setServiceCategory('${cat.id}')">
      ${cat.label}
    </button>
  `).join("");

  // Filter services
  let services = POS_SERVICES;
  if (ACTIVE_SERVICE_CATEGORY !== "ALL") {
    services = services.filter(s => (s.category || "OTHER").toUpperCase() === ACTIVE_SERVICE_CATEGORY);
  }

  if (!services.length) {
    gridContainer.innerHTML = `<div class="empty-state" style="padding:16px; font-size:12px; grid-column: 1/-1;">لا توجد خدمات متاحة في هذا القسم</div>`;
    return;
  }

  gridContainer.innerHTML = services.map(s => `
    <div class="service-card-btn" style="border-top: 3px solid ${s.color || '#2563eb'};" onclick="openServiceQtyModal(${s.id})">
      <div class="service-icon">${s.icon || '📄'}</div>
      <div class="service-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</div>
      <div class="service-price-tag" style="color:${s.color || '#1d4ed8'};">
        <span>${formatNumber(s.price)}</span>
        <span class="service-unit-tag">DA / ${escapeHtml(s.unitName || 'صفحة')}</span>
      </div>
    </div>
  `).join("");
}

function setServiceCategory(catId) {
  ACTIVE_SERVICE_CATEGORY = catId;
  renderServicesBar();
}

function openServiceQtyModal(serviceId) {
  const s = POS_SERVICES.find(x => x.id === serviceId);
  if (!s) return;
  CURRENT_MODAL_SERVICE = s;

  document.getElementById("modalServiceName").textContent = s.name;
  document.getElementById("modalServicePrice").textContent = `${formatCurrency(s.price)} لكل ${s.unitName || 'صفحة'}`;
  document.getElementById("modalServiceIcon").textContent = s.icon || '📄';
  
  const input = document.getElementById("serviceQtyInput");
  input.value = "1";
  updateModalTotalPreview();

  document.getElementById("serviceQtyModal").classList.remove("hidden");
  setTimeout(() => {
    input.focus();
    input.select();
  }, 50);
}

function closeServiceQtyModal() {
  document.getElementById("serviceQtyModal").classList.add("hidden");
  CURRENT_MODAL_SERVICE = null;
  const bc = document.getElementById("barcodeInput");
  if (bc) bc.focus();
}

function setModalQtyPreset(qty) {
  const input = document.getElementById("serviceQtyInput");
  input.value = qty;
  updateModalTotalPreview();
  input.focus();
}

function updateModalTotalPreview() {
  if (!CURRENT_MODAL_SERVICE) return;
  const input = document.getElementById("serviceQtyInput");
  const qty = Number(input.value) || 0;
  const total = qty * Number(CURRENT_MODAL_SERVICE.price);
  const preview = document.getElementById("modalServiceTotalPreview");
  if (preview) {
    preview.textContent = formatCurrency(total);
  }
}

function confirmAddService() {
  if (!CURRENT_MODAL_SERVICE) return;
  const input = document.getElementById("serviceQtyInput");
  const qty = Number(input.value);
  if (isNaN(qty) || qty <= 0) {
    toast("يرجى إدخال كمية صالحة (عدد الصفحات أو الوحدات)", "error");
    return;
  }

  addServiceToCart(CURRENT_MODAL_SERVICE, qty);
  closeServiceQtyModal();
}

function addServiceToCart(service, qty = 1) {
  qty = Number(qty) || 1;
  const existing = CART.find(x => x.isService && x.serviceId === service.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    CART.push({
      productId: null,
      serviceId: service.id,
      productName: service.name,
      productSku: service.code,
      unitPrice: Number(service.price),
      quantity: qty,
      discount: 0,
      taxRate: 0,
      unitSymbol: service.unitName || "صفحة",
      isService: true
    });
  }
  renderCart();
  toast(`تمت إضافة ${qty} ${service.unitName || 'صفحة'} من: ${service.name}`, "success");
}

/* ===== Products Grid ===== */
function renderProductGrid() {
  const q = document.getElementById("searchInput").value.toLowerCase().trim();
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  let filtered = PRODUCTS;
  if (q) {
    filtered = PRODUCTS.filter(p =>
      (p.name || "").toLowerCase().includes(q) ||
      (p.nameAr || "").toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q) ||
      (p.barcode || "").toLowerCase().includes(q) ||
      (p.isbn || "").toLowerCase().includes(q)
    );
  }

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">لا توجد منتجات مطابقة للبحث</div>`;
    return;
  }

  grid.innerHTML = filtered.slice(0, 60).map(p => `
    <div class="product-card ${Number(p.currentStock) <= 0 && p.trackStock !== false ? 'disabled-stock' : ''}" data-id="${p.id}" ${Number(p.currentStock) <= 0 && p.trackStock !== false ? 'style="opacity:0.65; cursor:not-allowed;"' : ''}>
      <div class="product-name">${escapeHtml(p.name)}</div>
      <div class="product-price">${formatCurrency(p.salePrice)}</div>
      <div class="product-stock ${Number(p.currentStock) <= 0 && p.trackStock !== false ? 'low' : (Number(p.currentStock) <= Number(p.minStock) ? 'low' : '')}">
        مخزون: ${formatNumber(p.currentStock, 0)} ${escapeHtml(p.unitSymbol || "")}
        ${Number(p.currentStock) <= 0 && p.trackStock !== false ? '<span class="badge badge-danger" style="font-size:10px; margin-right:4px;">غير متوفر</span>' : ''}
      </div>
    </div>
  `).join("");

  grid.querySelectorAll(".product-card").forEach(el =>
    el.addEventListener("click", () => addToCart(Number(el.dataset.id))));
}

function pickPrice(product) {
  const retail = Number(product.salePrice);
  const wholesale = Number(product.wholesalePrice);
  if ((CUSTOMER_TYPE === "WHOLESALE" || CUSTOMER_TYPE === "VIP") && wholesale > 0) {
    return wholesale;
  }
  return retail;
}

function addToCart(productId) {
  const p = PRODUCTS.find(x => x.id === productId);
  if (!p) return;

  // Inventory guard: Check stock if tracked
  if (p.trackStock !== false) {
    const available = Number(p.currentStock || 0);
    if (available <= 0) {
      toast("هذا المنتج غير متوفر في المخزون (المتوفر: 0)", "error");
      return;
    }
    const existing = CART.find(x => !x.isService && x.productId === productId);
    if (existing) {
      if (existing.quantity + 1 > available) {
        toast("لا يمكن تجاوز الكمية المتوفرة في المخزون (" + available + ")", "warning");
        return;
      }
      existing.quantity += 1;
    } else {
      CART.push({
        productId: p.id,
        serviceId: null,
        productName: p.name,
        productSku: p.sku,
        unitPrice: pickPrice(p),
        costPrice: Number(p.costPrice || 0),
        minProfitMarginRate: Number(p.minProfitMarginRate || 5),
        quantity: 1,
        discount: 0,
        taxRate: Number(p.taxRate || 0),
        unitSymbol: p.unitSymbol || "",
        maxStock: available,
        isService: false
      });
    }
  } else {
    const existing = CART.find(x => !x.isService && x.productId === productId);
    if (existing) {
      existing.quantity += 1;
    } else {
      CART.push({
        productId: p.id,
        serviceId: null,
        productName: p.name,
        productSku: p.sku,
        unitPrice: pickPrice(p),
        costPrice: Number(p.costPrice || 0),
        minProfitMarginRate: Number(p.minProfitMarginRate || 5),
        quantity: 1,
        discount: 0,
        taxRate: Number(p.taxRate || 0),
        unitSymbol: p.unitSymbol || "",
        isService: false
      });
    }
  }
  renderCart();
}

async function onCustomerChanged() {
  const sel = document.getElementById("customerSelect");
  const customerId = sel.value ? Number(sel.value) : null;
  CURRENT_CUSTOMER = customerId;

  if (!customerId) {
    CUSTOMER_TYPE = "RETAIL";
  } else {
    const c = CUSTOMERS.find(x => x.id === customerId);
    CUSTOMER_TYPE = c ? (c.customerType || "RETAIL") : "RETAIL";
  }

  // Re-price product cart items (leave services at configured rates)
  CART.forEach(item => {
    if (!item.isService && item.productId) {
      const p = PRODUCTS.find(x => x.id === item.productId);
      if (p) item.unitPrice = pickPrice(p);
    }
  });
  renderCart();

  const indicator = document.getElementById("priceMode");
  if (indicator) {
    indicator.textContent = CUSTOMER_TYPE === "RETAIL"
      ? "أسعار التجزئة"
      : "أسعار الجملة";
    indicator.style.color = CUSTOMER_TYPE === "RETAIL"
      ? "var(--text-muted)"
      : "var(--success)";
  }

  const infoEl = document.getElementById("selectedCustomerInfo");
  if (infoEl) {
    if (customerId) {
      const c = CUSTOMERS.find(x => x.id === customerId);
      infoEl.innerHTML = c
        ? `<div style="margin-top:6px; padding:6px 10px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:6px; color:#166534; font-size:12px;">
             <strong>👤 العميل:</strong> ${escapeHtml(c.name)} ${c.code ? '(' + escapeHtml(c.code) + ')' : ''}
             <span style="margin:0 6px;">|</span>
             <strong>الدين الحالي:</strong> <span style="color:#b91c1c; font-weight:700;">${formatCurrency(c.currentDebt || 0)}</span>
           </div>`
        : "";
    } else {
      infoEl.innerHTML = "";
    }
  }
}

function updateQty(index, newQty) {
  if (newQty <= 0) {
    CART.splice(index, 1);
  } else {
    const item = CART[index];
    if (item && !item.isService && item.maxStock !== undefined && newQty > item.maxStock) {
      toast("لا يمكن تجاوز الكمية المتوفرة في المخزون (" + item.maxStock + ")", "warning");
      newQty = item.maxStock;
    }
    item.quantity = newQty;
  }
  renderCart();
}

function removeItem(index) { CART.splice(index, 1); renderCart(); }

function clearCart() {
  if (!CART.length) return;
  if (!confirm("إفراغ السلة؟")) return;
  CART = [];
  renderCart();
}

function renderCart() {
  const area = document.getElementById("cartArea");
  if (!CART.length) {
    area.innerHTML = `<div class="empty-state" style="padding:40px 20px;">السلة فارغة<br><small>اختر خدمة أو انقر على منتج لإضافته</small></div>`;
  } else {
    area.innerHTML = CART.map((it, i) => `
      <div class="cart-line">
        <div class="cart-line-name">
          ${escapeHtml(it.productName)}
          ${it.isService ? `<span class="cart-service-badge">${escapeHtml(it.unitSymbol || 'خدمة')}</span>` : ''}
          ${(!it.isService && it.costPrice > 0 && it.unitPrice < it.costPrice) ? `<span class="badge badge-danger" style="font-size:10px; margin-right:4px;">⛔ بيع بخسارة!</span>` : ''}
          ${(!it.isService && it.costPrice > 0 && it.unitPrice >= it.costPrice && ((it.unitPrice - it.costPrice) / (it.unitPrice || 1) * 100) < (it.minProfitMarginRate || 5)) ? `<span class="badge badge-warning" style="font-size:10px; margin-right:4px;">⚠️ ربح منخفض</span>` : ''}
        </div>
        <div class="cart-line-qty">
          <button class="qty-btn" onclick="updateQty(${i}, ${it.quantity - 1})">−</button>
          <input type="number" step="${it.isService ? '1' : '0.001'}" value="${it.quantity}" onchange="updateQty(${i}, Number(this.value))" style="width:60px; text-align:center;">
          <button class="qty-btn" onclick="updateQty(${i}, ${it.quantity + 1})">+</button>
        </div>
        <div class="cart-line-price">${formatCurrency(it.unitPrice * it.quantity)}</div>
        <button class="btn-close" onclick="removeItem(${i})">×</button>
      </div>
    `).join("");
  }

  const subtotal = getCartSubtotal();
  const taxTotal = getCartTaxTotal();
  const grandTotal = getCartGrandTotal();

  document.getElementById("subtotal").textContent = formatCurrency(subtotal);
  document.getElementById("taxTotal").textContent = formatCurrency(taxTotal);
  
  const discountRow = document.getElementById("discountRow");
  if (discountRow) {
    if (CART_DISCOUNT > 0) {
      discountRow.style.display = "flex";
      document.getElementById("discountTotal").textContent = "-" + formatCurrency(CART_DISCOUNT);
    } else {
      discountRow.style.display = "none";
    }
  }

  document.getElementById("grandTotal").textContent = formatCurrency(grandTotal);
}

function getCartSubtotal() {
  let subtotal = 0;
  CART.forEach(it => {
    subtotal += (it.unitPrice * it.quantity - (it.discount || 0));
  });
  return subtotal;
}

function getCartTaxTotal() {
  let taxTotal = 0;
  CART.forEach(it => {
    const line = it.unitPrice * it.quantity - (it.discount || 0);
    taxTotal += line * ((it.taxRate || 0) / 100);
  });
  return taxTotal;
}

function getCartGrandTotal() {
  const subtotal = getCartSubtotal();
  const taxTotal = getCartTaxTotal();
  const discount = CART_DISCOUNT || 0;
  return Math.max(0, subtotal + taxTotal - discount);
}

/* ===== POS Checkout Modal Workflow ===== */

function openCheckoutModal() {
  if (!CART.length) {
    toast("السلة فارغة، أضف مواد أو خدمات أولاً", "warning");
    return;
  }

  const grandTotal = getCartGrandTotal();
  const custNameEl = document.getElementById("modalCheckoutCustomerName");
  const custBadgeEl = document.getElementById("modalCheckoutCustomerBadge");
  const priceModeEl = document.getElementById("modalCheckoutPriceMode");
  const totalEl = document.getElementById("modalCheckoutTotal");
  const paidInput = document.getElementById("checkoutPaidAmount");
  const fmtThermal80 = document.getElementById("fmtThermal80");
  const fmtA4 = document.getElementById("fmtA4");

  if (totalEl) totalEl.textContent = formatCurrency(grandTotal);
  if (paidInput) paidInput.value = grandTotal.toFixed(2);

  if (CURRENT_CUSTOMER) {
    const c = CUSTOMERS.find(x => x.id === CURRENT_CUSTOMER);
    const cName = c ? c.name : "عميل مسجل";
    if (custNameEl) custNameEl.textContent = cName;
    if (custBadgeEl) {
      custBadgeEl.textContent = c ? (c.customerType || "مسجل") : "مسجل";
      custBadgeEl.className = "badge badge-success";
    }
    if (priceModeEl) priceModeEl.textContent = CUSTOMER_TYPE === "WHOLESALE" ? "أسعار الجملة" : "أسعار التجزئة";

    // If registered customer has official tax/trade details, default to A4, otherwise thermal80
    if (c && (c.taxNumber || c.commercialRegisterNumber || c.preferA4)) {
      if (fmtA4) fmtA4.checked = true;
    } else {
      if (fmtThermal80) fmtThermal80.checked = true;
    }
  } else {
    if (custNameEl) custNameEl.textContent = "عميل نقدي (Comptoir)";
    if (custBadgeEl) {
      custBadgeEl.textContent = "تجزئة";
      custBadgeEl.className = "badge badge-muted";
    }
    if (priceModeEl) priceModeEl.textContent = "أسعار التجزئة";
    if (fmtThermal80) fmtThermal80.checked = true;
  }

    renderQuickCashChips(grandTotal);
  updateCheckoutCalculations();

  // Populate Commercial Register selector
  const regSelect = document.getElementById("checkoutCommercialRegister");
  if (regSelect) {
    const activeId = localStorage.getItem("librairiepro_active_register_id");
    const activeRegs = (COMMERCIAL_REGISTERS || []).filter(r => r.isActive !== false);
    if (activeRegs.length > 0) {
      regSelect.innerHTML = activeRegs.map(r => {
        const isSel = (activeId && String(r.id) === String(activeId)) || (!activeId && r.isDefault);
        return `<option value="${r.id}" ${isSel ? 'selected' : ''}>${r.invoicePrefix || 'R1'} - ${escapeHtml(r.tradeName)} (${r.code})</option>`;
      }).join("");
    } else {
      regSelect.innerHTML = `<option value="">السجل التجاري الافتراضي (CR-01)</option>`;
    }
  }

  const modal = document.getElementById("posCheckoutModal");
  if (modal) modal.classList.remove("hidden");
  setTimeout(() => {
    if (paidInput) {
      paidInput.focus();
      paidInput.select();
    }
  }, 100);
}

function closeCheckoutModal() {
  const m = document.getElementById("posCheckoutModal");
  if (m) m.classList.add("hidden");
  const bc = document.getElementById("barcodeInput");
  if (bc) bc.focus();
}

function renderQuickCashChips(total) {
  const container = document.getElementById("quickCashChips");
  if (!container) return;

  const chips = [
    { label: "المبلغ تمامًا", val: total },
    { label: "+100 DA", val: Math.ceil(total / 100) * 100 },
    { label: "+200 DA", val: Math.ceil(total / 200) * 200 },
    { label: "+500 DA", val: Math.ceil(total / 500) * 500 },
    { label: "+1000 DA", val: Math.ceil(total / 1000) * 1000 },
    { label: "+2000 DA", val: Math.ceil(total / 2000) * 2000 }
  ];

  const unique = [];
  const seen = new Set();
  chips.forEach(c => {
    if (c.val >= total && !seen.has(c.val)) {
      seen.add(c.val);
      unique.push(c);
    }
  });

  container.innerHTML = unique.map(c => `
    <button type="button" class="quick-cash-chip" onclick="setCheckoutPaid(${c.val})">
      ${c.label} (${formatNumber(c.val)})
    </button>
  `).join("");
}

function setCheckoutPaid(amount) {
  const input = document.getElementById("checkoutPaidAmount");
  if (input) {
    input.value = Number(amount).toFixed(2);
    updateCheckoutCalculations();
    input.focus();
  }
}

function updateCheckoutCalculations() {
  const total = getCartGrandTotal();
  const paid = parseFloat(document.getElementById("checkoutPaidAmount")?.value) || 0;

  const debtEl = document.getElementById("checkoutRemainingDebt");
  const changeEl = document.getElementById("checkoutChangeReturn");
  const boxChange = document.getElementById("boxChangeReturn");
  const boxDebt = document.getElementById("boxRemainingDebt");

  if (paid >= total) {
    const change = paid - total;
    if (debtEl) {
      debtEl.textContent = "0.00 DA";
      debtEl.style.color = "var(--text-muted)";
    }
    if (changeEl) {
      changeEl.textContent = formatCurrency(change);
      changeEl.style.color = "#16a34a";
    }
    if (boxDebt) boxDebt.style.opacity = "0.5";
    if (boxChange) boxChange.style.opacity = "1";
  } else {
    const debt = total - paid;
    if (debtEl) {
      debtEl.textContent = formatCurrency(debt);
      debtEl.style.color = "#dc2626";
    }
    if (changeEl) {
      changeEl.textContent = "0.00 DA";
      changeEl.style.color = "var(--text-muted)";
    }
    if (boxDebt) boxDebt.style.opacity = "1";
    if (boxChange) boxChange.style.opacity = "0.5";
  }
}

function onCheckoutPaymentMethodChanged() {
  const method = document.getElementById("checkoutPaymentMethod")?.value || "CASH";
  const paidInput = document.getElementById("checkoutPaidAmount");
  const total = getCartGrandTotal();
  if (method === "CREDIT") {
    // In credit sale, initial paid can be 0 or partial
    if (paidInput && Number(paidInput.value) === total) {
      paidInput.value = "0.00";
      updateCheckoutCalculations();
    }
  } else if (method === "CASH" || method === "CARD" || method === "CHEQUE") {
    if (paidInput && Number(paidInput.value) === 0) {
      paidInput.value = total.toFixed(2);
      updateCheckoutCalculations();
    }
  }
}

function handleCheckoutKeydown(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    confirmCheckout(true);
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeCheckoutModal();
  }
}

async function confirmCheckout(andPrint = false) {
  if (IS_SUBMITTING_SALE) return;
  if (!CART.length) {
    toast("السلة فارغة", "warning");
    closeCheckoutModal();
    return;
  }

  const total = getCartGrandTotal();
  const paid = parseFloat(document.getElementById("checkoutPaidAmount")?.value) || 0;
  const paymentMethod = document.getElementById("checkoutPaymentMethod")?.value || "CASH";
  const docFormat = document.querySelector("input[name='checkoutDocFormat']:checked")?.value || "thermal80";
  const docType = document.querySelector("input[name='checkoutDocType']:checked")?.value || "FV";
  const registerId = document.getElementById("checkoutCommercialRegister")?.value;
  const notes = document.getElementById("checkoutNotes")?.value.trim() || null;

  if (registerId) {
    try { localStorage.setItem("librairiepro_active_register_id", registerId); } catch (e) {}
  }

  // Profit Margin and Below-Cost Safeguard Check
  const lossItems = CART.filter(it => !it.isService && it.costPrice > 0 && it.unitPrice < it.costPrice);
  if (lossItems.length > 0) {
    const itemNames = lossItems.map(x => `• ${x.productName} (سعر البيع: ${formatCurrency(x.unitPrice)} < التكلفة: ${formatCurrency(x.costPrice)})`).join("\n");
    if (!confirm(`⚠️ تحذير بيع بأقل من سعر التكلفة:\n${itemNames}\n\nهل أنت متأكد من رغبتك في إتمام عملية البيع رغم الخسارة؟`)) {
      return;
    }
  }

  // Validation
  if (paymentMethod === "CASH" && paid < total && !CURRENT_CUSTOMER) {
    if (!confirm(`المبلغ المدفوع (${formatCurrency(paid)}) أقل من الإجمالي (${formatCurrency(total)}) لعميل نقدي غير مسجل.\nهل تريد تسجيل المبلغ المتبقي (${formatCurrency(total - paid)}) كدين؟`)) {
      document.getElementById("checkoutPaidAmount")?.focus();
      return;
    }
  }

  IS_SUBMITTING_SALE = true;
  const btn1 = document.getElementById("btnConfirmCheckoutOnly");
  const btn2 = document.getElementById("btnConfirmCheckoutAndPrint");
  if (btn1) { btn1.disabled = true; }
  if (btn2) { btn2.disabled = true; btn2.textContent = "جاري الحفظ..."; }

  const payload = {
    customerId: CURRENT_CUSTOMER,
    commercialRegisterId: registerId ? Number(registerId) : null,
    docType: docType,
    items: CART.map(it => ({
      productId: it.productId || null,
      productName: it.productName,
      productSku: it.productSku,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discount: it.discount || 0,
      taxRate: it.taxRate || 0
    })),
    discountAmount: CART_DISCOUNT || 0,
    paymentMethod: paymentMethod,
    paidAmount: paid,
    notes: notes
  };

  try {
    const result = await Api.post("/api/sales", payload);
    toast("تمت عملية البيع بنجاح: " + result.saleNumber, "success");
    LAST_PROCESSED_SALE = result;
    window.__lastSale = result;
    window.__lastSaleId = result.id;

    // Reset Cart & State
    CART = [];
    CART_DISCOUNT = 0;
    renderCart();
    closeCheckoutModal();
    await loadRefData();

    // Print if requested
    if (andPrint) {
      try {
        const reg = await getRegisterForPrint(result.commercialRegisterId);
        executePrintSale(result, reg, { 
          format: docFormat, 
          preview: false, 
          isProforma: (docType === "PF"), 
          isBl: (docType === "BL") 
        });
      } catch (printErr) {
        toast("تم حفظ البيع لكن تعذرت الطباعة التلقائية: " + (printErr.message || printErr), "warning");
      }
    }

    showReceipt(result);
  } catch (err) {
    toast("خطأ في حفظ عملية البيع: " + (err.message || err), "error");
  } finally {
    IS_SUBMITTING_SALE = false;
    if (btn1) btn1.disabled = false;
    if (btn2) { btn2.disabled = false; btn2.textContent = "🖨️ إتمام البيع والطباعة [Enter]"; }
  }
}

/* ===== Shortcut Helper Actions (F1 - F12) ===== */

function startNewSale() {
  if (CART.length > 0) {
    if (!confirm("هل تريد إلغاء السلة الحالية والبدء في بيع جديد؟")) return;
  }
  CART = [];
  CART_DISCOUNT = 0;
  renderCart();
  const custSel = document.getElementById("customerSelect");
  if (custSel) {
    custSel.value = "";
    onCustomerChanged();
  }
  toast("تم بدء بيع جديد [F2]", "info");
  const bc = document.getElementById("barcodeInput");
  if (bc) bc.focus();
}

function editLastItemQty() {
  if (!CART.length) {
    toast("السلة فارغة لتعديل الكمية", "warning");
    return;
  }
  const idx = CART.length - 1;
  const it = CART[idx];
  const newQtyStr = prompt(`تعديل كمية "${it.productName}" [F4]:\nالكمية الحالية: ${it.quantity} ${it.unitSymbol || ''}`, it.quantity);
  if (newQtyStr !== null) {
    const q = parseFloat(newQtyStr);
    if (!isNaN(q) && q > 0) {
      updateQty(idx, q);
      toast(`تم تعديل الكمية إلى ${q}`, "success");
    } else if (q === 0) {
      removeItem(idx);
    } else {
      toast("كمية غير صالحة", "error");
    }
  }
}

function cyclePaymentMethod() {
  const sel = document.getElementById("checkoutPaymentMethod") || document.getElementById("paymentMethod");
  if (!sel) return;
  const methods = ["CASH", "CARD", "CREDIT", "CHEQUE"];
  const labels = { CASH: "نقدي", CARD: "بطاقة", CREDIT: "آجل", CHEQUE: "شيك" };
  const curIdx = methods.indexOf(sel.value);
  const nextIdx = (curIdx + 1) % methods.length;
  sel.value = methods[nextIdx];
  toast(`طريقة الدفع [F6]: ${labels[methods[nextIdx]]}`, "info");
}

function applyDiscountPrompt() {
  if (!CART.length) {
    toast("أضف مواد للسلة أولاً قبل تطبيق التخفيض", "warning");
    return;
  }
  const subtotal = getCartSubtotal();
  const curDisc = CART_DISCOUNT || 0;
  const dStr = prompt(`تطبيق تخفيض إجمالي [F8]\nالمجموع قبل الخصم: ${formatCurrency(subtotal)}\nأدخل قيمة التخفيض بالدينار:`, curDisc);
  if (dStr !== null) {
    const d = parseFloat(dStr);
    if (!isNaN(d) && d >= 0 && d <= subtotal) {
      CART_DISCOUNT = d;
      renderCart();
      toast(`تم تطبيق تخفيض قدره ${formatCurrency(d)}`, "success");
    } else {
      toast("قيمة التخفيض غير صالحة", "error");
    }
  }
}

function previewLastOrCurrentSale() {
  if (window.__lastSale) {
    printSale(window.__lastSale, { preview: true });
  } else if (CART.length > 0) {
    openCheckoutModal();
  } else {
    toast("لا توجد عملية بيع سابقة لمعاينتها", "info");
  }
}

function printLastSaleDirect() {
  if (window.__lastSale) {
    printSale(window.__lastSale, { preview: false, format: "thermal80" });
  } else if (CART.length > 0) {
    openCheckoutModal();
  } else {
    toast("لا توجد عملية بيع سابقة لطباعتها", "info");
  }
}

function showReceipt(sale) {
  window.__lastSaleId = sale.id;
  const body = `
    <div style="text-align:center; margin-bottom:16px;">
      <h2>LibrairiePro</h2>
      <p class="text-muted">فاتورة ${sale.saleNumber}</p>
    </div>
    <table style="width:100%; font-size:13px; margin-bottom:16px;">
      <thead><tr><th>البند / الخدمة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
      <tbody>${sale.items.map(i => `
        <tr>
          <td>${escapeHtml(i.productName)}</td>
          <td>${formatNumber(i.quantity, 2)}</td>
          <td>${formatNumber(i.unitPrice)}</td>
          <td>${formatNumber(i.lineTotal)}</td>
        </tr>`).join("")}</tbody>
    </table>
    <div style="border-top:1px solid #e2e8f0; padding-top:12px; font-size:14px;">
      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
        <span>المجموع:</span><strong>${formatCurrency(sale.subtotal)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
        <span>الضريبة:</span><strong>${formatCurrency(sale.taxAmount)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:18px; color:var(--primary);">
        <span>الإجمالي:</span><strong>${formatCurrency(sale.total)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
        <span>المدفوع:</span><strong>${formatCurrency(sale.paidAmount)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between;">
        <span>الباقي:</span><strong>${formatCurrency(sale.changeAmount)}</strong>
      </div>
    </div>
  `;
  document.getElementById("receiptBody").innerHTML = body;
  document.getElementById("receiptModal").classList.remove("hidden");
}

function closeReceipt() { document.getElementById("receiptModal").classList.add("hidden"); }
function printReceipt() {
  if (window.__lastSaleId) {
    closeReceipt();
    printSale(window.__lastSaleId);
  } else {
    window.print();
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("نقطة البيع (POS)");

  document.getElementById("pageContent").innerHTML = `
    <div class="pos-layout">
      <div class="pos-left">
        <!-- Quick Multiservices Bar (Photocopy, Printing, Research) -->
        <div class="pos-services-section">
          <div class="services-header">
            <div class="services-title">
              <span>📑 خدمات النسخ والطباعة والبحوث</span>
              <small style="color:var(--text-muted); font-weight:normal;">(نقرة سريعة للإضافة)</small>
            </div>
            <a href="/settings.html" style="font-size:11px; color:var(--primary); text-decoration:none; font-weight:600;">⚙️ تعديل الأسعار</a>
          </div>
          <div id="servicesFilterBar" class="services-filter-bar"></div>
          <div id="servicesGrid" class="services-grid"></div>
        </div>

        <input class="form-control" id="barcodeInput" placeholder="📷 امسح الباركود هنا (قارئ الباركود أو Enter)..." style="margin-bottom:8px; font-size:15px; font-weight:700; border: 2px solid var(--accent);" autofocus>
        <input class="form-control" id="searchInput" placeholder="🔍 أو ابحث عن منتج بالاسم / الرمز..." style="margin-bottom:10px;">
        <div id="productGrid" class="product-grid"></div>
      </div>

      <div class="pos-right">
        <div class="card" style="padding:14px; margin-bottom:10px;">
          <label class="form-label">العميل</label>
          <select class="form-control" id="customerSelect" onchange="onCustomerChanged()"></select>
          <div id="selectedCustomerInfo"></div>
          <div id="priceMode" style="font-size:12px; margin-top:4px; color:var(--text-muted);">أسعار التجزئة</div>
        </div>

        <div class="cart-box">
          <div id="cartArea" class="cart-area"></div>
          <div class="cart-totals">
            <div class="total-line"><span>المجموع:</span><strong id="subtotal">0.00 DA</strong></div>
            <div class="total-line"><span>الضريبة:</span><strong id="taxTotal">0.00 DA</strong></div>
            <div class="total-line grand"><span>الإجمالي:</span><strong id="grandTotal">0.00 DA</strong></div>
          </div>
        </div>

        <div class="card" style="padding:14px;">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-bottom:8px;">
            <button type="button" class="btn btn-outline" onclick="clearCart()" title="إفراغ السلة [F2]">
              🗑️ إفراغ [F2]
            </button>
            <button type="button" class="btn btn-outline" onclick="applyDiscountPrompt()" title="تطبيق تخفيض [F8]">
              🏷️ تخفيض [F8]
            </button>
          </div>
          <button type="button" class="btn btn-success" onclick="openCheckoutModal()" style="width:100%; font-size:17px; font-weight:800; padding:12px; display:flex; justify-content:center; align-items:center; gap:8px;">
            <span>✓ إتمام واستلام الدفع [F9]</span>
          </button>
        </div>
      </div>
    </div>

    <!-- POS Shortcuts Reference Bar -->
    <div class="pos-shortcuts-bar">
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F1</span><span>بحث / باركود</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F2</span><span>بيع جديد</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F3</span><span>اختيار العميل</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F4</span><span>تعديل الكمية</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F5</span><span>تحديث البيانات</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F6</span><span>طريقة الدفع</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F7</span><span>قائمة المنتجات</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F8</span><span>تطبيق تخفيض</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F9</span><span>إتمام البيع</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F10</span><span>تأكيد البيع</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F11</span><span>معاينة الفاتورة</span></div>
      <div class="pos-shortcut-badge"><span class="pos-shortcut-key">F12</span><span>طباعة مباشرة</span></div>
    </div>

    <!-- POS Dedicated Checkout Modal -->
    <div id="posCheckoutModal" class="modal-backdrop hidden" style="z-index: 10000;">
      <div class="modal" style="max-width: 580px;">
        <div class="modal-header">
          <div class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:22px;">💰</span>
            <div>
              <div style="font-weight:800; font-size:17px;">إتمام عملية البيع واستلام الدفع</div>
              <small style="font-size:11px; color:var(--text-muted); font-weight:normal;">[F10] تأكيد البيع | [Enter] تأكيد وطباعة | [Esc] إلغاء</small>
            </div>
          </div>
          <button class="modal-close" onclick="closeCheckoutModal()">×</button>
        </div>
        <div class="modal-body" style="padding:16px 20px;">
          <!-- Customer & Doc Type Row -->
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <div>
                <strong id="modalCheckoutCustomerName">عميل نقدي</strong>
                <span id="modalCheckoutCustomerBadge" class="badge badge-muted" style="margin-inline-start:6px;">تجزئة</span>
              </div>
              <div id="modalCheckoutPriceMode" style="font-size:12px; color:var(--text-muted);">أسعار التجزئة</div>
            </div>
            <div style="border-top:1px dashed #cbd5e1; padding-top:8px; margin-bottom:8px;">
              <label class="form-label" style="font-size:12px; font-weight:700; margin-bottom:4px;">🏢 السجل التجاري والترقيم:</label>
              <select class="form-control" id="checkoutCommercialRegister" style="font-size:12px; font-weight:600; padding:6px 10px;"></select>
            </div>
            <div style="border-top:1px dashed #cbd5e1; padding-top:8px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
              <span style="font-size:12px; font-weight:600;">نوع المستند:</span>
              <div style="display:flex; gap:12px; font-size:12px;">
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="radio" name="checkoutDocType" value="FV" checked>
                  <span>🧾 فاتورة بيع (FV)</span>
                </label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="radio" name="checkoutDocType" value="PF">
                  <span>📑 شكلية (PF)</span>
                </label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="radio" name="checkoutDocType" value="BL">
                  <span>📦 تسليم (BL)</span>
                </label>
              </div>
            </div>
            <div style="border-top:1px dashed #cbd5e1; padding-top:8px; margin-top:8px; display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:12px; font-weight:600;">تنسيق الورق للطباعة:</span>
              <div style="display:flex; gap:14px; font-size:12px;">
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="radio" name="checkoutDocFormat" value="thermal80" id="fmtThermal80" checked>
                  <span>🧾 تذكرة حرارية 80mm</span>
                </label>
                <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                  <input type="radio" name="checkoutDocFormat" value="a4" id="fmtA4">
                  <span>📄 فاتورة رسمية A4</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Total & Paid Amounts Grid -->
          <div class="checkout-amount-summary">
            <div class="checkout-stat-box" style="border-color:#3b82f6; background:#eff6ff;">
              <div class="checkout-stat-label">المبلغ الإجمالي المطلوب (Total TTC)</div>
              <div class="checkout-stat-val primary" id="modalCheckoutTotal">0.00 DA</div>
            </div>
            <div class="checkout-stat-box" style="border-color:#0284c7; background:#f0f9ff;">
              <div class="checkout-stat-label">المبلغ المدفوع من العميل (Montant Reçu)</div>
              <input class="form-control" id="checkoutPaidAmount" type="number" step="0.01" min="0"
                style="font-size:22px; font-weight:800; height:44px; text-align:center; color:#0369a1;"
                oninput="updateCheckoutCalculations()"
                onkeydown="handleCheckoutKeydown(event)">
            </div>
          </div>

          <!-- Quick Cash Amount Chips -->
          <div style="margin-bottom:14px;">
            <div style="font-size:11px; color:var(--text-muted); margin-bottom:4px;">دفع سريع بالمبالغ الشائعة:</div>
            <div class="quick-cash-chips" id="quickCashChips"></div>
          </div>

          <!-- Real-Time Calculation: Change Return vs Remaining Debt -->
          <div class="checkout-amount-summary" style="margin-bottom:14px;">
            <div class="checkout-stat-box" id="boxChangeReturn" style="background:#f0fdf4; border-color:#86efac;">
              <div class="checkout-stat-label" style="color:#166534;">المبلغ المستحق للإرجاع (الفكة / Monnaie)</div>
              <div class="checkout-stat-val success" id="checkoutChangeReturn">0.00 DA</div>
            </div>
            <div class="checkout-stat-box" id="boxRemainingDebt" style="background:#fef2f2; border-color:#fca5a5;">
              <div class="checkout-stat-label" style="color:#991b1b;">المتبقي على العميل (دين مسجل / Reste)</div>
              <div class="checkout-stat-val danger" id="checkoutRemainingDebt">0.00 DA</div>
            </div>
          </div>

          <!-- Payment Method & Notes -->
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">طريقة الدفع</label>
              <select class="form-control" id="checkoutPaymentMethod" onchange="onCheckoutPaymentMethodChanged()">
                <option value="CASH">💵 نقدي (Espèces)</option>
                <option value="CARD">💳 بطاقة بنكية / ذهبية (Carte)</option>
                <option value="CREDIT">⏳ بيع بالآجل / دين (Crédit)</option>
                <option value="CHEQUE">📝 شيك بنكي (Chèque)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">ملاحظات الفاتورة (اختياري)</label>
              <input class="form-control" id="checkoutNotes" maxlength="255" placeholder="ملاحظة أو رقم شيك...">
            </div>
          </div>
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between; gap:10px;">
          <button type="button" class="btn btn-outline" onclick="closeCheckoutModal()">إلغاء [Esc]</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-primary" id="btnConfirmCheckoutOnly" onclick="confirmCheckout(false)">
              ✓ إتمام البيع [F10]
            </button>
            <button type="button" class="btn btn-success" id="btnConfirmCheckoutAndPrint" onclick="confirmCheckout(true)" style="font-weight:700;">
              🖨️ إتمام البيع والطباعة [Enter]
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Service Quantity Modal -->
    <div id="serviceQtyModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:440px;">
        <div class="modal-header">
          <div class="modal-title" style="display:flex; align-items:center; gap:8px;">
            <span id="modalServiceIcon" style="font-size:24px;">📄</span>
            <div>
              <div id="modalServiceName">خدمة</div>
              <small id="modalServicePrice" style="color:var(--text-muted); font-size:12px; font-weight:normal;"></small>
            </div>
          </div>
          <button class="modal-close" onclick="closeServiceQtyModal()">×</button>
        </div>
        <div class="modal-body">
          <label class="form-label" style="font-size:14px; font-weight:700;">العدد (الصفحات أو الوحدات):</label>
          <input class="form-control" id="serviceQtyInput" type="number" step="1" min="1" value="1"
            style="font-size:22px; font-weight:800; text-align:center; height:50px;"
            oninput="updateModalTotalPreview()"
            onkeydown="if(event.key==='Enter'){confirmAddService();}">

          <div style="font-size:12px; color:var(--text-muted); margin-top:10px; margin-bottom:4px;">خيارات سريعة:</div>
          <div class="quick-qty-grid">
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(1)">1</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(2)">2</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(5)">5</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(10)">10</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(20)">20</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(50)">50</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(100)">100</button>
            <button type="button" class="quick-qty-btn" onclick="setModalQtyPreset(200)">200</button>
          </div>

          <div style="background:#f1f5f9; padding:12px; border-radius:8px; display:flex; justify-content:space-between; align-items:center; margin-top:12px;">
            <span style="font-weight:600; font-size:14px;">المجموع المقدر:</span>
            <strong id="modalServiceTotalPreview" style="font-size:18px; color:var(--primary);">0.00 DA</strong>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" onclick="closeServiceQtyModal()">إلغاء</button>
          <button type="button" class="btn btn-primary" onclick="confirmAddService()" style="min-width:130px; font-weight:700;">+ إضافة للسلة</button>
        </div>
      </div>
    </div>

    <!-- Receipt Modal -->
    <div id="receiptModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:480px;">
        <div class="modal-header">
          <div class="modal-title">الفاتورة</div>
          <button class="modal-close" onclick="closeReceipt()">×</button>
        </div>
        <div class="modal-body" id="receiptBody"></div>
        <div class="modal-footer">
          <button class="btn btn-outline" onclick="closeReceipt()">إغلاق</button>
          <button class="btn btn-primary" onclick="printReceipt()">🖨 طباعة</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("searchInput").addEventListener("input", debounce(renderProductGrid, 150));
  init().catch(err => toast("خطأ: " + err.message, "error"));
});

/** Handle barcode scanner input (fast keyboard entry ending with Enter) */
/**
 * Handles a barcode scan (Enter press).
 * Uses a reentrancy lock so that a fast double-Enter does not add the same
 * product twice (the async lookup allows a second event to slip through).
 */
async function handleBarcodeEntry(e) {
  if (e.key !== "Enter") return;
  if (IS_SCANNING) return;   // ← prevent concurrent scans
  const input = e.target;
  const code = input.value.trim();
  if (!code) return;

  IS_SCANNING = true;
  input.disabled = true;
  try {
    // First try local product list
    let product = PRODUCTS.find(p =>
      p.barcode === code || p.sku === code || p.isbn === code
    );

    // If not found locally, ask backend
    if (!product) {
      try {
        product = await Api.get("/api/products/barcode/" + encodeURIComponent(code));
      } catch (err) {
        toast("لم يُعثر على المنتج: " + code, "error");
        input.value = "";
        return;
      }
    }

    if (product) {
      addToCart(product.id);
      input.value = "";
    }
  } finally {
    IS_SCANNING = false;
    input.disabled = false;
    input.focus();
  }
}

// Global Keydown & POS Shortcuts Listener (F1 - F12)
window.addEventListener("keydown", async (e) => {
  const barcodeInput = document.getElementById("barcodeInput");
  if (barcodeInput && e.target === barcodeInput && e.key === "Enter") {
    handleBarcodeEntry(e);
    return;
  }

  switch (e.key) {
    case "F1":
      e.preventDefault();
      if (document.activeElement === barcodeInput) {
        document.getElementById("searchInput")?.focus();
      } else {
        barcodeInput?.focus();
        barcodeInput?.select();
      }
      break;

    case "F2":
      e.preventDefault();
      startNewSale();
      break;

    case "F3":
      e.preventDefault();
      document.getElementById("customerSelect")?.focus();
      break;

    case "F4":
      e.preventDefault();
      editLastItemQty();
      break;

    case "F5":
      e.preventDefault();
      toast("جاري تحديث البيانات والمنتجات...", "info");
      await loadRefData();
      renderCart();
      toast("تم تحديث البيانات بنجاح [F5]", "success");
      break;

    case "F6":
      e.preventDefault();
      cyclePaymentMethod();
      break;

    case "F7":
      e.preventDefault();
      document.getElementById("searchInput")?.focus();
      document.getElementById("searchInput")?.select();
      break;

    case "F8":
      e.preventDefault();
      applyDiscountPrompt();
      break;

    case "F9":
      e.preventDefault();
      openCheckoutModal();
      break;

    case "F10":
      e.preventDefault();
      const checkoutModal = document.getElementById("posCheckoutModal");
      if (checkoutModal && !checkoutModal.classList.contains("hidden")) {
        confirmCheckout(false);
      } else if (CART.length > 0) {
        openCheckoutModal();
      }
      break;

    case "F11":
      e.preventDefault();
      previewLastOrCurrentSale();
      break;

    case "F12":
      e.preventDefault();
      printLastSaleDirect();
      break;

    case "Escape":
      if (!document.getElementById("posCheckoutModal")?.classList.contains("hidden")) {
        closeCheckoutModal();
      } else if (!document.getElementById("receiptModal")?.classList.contains("hidden")) {
        closeReceipt();
      } else if (!document.getElementById("serviceQtyModal")?.classList.contains("hidden")) {
        closeServiceQtyModal();
      }
      break;
  }
});

