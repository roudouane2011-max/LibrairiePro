/**
 * LibrairiePro Mobile Application Logic
 * Touch-First PWA for Warehouse Inventory & POS Sales
 * Developed by EL GOLEA DEV
 */

// ─── Configuration & State ───
const CONFIG = {
  TOKEN_KEY: "librairiepro.token",
  USER_KEY: "librairiepro.user",
  SERVER_URL_KEY: "librairiepro.mobile.server_url",
  REGISTER_KEY: "librairiepro.mobile.register_id"
};

let STATE = {
  user: null,
  token: null,
  cart: [],
  warehouses: [],
  registers: [],
  customers: [],
  currentScannedProduct: null,
  html5QrCode: null,
  isCameraRunning: false,
  cameraId: null,
  deferredPrompt: null,
  inventoryItems: [],
  selectedInventoryStatus: ""
};

// ─── API Client Wrapper ───
function getBaseUrl() {
  const custom = localStorage.getItem(CONFIG.SERVER_URL_KEY);
  return (custom && custom.trim()) ? custom.trim().replace(/\/+$/, "") : window.location.origin;
}

async function apiRequest(endpoint, method = "GET", body = null) {
  const token = localStorage.getItem(CONFIG.TOKEN_KEY);
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const url = `${getBaseUrl()}${endpoint}`;
  try {
    const opts = { method, headers };
    if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
      opts.body = JSON.stringify(body);
    }
    const resp = await fetch(url, opts);
    if (resp.status === 401) {
      handleUnauthorized();
      throw new Error("يرجى تسجيل الدخول مجدداً");
    }
    if (!resp.ok) {
      let errMsg = `خطأ ${resp.status}`;
      try {
        const errObj = await resp.json();
        errMsg = errObj.message || errObj.error || errMsg;
      } catch (e) {
        errMsg = await resp.text() || errMsg;
      }
      throw new Error(errMsg);
    }
    const contentType = resp.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await resp.json();
    }
    return await resp.text();
  } catch (err) {
    if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
      updateNetworkStatus(false);
      throw new Error("تعذر الاتصال بالخادم. تحقق من شبكة Wi-Fi أو عنوان IP.");
    }
    throw err;
  }
}

// ─── Toast Notifications ───
function showToast(message, type = "info") {
  const toast = document.getElementById("mobileToast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `mobile-toast ${type} show`;
  setTimeout(() => {
    toast.className = "mobile-toast";
  }, 2800);
}

// ─── Audio & Haptic Feedback ───
function playBeep(freq = 880, durationMs = 120) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (durationMs / 1000));
  } catch (e) { }

  if ("vibrate" in navigator) {
    try { navigator.vibrate(80); } catch (e) { }
  }
}

// ─── Tab Switching ───
function switchTab(tabId) {
  document.querySelectorAll(".tab-view").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));

  const targetTab = document.getElementById(tabId);
  if (targetTab) targetTab.classList.add("active");

  const btnIndex = ["tab-home", "tab-scan", "tab-pos", "tab-inventory", "tab-settings"].indexOf(tabId);
  if (btnIndex >= 0) {
    const navItems = document.querySelectorAll(".nav-item");
    if (navItems[btnIndex]) navItems[btnIndex].classList.add("active");
  }

  // Camera lifecycle: stop camera if leaving scan tab
  if (tabId !== "tab-scan" && STATE.isCameraRunning) {
    stopCamera();
  } else if (tabId === "tab-scan" && !STATE.isCameraRunning) {
    startCamera();
  }

  // Refresh tab data
  if (tabId === "tab-home") loadDashboard();
  if (tabId === "tab-inventory") loadInventoryProducts();
}

// ─── Authentication ───
function checkAuth() {
  const token = localStorage.getItem(CONFIG.TOKEN_KEY);
  const userJson = localStorage.getItem(CONFIG.USER_KEY);
  if (!token || !userJson) {
    openLoginModal();
    return false;
  }
  try {
    STATE.user = JSON.parse(userJson);
    STATE.token = token;
    updateUserUI();
    return true;
  } catch (e) {
    openLoginModal();
    return false;
  }
}

function openLoginModal() {
  document.getElementById("modalLogin").classList.add("open");
}

function closeLoginModal() {
  document.getElementById("modalLogin").classList.remove("open");
}

function handleUnauthorized() {
  localStorage.removeItem(CONFIG.TOKEN_KEY);
  localStorage.removeItem(CONFIG.USER_KEY);
  openLoginModal();
}

async function handleMobileLogin(e) {
  e.preventDefault();
  const usernameInput = document.getElementById("loginUsername").value.trim();
  const passwordInput = document.getElementById("loginPassword").value;

  try {
    const data = await apiRequest("/api/auth/login", "POST", {
      username: usernameInput,
      password: passwordInput
    });

    localStorage.setItem(CONFIG.TOKEN_KEY, data.token);
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify({
      username: data.username,
      fullName: data.fullName,
      roles: data.roles || [],
      permissions: data.permissions || []
    }));

    STATE.token = data.token;
    STATE.user = data;

    closeLoginModal();
    updateUserUI();
    showToast(`مرحباً بك، ${data.fullName || data.username}`, "success");
    initAppData();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function logoutMobileUser() {
  if (confirm("هل تريد بالتأكيد تسجيل الخروج؟")) {
    handleUnauthorized();
    showToast("تم تسجيل الخروج", "info");
  }
}

function updateUserUI() {
  if (!STATE.user) return;
  const name = STATE.user.fullName || STATE.user.username;
  const role = (STATE.user.roles || []).join(", ").replace(/ROLE_/g, "");

  const elWelcome = document.getElementById("welcomeUserName");
  if (elWelcome) elWelcome.textContent = `المستخدم: ${name} (${role})`;

  const elSetUser = document.getElementById("settingsUsername");
  if (elSetUser) elSetUser.textContent = STATE.user.username;

  const elSetFull = document.getElementById("settingsFullName");
  if (elSetFull) elSetFull.textContent = name;

  const elSetRole = document.getElementById("settingsRole");
  if (elSetRole) elSetRole.textContent = role;
}

// ─── Network Health Monitor ───
async function checkNetworkHealth() {
  try {
    const res = await fetch(`${getBaseUrl()}/api/health`, { method: "GET" });
    if (res.ok) {
      updateNetworkStatus(true);
    } else {
      updateNetworkStatus(false);
    }
  } catch (e) {
    updateNetworkStatus(false);
  }
}

function updateNetworkStatus(online) {
  const dot = document.getElementById("statusDot");
  const txt = document.getElementById("statusText");
  if (!dot || !txt) return;

  if (online) {
    dot.className = "status-dot online";
    txt.textContent = "متصل بالخادم";
  } else {
    dot.className = "status-dot";
    txt.textContent = "غير متصل";
  }
}

// ─── Initial App Data Loader ───
async function initAppData() {
  try {
    await Promise.all([
      loadWarehouses(),
      loadCommercialRegisters(),
      loadCustomers(),
      loadDashboard()
    ]);
    checkNetworkHealth();
  } catch (err) {
    console.error("App init error:", err);
  }
}

async function loadWarehouses() {
  try {
    STATE.warehouses = await apiRequest("/api/warehouses?activeOnly=true");
    const sel = document.getElementById("adjustWarehouseSelect");
    if (sel && STATE.warehouses.length) {
      sel.innerHTML = STATE.warehouses.map(w =>
        `<option value="${w.id}">${w.name}${w.isDefault ? " (الافتراضي)" : ""}</option>`
      ).join("");
    }
  } catch (e) {
    STATE.warehouses = [];
  }
}

async function loadCommercialRegisters() {
  try {
    const data = await apiRequest("/api/commercial-registers?activeOnly=true");
    STATE.registers = Array.isArray(data) ? data : (data.content || []);

    const sel = document.getElementById("posRegisterSelect");
    if (sel && STATE.registers.length) {
      const savedRegId = localStorage.getItem(CONFIG.REGISTER_KEY);
      sel.innerHTML = STATE.registers.map(r =>
        `<option value="${r.id}" ${savedRegId == r.id || r.isDefault ? "selected" : ""}>${r.tradeName || r.code}</option>`
      ).join("");

      const active = STATE.registers.find(r => r.id == sel.value) || STATE.registers[0];
      const elReg = document.getElementById("statRegisterName");
      if (elReg && active) elReg.textContent = active.tradeName || active.code;
    }
  } catch (e) {
    STATE.registers = [];
  }
}

async function loadCustomers() {
  try {
    const data = await apiRequest("/api/customers?size=50");
    STATE.customers = data.content || [];
    const sel = document.getElementById("posCustomerSelect");
    if (sel) {
      let opts = '<option value="">زبون عابر (نقدي)</option>';
      STATE.customers.forEach(c => {
        opts += `<option value="${c.id}">${c.name || c.tradeName || c.phone}</option>`;
      });
      sel.innerHTML = opts;
    }
  } catch (e) {
    STATE.customers = [];
  }
}

// ─── Dashboard Stats & Recent Sales ───
async function loadDashboard() {
  try {
    // 1. Today's summary
    const today = new Date().toISOString().split("T")[0];
    const from = `${today}T00:00:00Z`;
    const to = `${today}T23:59:59Z`;

    try {
      const sum = await apiRequest(`/api/sales/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      document.getElementById("statTodaySales").textContent = `${formatNum(sum.totalSalesAmount || 0)} د.ج`;
      document.getElementById("statTodayCount").textContent = `${sum.totalCount || 0} عملية بيع`;
    } catch (e) { }

    // 2. Inventory metrics
    try {
      const invSum = await apiRequest("/api/inventory/summary");
      document.getElementById("statTotalProducts").textContent = invSum.totalProducts || 0;
      document.getElementById("statLowStock").textContent = (invSum.lowStockCount || 0) + (invSum.outOfStockCount || 0);
    } catch (e) { }

    // 3. Recent Sales list
    try {
      const salesPage = await apiRequest("/api/sales?size=6");
      const list = salesPage.content || [];
      const container = document.getElementById("recentSalesList");
      if (container) {
        if (!list.length) {
          container.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:16px; font-size:12px;">لا توجد مبيعات حديثة</div>';
        } else {
          container.innerHTML = list.map(s => `
            <div class="cart-item" style="padding:10px 12px;">
              <div class="cart-item-desc">
                <div class="cart-item-name">فاتورة #${s.saleNumber || s.id}</div>
                <div style="font-size:11px; color:var(--text-muted);">${s.customerName || "زبون عابر"} • ${s.paymentMethod || "CASH"}</div>
              </div>
              <div style="text-align:left;">
                <div class="price-tag" style="font-size:14px;">${formatNum(s.total)} د.ج</div>
                <span class="stock-tag ${s.status === 'COMPLETED' ? 'in-stock' : 'low-stock'}">${s.status || 'مكتمل'}</span>
              </div>
            </div>
          `).join("");
        }
      }
    } catch (e) { }
  } catch (err) {
    console.error("Dashboard load failed:", err);
  }
}

// ─── Camera Barcode Scanner ───
async function startCamera() {
  if (STATE.isCameraRunning) return;

  const readerDiv = document.getElementById("reader");
  if (!readerDiv) return;

  try {
    if (!STATE.html5QrCode) {
      STATE.html5QrCode = new Html5Qrcode("reader");
    }

    const config = {
      fps: 15,
      qrbox: { width: 220, height: 140 },
      aspectRatio: 1.0,
      experimentalFeatures: {
        useBarCodeDetectorIfSupported: true
      }
    };

    const cameraMode = { facingMode: "environment" };

    await STATE.html5QrCode.start(
      cameraMode,
      config,
      onBarcodeScanSuccess,
      onBarcodeScanFailure
    );

    STATE.isCameraRunning = true;
    document.getElementById("btnToggleCamera").textContent = "⏹️ إيقاف الكاميرا";
  } catch (err) {
    console.error("Camera start error:", err);
    showToast("تعذر تشغيل الكاميرا. يرجى السماح بالوصول أو إدخال الباركود يدوياً.", "error");
  }
}

async function stopCamera() {
  if (STATE.html5QrCode && STATE.isCameraRunning) {
    try {
      await STATE.html5QrCode.stop();
      STATE.isCameraRunning = false;
      const btn = document.getElementById("btnToggleCamera");
      if (btn) btn.textContent = "📷 تشغيل الكاميرا";
    } catch (e) { }
  }
}

function toggleCamera() {
  if (STATE.isCameraRunning) stopCamera();
  else startCamera();
}

async function switchCameraAngle() {
  if (STATE.isCameraRunning) {
    await stopCamera();
    setTimeout(() => startCamera(), 300);
  }
}

let lastScannedCode = null;
let lastScanTime = 0;

async function onBarcodeScanSuccess(decodedText) {
  const now = Date.now();
  // Prevent duplicate bursts on same barcode within 1.5 seconds
  if (decodedText === lastScannedCode && (now - lastScanTime) < 1500) {
    return;
  }
  lastScannedCode = decodedText;
  lastScanTime = now;

  playBeep(920, 100);
  await lookupBarcode(decodedText);
}

function onBarcodeScanFailure(error) {
  // Silent frame miss
}

async function lookupManualBarcode() {
  const input = document.getElementById("manualBarcodeInput");
  const code = input ? input.value.trim() : "";
  if (!code) {
    showToast("يرجى إدخال الباركود أو الرمز", "error");
    return;
  }
  await lookupBarcode(code);
}

async function lookupBarcode(barcode) {
  try {
    showToast("جاري البحث عن المنتج...", "info");
    const product = await apiRequest(`/api/products/barcode/${encodeURIComponent(barcode)}`);
    if (!product || !product.id) {
      showToast(`المنتج غير موجود بالباركود: ${barcode}`, "error");
      return;
    }

    displayScannedProduct(product);
  } catch (err) {
    showToast(`لم يتم العثور على المنتج: ${err.message}`, "error");
  }
}

function displayScannedProduct(p) {
  STATE.currentScannedProduct = p;

  const card = document.getElementById("scannedProductCard");
  document.getElementById("scannedProdName").textContent = p.name;
  document.getElementById("scannedProdBarcode").textContent = p.barcode || "—";
  document.getElementById("scannedProdSku").textContent = `SKU: ${p.sku || "—"}`;
  document.getElementById("scannedProdPrice").textContent = `${formatNum(p.salePrice)} د.ج`;

  // Cost price (shown for admins/managers)
  const costBox = document.getElementById("scannedProdCostBox");
  if (p.purchasePrice && (hasRole("ADMIN") || hasRole("MANAGER"))) {
    costBox.style.display = "block";
    document.getElementById("scannedProdCost").textContent = `${formatNum(p.purchasePrice)} د.ج`;
  } else {
    costBox.style.display = "none";
  }

  // Stock status badge
  const stock = Number(p.currentStock || 0);
  const minStock = Number(p.minStock || 0);
  const badge = document.getElementById("scannedProdStockBadge");
  badge.textContent = `المخزون: ${stock}`;
  if (stock <= 0) {
    badge.className = "stock-tag out-stock";
  } else if (stock <= minStock) {
    badge.className = "stock-tag low-stock";
  } else {
    badge.className = "stock-tag in-stock";
  }

  card.style.display = "block";
  card.scrollIntoView({ behavior: "smooth" });
}

function addScannedProductToCart() {
  if (!STATE.currentScannedProduct) return;
  addToCart(STATE.currentScannedProduct, 1);
  showToast(`تمت إضافة "${STATE.currentScannedProduct.name}" إلى السلة 🛒`, "success");
}

// ─── Mobile POS Cart Management ───
function addToCart(product, qty = 1) {
  const existing = STATE.cart.find(it => it.product.id === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    STATE.cart.push({
      product: product,
      quantity: qty,
      unitPrice: Number(product.salePrice || 0),
      discount: 0
    });
  }

  playBeep(1040, 80);
  recalculateCart();
}

function updateCartItemQty(productId, delta) {
  const item = STATE.cart.find(it => it.product.id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    STATE.cart = STATE.cart.filter(it => it.product.id !== productId);
  }

  recalculateCart();
}

function clearCart() {
  if (STATE.cart.length && confirm("هل تريد إفراغ سلة البيع؟")) {
    STATE.cart = [];
    recalculateCart();
    showToast("تم إفراغ السلة", "info");
  }
}

function recalculateCart() {
  const container = document.getElementById("cartItemsContainer");
  const summaryBox = document.getElementById("checkoutSummaryBox");
  const btnClear = document.getElementById("btnClearCart");
  const cartBadge = document.getElementById("cartBadge");

  const totalItemsCount = STATE.cart.reduce((sum, it) => sum + it.quantity, 0);

  // Nav badge
  if (totalItemsCount > 0) {
    cartBadge.textContent = totalItemsCount;
    cartBadge.style.display = "flex";
    btnClear.style.display = "block";
    summaryBox.style.display = "block";
  } else {
    cartBadge.style.display = "none";
    btnClear.style.display = "none";
    summaryBox.style.display = "none";
  }

  if (!STATE.cart.length) {
    container.innerHTML = `
      <div style="text-align:center; padding:32px 16px; color:var(--text-muted);">
        <div style="font-size:36px; margin-bottom:8px;">🛒</div>
        <div>سلة المبيعات فارغة</div>
        <div style="font-size:12px; margin-top:4px;">امسح الباركود بالكاميرا أو ابحث عن المنتجات لإضافتها</div>
      </div>
    `;
    return;
  }

  let subtotal = 0;
  container.innerHTML = STATE.cart.map(it => {
    const lineTotal = it.quantity * it.unitPrice;
    subtotal += lineTotal;
    return `
      <div class="cart-item">
        <div class="cart-item-desc">
          <div class="cart-item-name">${escapeHtml(it.product.name)}</div>
          <div class="cart-item-price">${formatNum(it.unitPrice)} د.ج × ${it.quantity} = ${formatNum(lineTotal)} د.ج</div>
        </div>
        <div class="stepper">
          <button class="stepper-btn" onclick="updateCartItemQty(${it.product.id}, -1)">−</button>
          <span class="stepper-val">${it.quantity}</span>
          <button class="stepper-btn" onclick="updateCartItemQty(${it.product.id}, 1)">+</button>
        </div>
      </div>
    `;
  }).join("");

  const discountVal = Number(document.getElementById("posDiscountInput")?.value || 0);
  const grandTotal = Math.max(0, subtotal - discountVal);

  document.getElementById("posSubtotal").textContent = `${formatNum(subtotal)} د.ج`;
  document.getElementById("posGrandTotal").textContent = `${formatNum(grandTotal)} د.ج`;
}

// ─── Quick Search in POS ───
let searchTimer = null;
function handlePosQuickSearch(val) {
  clearTimeout(searchTimer);
  const query = val.trim();
  const resContainer = document.getElementById("posSearchResults");

  if (!query) {
    resContainer.style.display = "none";
    return;
  }

  searchTimer = setTimeout(async () => {
    try {
      const page = await apiRequest(`/api/products?q=${encodeURIComponent(query)}&size=8`);
      const items = page.content || [];
      if (!items.length) {
        resContainer.innerHTML = '<div style="padding:10px; font-size:12px; color:var(--text-muted); text-align:center;">لا توجد نتائج</div>';
      } else {
        resContainer.innerHTML = items.map(p => `
          <div style="padding:10px 12px; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; cursor:pointer;" onclick="addSearchedProductToCart(${p.id})">
            <div>
              <div style="font-size:13px; font-weight:700;">${escapeHtml(p.name)}</div>
              <div style="font-size:11px; color:var(--text-muted);">${p.barcode || "بلا باركود"} • مخزون: ${p.currentStock || 0}</div>
            </div>
            <div class="price-tag" style="font-size:13px;">${formatNum(p.salePrice)} د.ج</div>
          </div>
        `).join("");
      }
      resContainer.style.display = "block";
    } catch (e) {
      resContainer.style.display = "none";
    }
  }, 250);
}

async function addSearchedProductToCart(productId) {
  try {
    const prod = await apiRequest(`/api/products/${productId}`);
    addToCart(prod, 1);
    document.getElementById("posQuickSearchInput").value = "";
    document.getElementById("posSearchResults").style.display = "none";
    showToast(`تمت إضافة "${prod.name}" إلى السلة`, "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ─── Submit Mobile Sale ───
async function submitMobileSale() {
  if (!STATE.cart.length) {
    showToast("السلة فارغة!", "error");
    return;
  }

  const btn = document.getElementById("btnSubmitSale");
  btn.disabled = true;
  btn.textContent = "جاري حفظ الفاتورة...";

  try {
    const regId = document.getElementById("posRegisterSelect").value;
    const custId = document.getElementById("posCustomerSelect").value;
    const paymentMethod = document.getElementById("posPaymentMethod").value;
    const discountVal = Number(document.getElementById("posDiscountInput").value || 0);

    const subtotal = STATE.cart.reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
    const grandTotal = Math.max(0, subtotal - discountVal);

    const payload = {
      customerId: custId ? Number(custId) : null,
      commercialRegisterId: regId ? Number(regId) : null,
      paymentMethod: paymentMethod,
      discountAmount: discountVal,
      paidAmount: grandTotal,
      notes: "فاتورة تطبيق الهاتف الذكي (Mobile POS)",
      items: STATE.cart.map(it => ({
        productId: it.product.id,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        discount: it.discount || 0
      }))
    };

    const res = await apiRequest("/api/sales", "POST", payload);

    playBeep(1200, 250);
    showToast("تم حفظ الفاتورة وإتمام البيع بنجاح! 🎉", "success");

    // Open receipt modal
    openReceiptModal(res);

    // Reset cart
    STATE.cart = [];
    document.getElementById("posDiscountInput").value = 0;
    recalculateCart();
    loadDashboard();
  } catch (err) {
    showToast(`فشل إتمام البيع: ${err.message}`, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "✅ إتمام البيع وإصدار الفاتورة";
  }
}

// ─── Receipt Modal & WhatsApp Share ───
let currentReceiptData = null;

function openReceiptModal(sale) {
  currentReceiptData = sale;
  const container = document.getElementById("receiptDetails");
  if (!container) return;

  const itemsHtml = (sale.items || []).map(it => `
    <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
      <span>${escapeHtml(it.productName)} × ${it.quantity}</span>
      <span>${formatNum(it.lineTotal || (it.quantity * it.unitPrice))} د.ج</span>
    </div>
  `).join("");

  container.innerHTML = `
    <div style="text-align:center; font-weight:800; font-size:15px; margin-bottom:8px;">مكتبة جبريط — فاتورة بيع</div>
    <div style="text-align:center; font-size:12px; color:var(--text-muted); margin-bottom:12px;">رقم الفاتورة: #${sale.saleNumber || sale.id}</div>
    <div style="border-top:1px dashed #64748b; margin:8px 0;"></div>
    ${itemsHtml}
    <div style="border-top:1px dashed #64748b; margin:8px 0;"></div>
    <div style="display:flex; justify-content:space-between; font-weight:800; font-size:14px; color:var(--accent-sky);">
      <span>الإجمالي:</span>
      <span>${formatNum(sale.total)} د.ج</span>
    </div>
    <div style="display:flex; justify-content:space-between; font-size:12px; margin-top:4px;">
      <span>طريقة الدفع:</span>
      <span>${sale.paymentMethod || "نقداً"}</span>
    </div>
    <div style="text-align:center; font-size:11px; color:var(--text-muted); margin-top:10px;">شكراً لزيارتكم! مرحباً بكم دائماً</div>
  `;

  document.getElementById("modalReceipt").classList.add("open");
}

function closeReceiptModal() {
  document.getElementById("modalReceipt").classList.remove("open");
}

function shareReceiptWhatsApp() {
  if (!currentReceiptData) return;
  const s = currentReceiptData;
  const itemsText = (s.items || []).map(it => `• ${it.productName} × ${it.quantity} = ${formatNum(it.lineTotal || (it.quantity * it.unitPrice))} د.ج`).join("\n");
  const msg = `*مكتبة جبريط — فاتورة بيع*\nرقم الفاتورة: #${s.saleNumber || s.id}\nالتاريخ: ${new Date().toLocaleDateString('ar-DZ')}\n--------------------\n${itemsText}\n--------------------\n*المجموع الإجمالي: ${formatNum(s.total)} د.ج*\nشكراً لتعاملكم معنا!`;

  const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
}

// ─── Inventory Management Tab ───
let invSearchDebounce = null;
function debounceInventorySearch() {
  clearTimeout(invSearchDebounce);
  invSearchDebounce = setTimeout(loadInventoryProducts, 300);
}

function filterInvStatus(status) {
  STATE.selectedInventoryStatus = status;
  document.getElementById("chipAll").className = status === "" ? "status-indicator active-chip" : "status-indicator";
  document.getElementById("chipLow").className = status === "low" ? "status-indicator active-chip" : "status-indicator";
  document.getElementById("chipOut").className = status === "out" ? "status-indicator active-chip" : "status-indicator";
  loadInventoryProducts();
}

async function loadInventoryProducts() {
  const container = document.getElementById("inventoryListContainer");
  const q = document.getElementById("invSearchInput")?.value.trim() || "";

  try {
    let url = `/api/products?page=0&size=40`;
    if (q) url += `&q=${encodeURIComponent(q)}`;

    const page = await apiRequest(url);
    let items = page.content || [];

    // Client-side filter for chips
    if (STATE.selectedInventoryStatus === "low") {
      items = items.filter(p => Number(p.currentStock) > 0 && Number(p.currentStock) <= Number(p.minStock || 0));
    } else if (STATE.selectedInventoryStatus === "out") {
      items = items.filter(p => Number(p.currentStock) <= 0);
    }

    STATE.inventoryItems = items;

    if (!items.length) {
      container.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:32px;">لا توجد منتجات مطابقة</div>';
      return;
    }

    container.innerHTML = items.map(p => {
      const stock = Number(p.currentStock || 0);
      const minStock = Number(p.minStock || 0);
      let stockClass = "in-stock";
      let stockLabel = `متوفر: ${stock}`;
      if (stock <= 0) {
        stockClass = "out-stock";
        stockLabel = "نفد من المخزن";
      } else if (stock <= minStock) {
        stockClass = "low-stock";
        stockLabel = `منخفض: ${stock}`;
      }

      return `
        <div class="product-card" onclick="openInventoryProductActions(${p.id})">
          <div class="product-info">
            <div class="product-title">${escapeHtml(p.name)}</div>
            <div class="product-meta">
              <span class="barcode-badge">${p.barcode || "بلا باركود"}</span>
              <span>SKU: ${p.sku || "—"}</span>
            </div>
          </div>
          <div class="product-pricing">
            <div class="price-tag">${formatNum(p.salePrice)} د.ج</div>
            <span class="stock-tag ${stockClass}">${stockLabel}</span>
          </div>
        </div>
      `;
    }).join("");
  } catch (err) {
    container.innerHTML = `<div style="text-align:center; color:var(--accent-red); padding:32px;">خطأ: ${err.message}</div>`;
  }
}

function openInventoryProductActions(productId) {
  const p = STATE.inventoryItems.find(it => it.id === productId);
  if (!p) return;

  const choice = confirm(`المنتج: ${p.name}\nالسعر: ${formatNum(p.salePrice)} د.ج\nالمخزون الحالي: ${p.currentStock || 0}\n\nاختر [موافق] لإضافته للسلة 🛒 أو [إلغاء] لتعديل كمية المخزن ✏️`);
  if (choice) {
    addToCart(p, 1);
    showToast(`تمت إضافة "${p.name}" إلى السلة`, "success");
  } else {
    openAdjustStockModal(p);
  }
}

// ─── Adjust Stock Modal ───
let adjustTargetProduct = null;

function openAdjustStockModalForCurrent() {
  if (STATE.currentScannedProduct) {
    openAdjustStockModal(STATE.currentScannedProduct);
  }
}

function openAdjustStockModal(product) {
  adjustTargetProduct = product;
  document.getElementById("adjustModalProdName").textContent = `تعديل مخزون: ${product.name}`;
  document.getElementById("adjustNewQtyInput").value = product.currentStock || 0;
  document.getElementById("adjustReasonInput").value = "جرد سريع عبر الهاتف";
  document.getElementById("modalAdjustStock").classList.add("open");
}

function closeAdjustStockModal() {
  document.getElementById("modalAdjustStock").classList.remove("open");
  adjustTargetProduct = null;
}

async function submitStockAdjustment() {
  if (!adjustTargetProduct) return;

  const newQty = Number(document.getElementById("adjustNewQtyInput").value);
  const whId = document.getElementById("adjustWarehouseSelect").value;
  const reason = document.getElementById("adjustReasonInput").value.trim() || "جرد هاتف محمول";

  if (isNaN(newQty) || newQty < 0) {
    showToast("يرجى إدخال كمية صحيحة", "error");
    return;
  }

  try {
    const payload = {
      productId: adjustTargetProduct.id,
      warehouseId: whId ? Number(whId) : null,
      newQuantity: newQty,
      reason: reason
    };

    await apiRequest("/api/inventory/adjust-to", "POST", payload);

    playBeep(1100, 150);
    showToast("تم تحديث كمية المخزون بنجاح! 📦", "success");

    closeAdjustStockModal();

    // Refresh if in scanner tab
    if (STATE.currentScannedProduct && STATE.currentScannedProduct.id === adjustTargetProduct.id) {
      STATE.currentScannedProduct.currentStock = newQty;
      displayScannedProduct(STATE.currentScannedProduct);
    }

    loadDashboard();
    loadInventoryProducts();
  } catch (err) {
    showToast(`فشل تعديل المخزون: ${err.message}`, "error");
  }
}

// ─── Settings & Server Config ───
function initSettingsUI() {
  const input = document.getElementById("settingsServerUrl");
  if (input) {
    input.value = getBaseUrl();
  }
}

function saveServerUrlConfig() {
  const input = document.getElementById("settingsServerUrl");
  const val = input.value.trim();
  if (!val) {
    localStorage.removeItem(CONFIG.SERVER_URL_KEY);
    showToast("تمت استعادة العنوان الافتراضي للموقع", "info");
  } else {
    localStorage.setItem(CONFIG.SERVER_URL_KEY, val);
    showToast("تم حفظ عنوان الخادم بنجاح", "success");
  }
  checkNetworkHealth();
}

// ─── PWA Installation Helpers ───
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  STATE.deferredPrompt = e;
  const banner = document.getElementById("pwaBanner");
  if (banner) banner.style.display = "flex";
});

function triggerPwaInstall() {
  if (STATE.deferredPrompt) {
    STATE.deferredPrompt.prompt();
    STATE.deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === "accepted") {
        showToast("شكراً لتثبيت التطبيق على هاتفك!", "success");
      }
      STATE.deferredPrompt = null;
      const banner = document.getElementById("pwaBanner");
      if (banner) banner.style.display = "none";
    });
  } else {
    showToast("لتثبيت التطبيق: افتح قائمة خيارات المتصفح (⋮) واختر 'تثبيت التطبيق' أو 'إضافة إلى الشاشة الرئيسية'.", "info");
  }
}

// ─── Utility Functions ───
function formatNum(n) {
  return Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function hasRole(roleName) {
  if (!STATE.user || !STATE.user.roles) return false;
  return STATE.user.roles.includes(`ROLE_${roleName}`) || STATE.user.roles.includes(roleName);
}

// ─── Service Worker Registration & App Lifecycle ───
window.addEventListener("DOMContentLoaded", () => {
  // Register Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js")
      .then(reg => console.log("PWA Service Worker registered:", reg.scope))
      .catch(err => console.warn("PWA Service Worker registration skipped:", err));
  }

  // Install button events
  const btnInstall = document.getElementById("btnInstallPwa");
  if (btnInstall) btnInstall.addEventListener("click", triggerPwaInstall);

  initSettingsUI();

  if (checkAuth()) {
    initAppData();
  }

  // Periodic heartbeat
  setInterval(checkNetworkHealth, 15000);
});
