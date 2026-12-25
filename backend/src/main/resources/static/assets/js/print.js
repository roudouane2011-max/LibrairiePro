/* LibrairiePro - Print helper for invoices, proformas, and vouchers
 * EL GOLEA DEV - Stage 10 Algerian Commercial Registers & Printing Standards
 */

const STORE_INFO = {
  name: "LibrairiePro",
  nameAr: "Ù…ÙƒØªØ¨Ø© LibrairiePro",
  address: "Ø§Ù„Ù…Ù†ÙŠØ¹Ø©ØŒ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±",
  phone: "00213542562194",
  email: "contact@elgoleadev.dz"
};

/**
 * Fetches commercial register details for printing (assigned or active working register).
 */
async function getRegisterForPrint(commercialRegisterId) {
  let reg = null;
  if (commercialRegisterId) {
    try {
      reg = await Api.get("/api/commercial-registers/" + commercialRegisterId);
    } catch (e) { /* fallback */ }
  }
  if (!reg || !reg.tradeName) {
    const activeId = localStorage.getItem("librairiepro_active_register_id");
    if (activeId) {
      try {
        reg = await Api.get("/api/commercial-registers/" + activeId);
      } catch (e) { /* fallback */ }
    }
  }
  if (!reg || !reg.tradeName) {
    try {
      reg = await Api.get("/api/commercial-registers/active");
    } catch (e) { /* fallback */ }
  }

  return reg || {
    tradeName: STORE_INFO.nameAr,
    rcNumber: "â€”",
    nifNumber: "â€”",
    nisNumber: "â€”",
    aiNumber: "â€”",
    address: STORE_INFO.address,
    phone: STORE_INFO.phone
  };
}

/**
 * Generates an offline Base64 QR Code Data URL using QRCode library.
 * Standard: EL GOLEA DEV Retail Master Law
 */
function qrCodeDataUrl(text, size = 95) {
  if (typeof QRCode !== 'undefined') {
    try {
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '-9999px';
      document.body.appendChild(container);
      new QRCode(container, {
        text: String(text || ''),
        width: size,
        height: size,
        colorDark: '#0f172a',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
      const img = container.querySelector('img');
      const canvas = container.querySelector('canvas');
      let url = null;
      if (img && img.src && img.src.startsWith('data:')) {
        url = img.src;
      } else if (canvas) {
        url = canvas.toDataURL('image/png');
      }
      container.remove();
      return url;
    } catch (e) {
      console.warn('qrCodeDataUrl generation error:', e);
    }
  }
  return null;
}

// ==========================================
// 1. FACTURE DE VENTE & FACTURE PROFORMA
// ==========================================

/**
 * Arabic Currency Tafqeet for Algerian Dinars (TTC en toutes lettres).
 */
function tafqeetDZ(amount) {
  if (amount == null || isNaN(amount)) return "";
  const num = Math.round(Number(amount) * 100) / 100;
  const dinars = Math.floor(num);
  const centimes = Math.round((num - dinars) * 100);

  if (dinars === 0 && centimes === 0) return "ØµÙØ± Ø¯ÙŠÙ†Ø§Ø± Ø¬Ø²Ø§Ø¦Ø±ÙŠ";

  function convertGroup(n) {
    const ones = ["", "ÙˆØ§Ø­Ø¯", "Ø§Ø«Ù†Ø§Ù†", "Ø«Ù„Ø§Ø«Ø©", "Ø£Ø±Ø¨Ø¹Ø©", "Ø®Ù…Ø³Ø©", "Ø³ØªØ©", "Ø³Ø¨Ø¹Ø©", "Ø«Ù…Ø§Ù†ÙŠØ©", "ØªØ³Ø¹Ø©"];
    const teens = ["Ø¹Ø´Ø±Ø©", "Ø£Ø­Ø¯ Ø¹Ø´Ø±", "Ø§Ø«Ù†Ø§ Ø¹Ø´Ø±", "Ø«Ù„Ø§Ø«Ø© Ø¹Ø´Ø±", "Ø£Ø±Ø¨Ø¹Ø© Ø¹Ø´Ø±", "Ø®Ù…Ø³Ø© Ø¹Ø´Ø±", "Ø³ØªØ© Ø¹Ø´Ø±", "Ø³Ø¨Ø¹Ø© Ø¹Ø´Ø±", "Ø«Ù…Ø§Ù†ÙŠØ© Ø¹Ø´Ø±", "ØªØ³Ø¹Ø© Ø¹Ø´Ø±"];
    const tens = ["", "", "Ø¹Ø´Ø±ÙˆÙ†", "Ø«Ù„Ø§Ø«ÙˆÙ†", "Ø£Ø±Ø¨Ø¹ÙˆÙ†", "Ø®Ù…Ø³ÙˆÙ†", "Ø³ØªÙˆÙ†", "Ø³Ø¨Ø¹ÙˆÙ†", "Ø«Ù…Ø§Ù†ÙˆÙ†", "ØªØ³Ø¹ÙˆÙ†"];
    const hundreds = ["", "Ù…Ø§Ø¦Ø©", "Ù…Ø¦ØªØ§Ù†", "Ø«Ù„Ø§Ø«Ù…Ø§Ø¦Ø©", "Ø£Ø±Ø¨Ø¹Ù…Ø§Ø¦Ø©", "Ø®Ù…Ø³Ù…Ø§Ø¦Ø©", "Ø³ØªÙ…Ø§Ø¦Ø©", "Ø³Ø¨Ø¹Ù…Ø§Ø¦Ø©", "Ø«Ù…Ø§Ù†Ù…Ø§Ø¦Ø©", "ØªØ³Ø¹Ù…Ø§Ø¦Ø©"];

    let res = [];
    const h = Math.floor(n / 100);
    const rem = n % 100;

    if (h > 0) res.push(hundreds[h]);

    if (rem > 0) {
      if (rem < 10) {
        res.push(ones[rem]);
      } else if (rem < 20) {
        res.push(teens[rem - 10]);
      } else {
        const t = Math.floor(rem / 10);
        const o = rem % 10;
        if (o > 0) res.push(ones[o] + " Ùˆ" + tens[t]);
        else res.push(tens[t]);
      }
    }
    return res.join(" Ùˆ");
  }

  function numberToWords(n) {
    if (n === 0) return "";
    let parts = [];
    const billions = Math.floor(n / 1000000000);
    let rem = n % 1000000000;
    const millions = Math.floor(rem / 1000000);
    rem = rem % 1000000;
    const thousands = Math.floor(rem / 1000);
    const remainder = rem % 1000;

    if (billions > 0) {
      if (billions === 1) parts.push("Ù…Ù„ÙŠØ§Ø±");
      else if (billions === 2) parts.push("Ù…Ù„ÙŠØ§Ø±Ø§Ù†");
      else if (billions >= 3 && billions <= 10) parts.push(convertGroup(billions) + " Ù…Ù„ÙŠØ§Ø±Ø§Øª");
      else parts.push(convertGroup(billions) + " Ù…Ù„ÙŠØ§Ø±Ø§Ù‹");
    }

    if (millions > 0) {
      if (millions === 1) parts.push("Ù…Ù„ÙŠÙˆÙ†");
      else if (millions === 2) parts.push("Ù…Ù„ÙŠÙˆÙ†Ø§Ù†");
      else if (millions >= 3 && millions <= 10) parts.push(convertGroup(millions) + " Ù…Ù„Ø§ÙŠÙŠÙ†");
      else parts.push(convertGroup(millions) + " Ù…Ù„ÙŠÙˆÙ†Ø§Ù‹");
    }

    if (thousands > 0) {
      if (thousands === 1) parts.push("Ø£Ù„Ù");
      else if (thousands === 2) parts.push("Ø£Ù„ÙØ§Ù†");
      else if (thousands >= 3 && thousands <= 10) parts.push(convertGroup(thousands) + " Ø¢Ù„Ø§Ù");
      else parts.push(convertGroup(thousands) + " Ø£Ù„ÙØ§Ù‹");
    }

    if (remainder > 0) {
      parts.push(convertGroup(remainder));
    }

    return parts.join(" Ùˆ");
  }

  let words = numberToWords(dinars) + " Ø¯ÙŠÙ†Ø§Ø± Ø¬Ø²Ø§Ø¦Ø±ÙŠ";
  if (centimes > 0) {
    words += " Ùˆ" + convertGroup(centimes) + " Ø³Ù†ØªÙŠÙ…Ø§Ù‹";
  }
  return words + " ÙÙ‚Ø· Ù„Ø§ ØºÙŠØ±";
}

function parseJsonSafe(val, fallback = null) {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try { return JSON.parse(val); } catch (e) { return fallback; }
}

const MODERN_A4_DEFAULT_CONFIG = {
  paperSize: "A4",
  fontFamily: "Cairo",
  fontSize: 12,
  headerFontSize: 20,
  density: "normal",
  lineHeight: 1.5,
  accentColor: "#1e40af",
  backgroundColor: "#ffffff",
  direction: "rtl",
  headerLayout: "logo-center",
  dateFormat: "dd/MM/yyyy",
  showLogo: true,
  logoPosition: "center",
  logoWidth: 180,
  showStoreName: true,
  showLegalDetails: true, // Removed RC/Regime/Status from Modern A4 header as requested
  showAddress: true,
  showPhone: true,
  showDocTitle: true,
  showDocNumber: true,
  showDate: true,
  showTime: false, // Removed time from header as requested
  showCustomer: true,
  showSubtotal: true,
  showDiscount: true,
  showTax: true,
  showGrandTotal: true,
  showPaidChange: true,
  showPaidAmount: true,
  showRemainingAmount: true,
  showTafqeet: true,
  showNotes: true,
  showBankDetails: true,
  showStamp: false, // Replaced by manager signature in Modern A4
  showManagerSignature: true,
  managerSignatureTitle: "ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±",
  managerSignatureUrl: "",
  showQr: true,
  qrPosition: "footer",
  qrValueSource: "invoiceVerificationPayload",
  showBarcode: true,
  barcode: {
    enabled: true,
    format: "CODE128",
    valueSource: "invoiceNumber",
    position: "footer",
    displayValue: true,
    height: 48,
    widthScale: 2
  },
  showFooter: true,
  footerMessage: "ÙØ§ØªÙˆØ±Ø© Ù…Ø­Ø±Ø±Ø© Ø¨Ø§Ù„Ø¯ÙŠÙ†Ø§Ø± Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ - Ø´ÙƒØ±Ø§Ù‹ Ù„ØªØ¹Ø§Ù…Ù„ÙƒÙ… Ù…Ø¹ Ù…Ø¤Ø³Ø³ØªÙ†Ø§",
  watermark: {
    enabled: true,
    opacity: 0.05,
    size: 380,
    imageUrl: "/assets/img/librairiepro_book_logo_transparent.png",
    position: "center",
    behindContent: true,
    preserveAspectRatio: true
  },
  columns: {
    sku: true,
    name: true,
    qty: true,
    unitPrice: true,
    discount: true,
    tax: true,
    total: true
  },
  blockOffsets: {},
  blockZIndexes: {}
};

function formatInvoiceDate(isoDate, withTime = false) {
  if (!isoDate) return withTime ? { date: "â€”", time: "â€”" } : "â€”";
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return withTime ? { date: String(isoDate), time: "" } : String(isoDate);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const dateStr = `${day}/${month}/${year}`;
    if (!withTime) return dateStr;
    const hours = String(d.getHours()).padStart(2, "0");
    const mins = String(d.getMinutes()).padStart(2, "0");
    return { date: dateStr, time: `${hours}:${mins}` };
  } catch (e) {
    return withTime ? { date: String(isoDate), time: "" } : String(isoDate);
  }
}

function getEffectiveTemplateConfig(sale, opts = {}) {
  // 1. Explicit override passed in options
  if (opts.templateConfig) {
    return Object.assign({}, MODERN_A4_DEFAULT_CONFIG, opts.templateConfig, {
      watermark: Object.assign({}, MODERN_A4_DEFAULT_CONFIG.watermark, opts.templateConfig.watermark || {}),
      columns: Object.assign({}, MODERN_A4_DEFAULT_CONFIG.columns, opts.templateConfig.columns || {})
    });
  }

  // 2. Historical snapshot on the sale entity (immutable record)
  const snap = parseJsonSafe(sale && sale.templateSnapshot);
  if (snap) {
    return Object.assign({}, MODERN_A4_DEFAULT_CONFIG, snap, {
      watermark: Object.assign({}, MODERN_A4_DEFAULT_CONFIG.watermark, snap.watermark || {}),
      columns: Object.assign({}, MODERN_A4_DEFAULT_CONFIG.columns, snap.columns || {})
    });
  }

  // 3. Fallback defaults
  return JSON.parse(JSON.stringify(MODERN_A4_DEFAULT_CONFIG));
}

function resolveTokenValue(token, sale, reg, fallback) {
  if (!token) return fallback || "";
  const custSnap = parseJsonSafe(sale.customerSnapshot);
  const cust = custSnap || sale.customer || {};
  switch (token) {
    case "{{sale.saleNumber}}":
      return sale.saleNumber || fallback || "";
    case "{{sale.date}}":
      return (typeof formatInvoiceDate === "function" ? formatInvoiceDate(sale.createdAt || sale.date).date : (sale.date || fallback || ""));
    case "{{customer.name}}":
      return cust.name || sale.customerName || fallback || "";
    case "{{customer.phone}}":
      return cust.phone || sale.customerPhone || fallback || "";
    case "{{customer.address}}":
      return cust.address || sale.customerAddress || fallback || "";
    case "{{customer.nif}}":
      return cust.nif || cust.nifNumber || sale.customerNif || fallback || "";
    case "{{customer.code}}":
      return cust.code || (sale.customerId ? `CL-${String(sale.customerId).padStart(4, '0')}` : "CL-0005");
    case "{{store.name}}":
      return reg.tradeNameAr || reg.tradeName || STORE_INFO.nameAr || "Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ";
    case "{{store.rc}}":
      return reg.rcNumber || STORE_INFO.rcNumber || "â€”";
    case "{{store.nif}}":
      return reg.nifNumber || STORE_INFO.nifNumber || "â€”";
    case "{{store.nis}}":
      return reg.nisNumber || STORE_INFO.nisNumber || "â€”";
    case "{{store.ai}}":
      return reg.aiNumber || STORE_INFO.aiNumber || "â€”";
    case "{{sale.total}}":
      return (typeof formatNumber === "function" ? formatNumber(sale.totalAmount || sale.total || 0) : sale.total) + " DA";
    case "{{sale.totalInWords}}":
      return (typeof tafqeetDZ === "function" ? tafqeetDZ(Number(sale.totalAmount || sale.total || 0)) : "");
    default:
      return fallback || token;
  }
}

function buildSaleA4(sale, opts = {}) {
  // LEGAL REQUIREMENT: Facture de vente (FV) MUST show prices.
  // Only Bon de Livraison (BL) may hide them.
  const isBlDoc = Boolean(opts.isBl || sale.docType === "BON_LIVRAISON" || sale.docType === "BL");
  if (!isBlDoc) {
    opts = Object.assign({}, opts, { withPrice: true });
  }
  const withPrice = opts.withPrice !== false;
  const isProforma = Boolean(opts.isProforma || sale.docType === "PROFORMA" || sale.docType === "PF");
  const isBl = Boolean(opts.isBl || sale.docType === "BON_LIVRAISON" || sale.docType === "BL");

  // Historical Seller snapshot takes precedence over current DB to prevent alteration
  const regSnap = parseJsonSafe(sale.registerSnapshot);
  const reg = regSnap || opts.register || STORE_INFO;

  const cfg = getEffectiveTemplateConfig(sale, opts);
  const cols = cfg.columns || { sku: true, name: true, qty: true, unitPrice: true, discount: true, tax: true, total: true };

  let docTitle = isProforma ? "ÙØ§ØªÙˆØ±Ø© Ø´ÙƒÙ„ÙŠØ©" : (isBl ? "ÙˆØµÙ„ ØªØ³Ù„ÙŠÙ…" : "ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹");
  if (sale.isCanceled) {
    docTitle += " (Ù…Ù„ØºØ§Ø©)";
  }
  const docNumber = sale.saleNumber || ("INV-" + (sale.id || "0001"));
  const dtInfo = formatInvoiceDate(sale.createdAt || new Date(), true);
  const formattedDate = dtInfo.date;
  const formattedTime = dtInfo.time;

  // Status text
  let statusText = "ØµØ§Ø¯Ø±Ø©";
  let statusColor = "#15803d";
  if (sale.isCanceled) {
    statusText = "Ù…Ù„ØºØ§Ø©";
    statusColor = "#b91c1c";
  } else if (isProforma) {
    statusText = "Ø´ÙƒÙ„ÙŠØ© (Proforma)";
    statusColor = "#0284c7";
  }

  // Watermark parameters
  const wm = cfg.watermark || {};
  const wmEnabled = wm.enabled !== false;
  const wmOpacity = wmEnabled ? (wm.opacity != null ? wm.opacity : 0.05) : 0;
  const wmSize = wm.size || 380;
  const wmUrl = wm.imageUrl || "/assets/img/librairiepro_book_logo_transparent.png";

  // Logos & branding
  const logoUrl = reg.logoUrl || cfg.logoUrl || "/assets/img/librairiepro_book_logo_transparent.png";
  const stampUrl = reg.stampUrl || cfg.stampUrl || "/assets/img/librairiepro_stamp_transparent.png";
  const storeName = reg.tradeNameAr || reg.tradeName || STORE_INFO.nameAr || "Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ";
  const storeActivity = reg.activity || "ÙƒØªØ¨ - Ù‚Ø±Ø·Ø§Ø³ÙŠØ© - Ù„ÙˆØ§Ø²Ù… Ù…Ø¯Ø±Ø³ÙŠØ©";
  const accentColor = cfg.accentColor || "#1e40af";

  // Customer details
  const custSnap = parseJsonSafe(sale.customerSnapshot);
  const customerName = (custSnap && custSnap.name) || sale.customerName || "Ø¹Ù…ÙŠÙ„ Ù†Ù‚Ø¯ÙŠ (Comptoir)";
  const customerAddress = (custSnap && custSnap.address) || sale.customerAddress || "";
  const customerPhone = (custSnap && custSnap.phone) || sale.customerPhone || "";
  const customerNif = (custSnap && custSnap.nif) || sale.customerNif || "";
  const customerRc = (custSnap && custSnap.rc) || sale.customerRc || "";
  const customerCode = (custSnap && custSnap.code) || sale.customerCode || (sale.customerId ? `CL-${String(sale.customerId).padStart(4, '0')}` : "");
  const isRegisteredCustomer = Boolean(sale.customerId || (custSnap && custSnap.id));

  // Build Table Headers dynamically based on template config columns
  let ths = [];
  ths.push(`<th style="width:36px; text-align:center;">Ù…</th>`);
  if (cols.sku) ths.push(`<th style="width:85px; text-align:center;">Ø§Ù„Ø±Ù…Ø²</th>`);
  if (cols.name !== false) ths.push(`<th>Ø§Ù„ØµÙ†Ù</th>`);
  if (cols.qty !== false) ths.push(`<th style="width:65px; text-align:center;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>`);
  if (withPrice) {
    if (cols.unitPrice !== false) ths.push(`<th style="width:95px; text-align:center;">Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©</th>`);
    if (cols.discount !== false) ths.push(`<th style="width:80px; text-align:center;">Ø§Ù„Ø®ØµÙ…</th>`);
    if (cols.tax !== false) ths.push(`<th style="width:85px; text-align:center;">Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©</th>`);
    if (cols.total !== false) ths.push(`<th style="width:105px; text-align:center;">Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹</th>`);
  } else {
    ths.push(`<th style="text-align:center;">Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„Ø§Ø³ØªÙ„Ø§Ù… ÙˆØ§Ù„ÙØ­Øµ</th>`);
  }

  // Build Table Rows
  const itemRows = (sale.items || []).map((i, idx) => {
    let tds = [];
    tds.push(`<td style="text-align:center; font-family:'Almarai'; font-weight:700;">${idx + 1}</td>`);
    if (cols.sku) {
      tds.push(`<td style="text-align:center; font-family:'Almarai'; font-size:11px;">${escapeHtml(i.productSku || 'â€”')}</td>`);
    }
    if (cols.name !== false) {
      tds.push(`<td>
        <strong>${escapeHtml(i.productName)}</strong>
        ${(cols.sku && i.productSku && !cols.sku) ? `<span style="font-size:10px; color:#64748b; font-family:'Almarai'; margin-right:6px;">(${escapeHtml(i.productSku)})</span>` : ''}
      </td>`);
    }
    if (cols.qty !== false) {
      tds.push(`<td style="text-align:center; font-weight:700; font-family:'Almarai';">${formatNumber(i.quantity, 0)}</td>`);
    }
    if (withPrice) {
      const lineDisc = Number(i.discount || 0);
      const lineTax = (i.taxAmount != null) ? Number(i.taxAmount) : (Number(i.lineTotal || 0) * (Number(i.taxRate || 0) / 100));
      const lineTaxDisplay = lineTax > 0 ? formatNumber(lineTax) : "0.00";
      if (cols.unitPrice !== false) tds.push(`<td style="text-align:center; font-family:'Almarai';">${formatNumber(i.unitPrice)}</td>`);
      if (cols.discount !== false) tds.push(`<td style="text-align:center; font-family:'Almarai'; color:${lineDisc > 0 ? '#b91c1c' : '#64748b'};">${lineDisc > 0 ? formatNumber(lineDisc) : '0.00'}</td>`);
      if (cols.tax !== false) tds.push(`<td style="text-align:center; font-family:'Almarai';">${lineTaxDisplay}</td>`);
      if (cols.total !== false) tds.push(`<td style="text-align:center; font-weight:700; font-family:'Almarai';">${formatNumber(i.lineTotal)}</td>`);
    } else {
      tds.push(`<td style="text-align:center; color:#64748b;">â€”</td>`);
    }
    return `<tr>${tds.join("")}</tr>`;
  }).join("");

  // Financial calculations
  const subtotal = Number(sale.subtotal || 0);
  const discountAmount = Number(sale.discountAmount || 0);
  const taxAmount = Number(sale.taxAmount || 0);
  const shippingFee = Number(sale.shippingFee || 0);
  const total = Number(sale.total || 0);
  const paidAmount = Number(sale.paidAmount != null ? sale.paidAmount : (isProforma ? 0 : total));
  const changeAmount = Number(sale.changeAmount || 0);
  const taxPercent = (subtotal > 0 && taxAmount > 0) ? Math.round((taxAmount / subtotal) * 100) : 19;

  // Barcode & QR Code Base64 generation
  let barcodeImg = "";
  if (cfg.showBarcode !== false && (cfg.barcode?.enabled !== false)) {
    const bcUrl = (typeof barcodeDataUrl === "function")
      ? barcodeDataUrl(docNumber, { width: 1.8, height: (cfg.barcode?.height || 42), displayValue: true, fontSize: 11, margin: 2 })
      : null;
    if (bcUrl) {
      barcodeImg = `<img src="${bcUrl}" alt="${escapeHtml(docNumber)}" style="height:48px; width:auto; max-width:160px; object-fit:contain;">`;
    }
  }

  let qrImg = "";
  if (cfg.showQr !== false) {
    const qrPayload = JSON.stringify({
      inv: docNumber,
      date: formattedDate,
      tot: total,
      reg: reg.rcNumber || reg.invoicePrefix || "R1"
    });
    const qrUrl = (typeof qrCodeDataUrl === "function") ? qrCodeDataUrl(qrPayload, 70) : null;
    if (qrUrl) {
      qrImg = `<img src="${qrUrl}" alt="QR" style="width:68px; height:68px; border:1px solid #cbd5e1; border-radius:4px; padding:2px; background:#ffffff;">`;
    }
  }

  const isPreview = Boolean(opts.isInteractivePreview);
  const badge = (inputId, label, isMandatory = false) => {
    if (!isPreview) return "";
    if (isMandatory) {
      return `<div class="preview-block-action-badge" style="background:#047857; cursor:default;" title="Ø¹Ù†ØµØ± Ø¥Ù„Ø²Ø§Ù…ÙŠ Ù…Ø­Ø§Ø³Ø¨ÙŠØ§Ù‹ ÙˆØªØ¬Ø§Ø±ÙŠØ§Ù‹ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø­Ø°ÙÙ‡">${label}</div>`;
    }
    return `<div class="preview-block-action-badge" onclick="event.stopPropagation(); if (typeof window.toggleCustomizerBlock === 'function') window.toggleCustomizerBlock('${inputId}');" title="Ø¥Ø®ÙØ§Ø¡ / Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø³Ù… Ù…Ù† Ø§Ù„ÙØ§ØªÙˆØ±Ø©">${label}</div>`;
  };

  // Helper to extract custom offsets and z-indexes from saved template config
  const offsets = cfg.blockOffsets || {};
  const zIndexes = cfg.blockZIndexes || {};

  const getBlockStyle = (blockId, baseExtra = "") => {
    let s = "";
    if (offsets[blockId]) {
      const off = offsets[blockId];
      const x = off.x || 0;
      const y = off.y || 0;
      if (x !== 0 || y !== 0) {
        s += `transform: translate(${x}px, ${y}px); `;
      }
    }
    if (zIndexes[blockId] != null) {
      s += `z-index: ${zIndexes[blockId]}; position: relative; `;
    }
    return (s + baseExtra).trim();
  };

  return `
    <div class="modern-a4-sheet" style="font-family:'${cfg.fontFamily || 'Almarai'}', 'Almarai', sans-serif; font-size:${cfg.fontSize || 12}px; line-height:${cfg.lineHeight || 1.5}; background:${cfg.backgroundColor || '#ffffff'} !important;">
      
      <!-- Watermark Layer (pure transparent book logo, centered behind content) -->
      ${(wmOpacity > 0 && wmUrl) ? `
        <div class="watermark-bg" data-block-id="watermarkBg" style="width:${wmSize}px; height:${wmSize}px; opacity:${wmOpacity}; background-image:url('${wmUrl}'); ${getBlockStyle('watermarkBg')}"></div>
      ` : ''}

      <!-- Stage 2.1: Header with Dual Symmetrical Book Logos (Right & Left) and Center Store Info -->
      <div class="modern-a4-header ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="headerLogo" style="${getBlockStyle('headerLogo')}">
        ${badge('custShowLogo', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø´Ø¹Ø§Ø±')}
        
        <!-- Right Book Logo -->
        ${(cfg.showLogo !== false) ? `
          <div class="modern-a4-header-logo-right">
            <img src="${logoUrl}" alt="Logo Right" style="height:${cfg.logoWidth ? Math.min(cfg.logoWidth, 85) : 75}px; max-width:125px; object-fit:contain; background:transparent;">
          </div>
        ` : '<div style="width:75px;"></div>'}

        <!-- Center Store Details with Prominent Legal Numbers (RC, NIF, NIS, AI) -->
        <div class="modern-a4-header-store-info">
          ${(cfg.showStoreName !== false) ? `<div class="store-name-title" style="color:${accentColor};">${escapeHtml(storeName)}</div>` : ''}
          <div class="store-activity-sub">${escapeHtml(storeActivity || 'ÙƒØªØ¨ - Ù‚Ø±Ø·Ø§Ø³ÙŠØ© - Ù„ÙˆØ§Ø²Ù… Ù…Ø¯Ø±Ø³ÙŠØ©')}</div>
          
          ${(cfg.showLegalDetails !== false) ? `
            <div class="store-tax-ids-row">
              <span>RC : <strong>${escapeHtml(reg.rcNumber || STORE_INFO.rcNumber || '1234567890123')}</strong></span>
              <span class="store-tax-sep">|</span>
              <span>NIF : <strong>${escapeHtml(reg.nifNumber || STORE_INFO.nifNumber || '098765432109876')}</strong></span>
            </div>
            <div class="store-tax-ids-row">
              <span>NIS : <strong>${escapeHtml(reg.nisNumber || STORE_INFO.nisNumber || '001234567890123')}</strong></span>
              <span class="store-tax-sep">|</span>
              <span>AI : <strong>${escapeHtml(reg.aiNumber || STORE_INFO.aiNumber || '123456789012')}</strong></span>
            </div>
          ` : ''}

          <div class="store-contacts-row">
            ${(cfg.showAddress !== false) ? `<div>ðŸ“ ${escapeHtml(reg.address || STORE_INFO.address || 'Ø´Ø§Ø±Ø¹ Ø§Ù„Ø£Ù…ÙŠØ± Ø¹Ø¨Ø¯ Ø§Ù„Ù‚Ø§Ø¯Ø± - Ø§Ù„Ø¬Ø²Ø§Ø¦Ø± Ø§Ù„Ø¹Ø§ØµÙ…Ø©')}</div>` : ''}
          </div>
          <div class="store-contacts-row">
            ${(cfg.showPhone !== false) ? `<div>ðŸ“ž <span style="font-family:'Almarai'; font-weight:700;">${escapeHtml(reg.phone || STORE_INFO.phone || '0555 12 34 56')}</span></div>` : ''}
          </div>
        </div>

        <!-- Left Book Logo (Mirrored horizontally for balanced crest symmetry) -->
        ${(cfg.showLogo !== false) ? `
          <div class="modern-a4-header-logo-left">
            <img src="${logoUrl}" alt="Logo Left" style="height:${cfg.logoWidth ? Math.min(cfg.logoWidth, 85) : 75}px; max-width:125px; object-fit:contain; background:transparent; transform:scaleX(-1);">
          </div>
        ` : '<div style="width:75px;"></div>'}
      </div>

      <!-- Blue Accent Divider Line -->
      <div style="height:2px; background:${accentColor}; margin-bottom:12px;"></div>

      <!-- Stage 2.2: Unified Centered Title Pill ("ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ Ø±Ù‚Ù… : ......") and Date on Left -->
      <div class="modern-a4-title-row ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="metaCard" style="${getBlockStyle('metaCard')}">
        ${badge(null, 'ðŸ”’ Ø¹Ù†ÙˆØ§Ù† ÙˆØ±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø© â€” Ø¥Ù„Ø²Ø§Ù…ÙŠ Ø¬Ø¨Ø§Ø¦ÙŠØ§Ù‹', true)}
        
        <!-- Center: Unified Title & Number Pill -->
        <div class="modern-a4-title-center-capsule" style="background:${accentColor};">
          <span class="modern-a4-title-text">${escapeHtml(docTitle)} Ø±Ù‚Ù… :</span>
          <span class="modern-a4-number-text">${escapeHtml(docNumber)}</span>
        </div>

        <!-- Left: Date aligned on same horizontal row -->
        ${(cfg.showDate !== false) ? `
          <div class="modern-a4-date-left-box">
            <span>ðŸ“… Ø§Ù„ØªØ§Ø±ÙŠØ® :</span>
            <span style="font-family:'Almarai'; font-size:13px;">${formattedDate}</span>
          </div>
        ` : ''}
      </div>

      <!-- Customer Information Box with QR Code Replacing Cash Customer Icon -->
      ${(cfg.showCustomer !== false) ? `
        <div class="modern-a4-customer-box ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="customerBox" style="${getBlockStyle('customerBox')}">
          ${badge('custShowCustomer', 'âŒ Ø¥Ø®ÙØ§Ø¡ ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ø¹Ù…ÙŠÙ„')}
          <div class="modern-a4-customer-header" style="color:${accentColor};">
            Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„
          </div>
          <div class="modern-a4-customer-body">
            <div style="line-height:1.8; flex:1;">
              <div><strong style="color:#0f172a;">Ø§Ù„Ø§Ø³Ù… :</strong> <span style="font-weight:700; color:#1e293b;">${escapeHtml(customerName)}</span></div>
              ${customerAddress ? `<div><strong style="color:#0f172a;">Ø§Ù„Ø¹Ù†ÙˆØ§Ù† :</strong> <span>${escapeHtml(customerAddress)}</span></div>` : ''}
              ${customerNif ? `<div><strong style="color:#0f172a;">Ø±Ù‚Ù… Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ :</strong> <span style="font-family:'Almarai';">${escapeHtml(customerNif)}</span></div>` : ''}
              ${customerPhone ? `<div><strong style="color:#0f172a;">Ø§Ù„Ù‡Ø§ØªÙ :</strong> <span style="font-family:'Almarai';">${escapeHtml(customerPhone)}</span></div>` : ''}
            </div>
            
            <!-- QR Code directly inside Customer Section -->
            <div class="modern-a4-customer-qr-box">
              ${qrImg ? qrImg : '<div style="font-size:10px; color:#94a3b8; text-align:center;">QR Code</div>'}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Dynamic Custom Fields Section (inserted by user) -->
      ${(cfg.customFields && cfg.customFields.length > 0) ? `
        <div class="modern-a4-custom-fields-bar ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="customFieldsBar" style="${getBlockStyle('customFieldsBar')}">
          ${badge('custCustomFields', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠØ©')}
          <div class="modern-a4-custom-fields-grid">
            ${cfg.customFields.filter(f => f.visible !== false).map(f => {
              const val = resolveTokenValue(f.token, sale, reg, f.sample);
              return `
                <div class="modern-a4-custom-field-item ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="${f.id}" style="${getBlockStyle(f.id)}">
                  <span class="custom-field-lbl">${escapeHtml(f.label)}:</span>
                  <span class="custom-field-val">${escapeHtml(val)}</span>
                  ${isPreview ? `
                    <button type="button" class="custom-field-del-btn" onclick="event.stopPropagation(); if (typeof InvoiceVisualEditor !== 'undefined') InvoiceVisualEditor.deleteCustomField('${f.id}');" title="Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ø­Ù‚Ù„">Ã—</button>
                  ` : ''}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : ''}

      <!-- Products Table -->
      <div class="${isPreview ? 'preview-interactive-block' : ''}" data-block-id="productTable" style="${getBlockStyle('productTable')}">
        ${badge(null, 'ðŸ”’ Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª â€” Ø¥Ù„Ø²Ø§Ù…ÙŠ Ù‚Ø§Ù†ÙˆÙ†ÙŠØ§Ù‹', true)}
        <table class="modern-a4-table">
          <thead>
            <tr style="background:${accentColor};">
              ${ths.join("")}
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>
      </div>

      <!-- Financial Summary & Tafqeet Breakdown -->
      ${withPrice ? `
        <div class="modern-a4-summary-grid ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="summaryGrid" style="${getBlockStyle('summaryGrid')}">
          ${badge('custShowTafqeet', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„ØªÙÙ‚ÙŠØ·')}
          <!-- Left Card: Subtotal, Discount, Tax, Delivery, Grand Total -->
          <div class="modern-a4-summary-card">
            ${(cfg.showSubtotal !== false) ? `
              <div class="sum-row">
                <span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ÙØ±Ø¹ÙŠ</span>
                <span style="font-family:'Almarai'; font-weight:700;">${formatNumber(subtotal)}</span>
              </div>
            ` : ''}
            ${(cfg.showDiscount !== false) ? `
              <div class="sum-row" style="color:${discountAmount > 0 ? '#b91c1c' : '#64748b'};">
                <span>Ø§Ù„Ø®ØµÙ…</span>
                <span style="font-family:'Almarai'; font-weight:700;">${formatNumber(discountAmount)}</span>
              </div>
            ` : ''}
            ${(cfg.showTax !== false) ? `
              <div class="sum-row">
                <span>Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© (${taxPercent}%)</span>
                <span style="font-family:'Almarai'; font-weight:700;">${formatNumber(taxAmount)}</span>
              </div>
            ` : ''}
            <div class="sum-row">
              <span>Ù…ØµØ§Ø±ÙŠÙ Ø§Ù„ØªÙˆØµÙŠÙ„</span>
              <span style="font-family:'Almarai'; font-weight:700;">${formatNumber(shippingFee)}</span>
            </div>
            ${(cfg.showGrandTotal !== false) ? `
              <div class="sum-grand" style="background:${accentColor};">
                <span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ</span>
                <span style="font-family:'Almarai';">${formatNumber(total)}</span>
              </div>
            ` : ''}
          </div>

          <!-- Right Card: Paid, Remaining, Tafqeet -->
          <div class="modern-a4-summary-card" style="padding:10px 14px; display:flex; flex-direction:column; justify-content:space-between;">
            ${(!isProforma && cfg.showPaidAmount !== false) ? `
              <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:12px;">
                <strong style="color:#0f172a;">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹</strong>
                <span style="font-family:'Almarai'; font-weight:700; font-size:13px; color:#15803d;">${formatNumber(paidAmount)}</span>
              </div>
            ` : ''}
            ${(!isProforma && cfg.showRemainingAmount !== false) ? `
              <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:12px;">
                <strong style="color:#0f172a;">Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ Ù„Ù„Ø¹Ù…ÙŠÙ„</strong>
                <span style="font-family:'Almarai'; font-weight:700; font-size:13px; color:${changeAmount > 0 ? '#0284c7' : '#64748b'};">${formatNumber(changeAmount)}</span>
              </div>
            ` : ''}
            ${(cfg.showTafqeet !== false) ? `
              <div style="border-top:1px dashed #bfdbfe; padding-top:6px; margin-top:auto;">
                <div style="font-size:11px; font-weight:700; color:${accentColor}; margin-bottom:2px;">Ø§Ù„Ù…Ø¨Ù„Øº Ø¨Ø§Ù„Ø­Ø±ÙˆÙ</div>
                <div style="font-size:11px; font-weight:700; color:#0f172a; line-height:1.5;">${tafqeetDZ(total)}</div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : `
        <div class="no-price-banner" style="margin-bottom:12px;">
          ðŸ“¦ ÙˆØµÙ„ ØªØ³Ù„ÙŠÙ… Ø¨Ø¶Ø§Ø¹Ø© ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø±Ø³Ù…ÙŠ (Ø¨Ø¯ÙˆÙ† Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø£Ø³Ø¹Ø§Ø±)
        </div>
      `}

      <!-- Bottom Cards: (Barcode + QR) and Terms & Conditions -->
      <div class="modern-a4-bottom-cards">
        <!-- Barcode Card (Code 128) -->
        <div class="modern-a4-bottom-card ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="barcodeCard" style="display:flex; align-items:center; justify-content:center; padding:6px 12px; ${getBlockStyle('barcodeCard')}">
          ${badge('custShowBarcode', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯')}
          ${barcodeImg ? `<div style="text-align:center;">${barcodeImg}</div>` : ''}
        </div>

        <!-- Terms & Conditions Card -->
        ${(cfg.showNotes !== false) ? `
          <div class="modern-a4-bottom-card ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="termsBox" style="${getBlockStyle('termsBox')}">
            ${badge('custShowNotes', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø´Ø±ÙˆØ·')}
            <div style="font-weight:700; color:${accentColor}; margin-bottom:3px;">ðŸ›ï¸ Ø´Ø±ÙˆØ· ÙˆØ£Ø­ÙƒØ§Ù… :</div>
            <div style="color:#475569; font-size:10px; line-height:1.5;">
              <div>â€¢ ØªØ³Ø¯ÙŠØ¯ Ø§Ù„Ù…Ø¨Ù„Øº Ø®Ù„Ø§Ù„ 15 ÙŠÙˆÙ… Ù…Ù† ØªØ§Ø±ÙŠØ® Ø§Ù„ÙØ§ØªÙˆØ±Ø©.</div>
              <div>â€¢ ÙÙŠ Ø­Ø§Ù„ Ø§Ù„ØªØ£Ø®Ø± ÙŠØªÙ… Ø§Ø­ØªØ³Ø§Ø¨ ÙÙˆØ§Ø¦Ø¯ ØªØ£Ø®ÙŠØ±ÙŠØ©.</div>
              <div>â€¢ Ù„Ø§ ÙŠØªÙ… Ø§Ø³ØªØ¨Ø¯Ø§Ù„ Ø£Ùˆ Ø¥Ø±Ø¬Ø§Ø¹ Ø§Ù„Ø³Ù„Ø¹ Ø¥Ù„Ø§ ÙÙŠ Ø­Ø§Ù„Ø© ÙˆØ¬ÙˆØ¯ Ø¹ÙŠØ¨ Ù…ØµÙ†Ø¹ÙŠ.</div>
            </div>
          </div>
        ` : '<div></div>'}
      </div>

      <!-- Stage 5: Bank Details in Footer on Single Line (In one line, not stacked) -->
      ${(cfg.showBankDetails !== false && (reg.bankName || reg.bankAccount || reg.ccpAccount)) ? `
        <div class="modern-a4-bank-line-footer ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="bankBox" style="${getBlockStyle('bankBox')}">
          ${badge('custShowBankDetails', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ')}
          <span style="font-weight:800; color:${accentColor};">ðŸ›ï¸ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ :</span>
          <span><strong>Ø§Ù„Ø¨Ù†Ùƒ :</strong> ${escapeHtml(reg.bankName || 'Ø§Ù„Ø¨Ù†Ùƒ Ø§Ù„ÙˆØ·Ù†ÙŠ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ')}</span>
          <span>â€¢</span>
          <span><strong>Ø±Ù‚Ù… Ø§Ù„Ø­Ø³Ø§Ø¨ :</strong> <span style="font-family:'Almarai'; font-weight:700;">${escapeHtml(reg.bankAccount || '002 006 00 123456789 01')}</span></span>
          <span>â€¢</span>
          <span><strong>CCP :</strong> <span style="font-family:'Almarai'; font-weight:700;">${escapeHtml(reg.ccpAccount || '123456789')}</span></span>
        </div>
      ` : ''}

      <!-- Stage 6: Footer Section with Thank You Note + Manager Signature (ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±) -->
      <div class="modern-a4-footer ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="footerNote" style="${getBlockStyle('footerNote')}">
        <!-- Right side: Thank you message -->
        ${(cfg.showFooter !== false) ? `
          <div style="text-align:center; min-width:240px;">
            ${badge('custShowFooter', 'âŒ Ø¥Ø®ÙØ§Ø¡ Ø±Ø³Ø§Ù„Ø© Ø§Ù„ØªØ°ÙŠÙŠÙ„')}
            <div style="font-size:13px; font-weight:800; color:${accentColor};">
              ${escapeHtml(cfg.footerMessage || 'Ø´ÙƒØ±Ø§Ù‹ Ù„ØªØ¹Ø§Ù…Ù„ÙƒÙ… Ù…Ø¹ Ù…Ø¤Ø³Ø³ØªÙ†Ø§')}
            </div>
            <div style="width:160px; height:1px; background:${accentColor}; margin:4px auto;"></div>
            <div style="font-size:11px; color:#475569;">ÙØ§ØªÙˆØ±Ø© Ù…Ø­Ø±Ø±Ø© Ø¨Ø§Ù„Ø¯ÙŠÙ†Ø§Ø± Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ</div>
          </div>
        ` : '<div></div>'}

        <!-- Left side: Manager Signature Box (ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±) -->
        ${(cfg.showManagerSignature !== false || cfg.showStamp !== false) ? `
          <div class="modern-a4-manager-sig-card ${isPreview ? 'preview-interactive-block' : ''}" data-block-id="stampSignature" style="${getBlockStyle('stampSignature')}">
            ${badge('custShowManagerSignature', 'âŒ Ø¥Ø®ÙØ§Ø¡ ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±')}
            <div class="sig-title">${escapeHtml(cfg.managerSignatureTitle || 'ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±')}</div>
            ${cfg.managerSignatureUrl ? `
              <div style="margin-top:6px;">
                <img src="${cfg.managerSignatureUrl}" alt="Signature" style="height:60px; max-width:140px; object-fit:contain; background:transparent;">
              </div>
            ` : `
              <div class="sig-line"></div>
            `}
          </div>
        ` : '<div></div>'}
      </div>
    </div>`;
}

function buildSaleThermal(sale, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const isProforma = Boolean(opts.isProforma || sale.docType === "PROFORMA" || sale.docType === "PF");
  const isBl = Boolean(opts.isBl || sale.docType === "BON_LIVRAISON" || sale.docType === "BL");
  const size = opts.size || "80";

  const regSnap = parseJsonSafe(sale.registerSnapshot);
  const reg = regSnap || opts.register || STORE_INFO;

  const cfg = getEffectiveTemplateConfig(sale, opts);
  const cols = cfg.columns || { name: true, qty: true, unitPrice: true, total: true };

  let docTitle = isProforma ? "ÙØ§ØªÙˆØ±Ø© Ø´ÙƒÙ„ÙŠØ© PROFORMA" : (isBl ? "ÙˆØµÙ„ ØªØ³Ù„ÙŠÙ… BON DE LIVRAISON" : "ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ FACTURE");
  if (sale.isCanceled) docTitle += " (Ù…Ù„ØºØ§Ø©)";
  const docNumber = sale.saleNumber;
  const cls = size === "58" ? "dynamic-invoice-sheet size-58mm" : "dynamic-invoice-sheet size-80mm";

  const itemRows = (sale.items || []).map(i => {
    if (withPrice) {
      return `
        <tr style="border-bottom:1px dashed #e2e8f0;">
          <td style="padding:3px 0;">
            <div><strong>${escapeHtml(i.productName)}</strong></div>
            ${cols.sku && i.productSku ? `<div style="font-size:9px; color:#64748b; font-family:'Almarai';">${escapeHtml(i.productSku)}</div>` : ''}
          </td>
          <td style="text-align:center; padding:3px 0; font-family:'Almarai';">${formatNumber(i.quantity, 0)}Ã—${formatNumber(i.unitPrice, 0)}</td>
          <td style="text-align:left; padding:3px 0; font-weight:700; font-family:'Almarai';">${formatNumber(i.lineTotal, 0)}</td>
        </tr>`;
    } else {
      return `
        <tr style="border-bottom:1px dashed #e2e8f0;">
          <td style="padding:3px 0;"><strong>${escapeHtml(i.productName)}</strong></td>
          <td style="text-align:left; padding:3px 0; font-weight:700;">Ã—${formatNumber(i.quantity, 0)}</td>
        </tr>`;
    }
  }).join("");

  const logoUrl = reg.logoUrl || cfg.logoUrl || "/assets/img/logo-transparent.png";

  return `
    <div class="${cls}" style="font-family:'${cfg.fontFamily || 'Almarai'}', 'Almarai', sans-serif; font-size:${size === '58' ? '10px' : '11px'};">
      <div style="text-align:center;">
        ${(cfg.showLogo !== false) ? `
          <img src="${logoUrl}" alt="Logo" style="max-height:${size === '58' ? '35px' : '45px'}; max-width:90px; object-fit:contain; margin-bottom:4px; background:transparent;">
        ` : ''}
        <div style="font-size:${size === '58' ? '12px' : '14px'}; font-weight:800; color:#0f172a;">${escapeHtml(reg.tradeName)}</div>
        <div style="font-size:9px; color:#475569;">${escapeHtml(reg.address || '')} ${reg.phone ? 'â€¢ Ù‡Ø§ØªÙ: ' + escapeHtml(reg.phone) : ''}</div>
        <div style="font-size:9px; font-family:'Almarai'; margin-top:2px; color:#475569;">
          RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
        </div>
        <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
        <div style="font-weight:800; font-size:${size === '58' ? '11px' : '13px'}; color:#0f172a;">${docTitle}</div>
        ${isProforma ? '<div style="font-size:9px; color:#64748b;">(Ø¹Ø±Ø¶ Ø£Ø³Ø¹Ø§Ø± ØºÙŠØ± Ù†Ù‡Ø§Ø¦ÙŠ)</div>' : ''}
      </div>

      <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
      <div style="font-size:10px; line-height:1.5;">
        <div><strong>Ø±Ù‚Ù…:</strong> <span style="font-family:'Almarai'; font-weight:700;">${escapeHtml(docNumber)}</span></div>
        <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(sale.createdAt)}</div>
        <div><strong>Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(sale.customerName || "Ù†Ù‚Ø¯ÙŠ")}</div>
      </div>

      <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
      <table style="width:100%; border-collapse:collapse; font-size:inherit;">
        <thead>
          <tr style="border-bottom:1px dashed #94a3b8;">
            <th style="text-align:right; padding-bottom:3px;">Ø§Ù„Ù…Ù†ØªØ¬</th>
            ${withPrice ? '<th style="text-align:center; padding-bottom:3px;">Ø§Ù„ÙƒÙ…ÙŠØ©</th><th style="text-align:left; padding-bottom:3px;">Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</th>' : '<th style="text-align:left; padding-bottom:3px;">Ø§Ù„ÙƒÙ…ÙŠØ©</th>'}
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
      ${withPrice ? `
        <div style="font-size:11px; line-height:1.6;">
          ${cfg.showSubtotal !== false ? `<div style="display:flex; justify-content:space-between;"><span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ØµØ§ÙÙŠ:</span><span style="font-family:'Almarai';">${formatNumber(sale.subtotal)}</span></div>` : ''}
          ${cfg.showTax !== false ? `<div style="display:flex; justify-content:space-between;"><span>Ø§Ù„Ø±Ø³Ù… (TVA):</span><span style="font-family:'Almarai';">${formatNumber(sale.taxAmount)}</span></div>` : ''}
          ${(cfg.showDiscount !== false && Number(sale.discountAmount || 0) > 0) ? `<div style="display:flex; justify-content:space-between; color:#b91c1c;"><span>Ø§Ù„Ø®ØµÙ…:</span><span style="font-family:'Almarai';">-${formatNumber(sale.discountAmount)}</span></div>` : ''}
          <div style="display:flex; justify-content:space-between; font-weight:800; font-size:${size === '58' ? '12px' : '14px'}; border-top:1px dashed #94a3b8; padding-top:4px; margin-top:3px;">
            <span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ (TTC):</span>
            <span style="font-family:'Almarai';">${formatNumber(sale.total)} DA</span>
          </div>
          ${(!isProforma && cfg.showPaidChange !== false) ? `
            <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569;"><span>Ø§Ù„Ù…Ø¯ÙÙˆØ¹:</span><span style="font-family:'Almarai';">${formatNumber(sale.paidAmount)}</span></div>
            <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569;"><span>Ø§Ù„Ø¨Ø§Ù‚ÙŠ:</span><span style="font-family:'Almarai';">${formatNumber(sale.changeAmount)}</span></div>
          ` : ''}
        </div>
      ` : `
        <div style="text-align:center; font-weight:700; font-size:10px; padding:4px;">
          Ù†Ø³Ø®Ø© ØªØ³Ù„ÙŠÙ… ÙˆØ§Ø³ØªÙ„Ø§Ù… (Ø¨Ø¯ÙˆÙ† Ø£Ø³Ø¹Ø§Ø±)
        </div>
      `}

      <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
      ${(cfg.showQr !== false) ? `
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; margin:8px 0; padding-top:4px;">
          ${(function() {
            const qrText = 'SSP-INV|' + docNumber + '|' + (Number(sale.total || 0)).toFixed(2) + 'DZD|' + (sale.createdAt || new Date().toISOString()).slice(0, 10) + '|' + (reg.tradeName || 'LibrairiePro');
            const url = (typeof qrCodeDataUrl === 'function') ? qrCodeDataUrl(qrText, size === '58' ? 75 : 90) : null;
            return url ? '<img src="' + url + '" alt="QR" style="width:' + (size === '58' ? '75px' : '90px') + '; height:' + (size === '58' ? '75px' : '90px') + '; display:block; background:#fff; padding:3px; border:1px solid #e2e8f0; border-radius:4px;">' : '';
          })()}
          <div style="font-size:8.5px; color:#64748b; font-weight:700; margin-top:3px;">امسح الرمز للتحقق من الفاتورة</div>
        </div>
        <hr style="border:none; border-top:1px dashed #94a3b8; margin:6px 0;">
      ` : ''}
      <div style="text-align:center; font-size:9px; color:#64748b;">
        ${escapeHtml(cfg.footerMessage || 'Ø´ÙƒØ±Ù‹Ø§ Ù„Ø²ÙŠØ§Ø±ØªÙƒÙ…')}
      </div>
    </div>`;
}

// ==========================================
// 2. THE 4 PAYMENT VOUCHERS (Ø³Ù†Ø¯Ø§Øª Ø§Ù„Ø¯ÙØ¹ Ø§Ù„Ø£Ø±Ø¨Ø¹Ø©)
// ==========================================

/**
 * Ø³Ù†Ø¯ 1: Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¹Ù…ÙŠÙ„ (Bon d'encaissement client)
 */
function buildCustomerReceiptA4(p, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="voucher-a4">
      <div class="header">
        <div>
          <div class="store-name">${escapeHtml(reg.tradeName)}</div>
          <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
          <div class="legal-info" style="font-size:11px; color:#475569;">
            RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
          </div>
        </div>
        <div style="text-align:left;">
          <div class="invoice-title" style="color:#059669;">Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¹Ù…ÙŠÙ„</div>
          <div style="font-size:12px; color:#64748b; font-weight:700;">BON D'ENCAISSEMENT CLIENT</div>
          <div class="invoice-meta">
            <div><strong>Ø±Ù‚Ù… Ø§Ù„Ø³Ù†Ø¯:</strong> REC-CUST-${p.id}</div>
            <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(p.paidAt || p.createdAt)}</div>
          </div>
        </div>
      </div>

      <div class="voucher-details-grid">
        <div><strong>ÙˆØµÙ„Ù†Ø§ Ù…Ù† Ø§Ù„Ø³ÙŠØ¯(Ø©) / Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(p.customerName || 'Ø¹Ù…ÙŠÙ„ Ù†Ù‚Ø¯ÙŠ')}</div>
        <div><strong>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„ØªØ­ØµÙŠÙ„:</strong> ${escapeHtml(p.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ CASH')}</div>
        <div><strong>Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø© / Ø§Ù„Ù…Ø±Ø¬Ø¹:</strong> ${escapeHtml(p.saleNumber || p.reference || 'ØªØ³ÙˆÙŠØ© Ø­Ø³Ø§Ø¨ Ø¹Ù…ÙŠÙ„')}</div>
        <div><strong>Ø§Ù„Ø¨ÙŠØ§Ù† / Ù…Ù„Ø§Ø­Ø¸Ø§Øª:</strong> ${escapeHtml(p.notes || 'ØªØ­ØµÙŠÙ„ Ø¯ÙØ¹Ø© Ù…Ø§Ù„ÙŠØ©')}</div>
      </div>

      ${withPrice ? `
        <div class="voucher-amount-box">
          <div style="font-size:13px; color:#475569;">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ù‚Ø¨ÙˆØ¶ / Montant EncaissÃ©:</div>
          <div class="amount-val">${formatCurrency(p.amount)}</div>
        </div>
      ` : `
        <div class="no-price-banner">
          Ø³Ù†Ø¯ Ø§Ø³ØªÙ„Ø§Ù… Ø±Ø³Ù…ÙŠ Ø¨Ø¯ÙˆÙ† ØªØ­Ø¯ÙŠØ¯ Ø§Ù„Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø§Ù„ÙŠØ©
        </div>
      `}

      <div class="signatures-a4">
        <div class="signature-box">
          <span>ØªÙˆÙ‚ÙŠØ¹ ÙˆØ®ØªÙ… Ø£Ù…ÙŠÙ† Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ / Ø§Ù„Ù…Ø³Ù„Ù‘Ù…</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø£Ù…ÙŠÙ† Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚)</span>
        </div>
        <div class="signature-box">
          <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø¹Ù…ÙŠÙ„ / Ø§Ù„Ø¯Ø§ÙØ¹</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„Ù…ÙˆØ¯Ø¹)</span>
        </div>
      </div>
    </div>`;
}

function buildCustomerReceiptThermal(p, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="invoice-thermal">
      <div class="center">
        <div class="store-name">${escapeHtml(reg.tradeName)}</div>
        <div style="font-size:9px;">RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}</div>
        <hr>
        <div class="bold" style="font-size:13px;">Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¹Ù…ÙŠÙ„</div>
        <div style="font-size:10px;">BON D'ENCAISSEMENT</div>
      </div>
      <hr>
      <div><strong>Ø±Ù‚Ù…:</strong> REC-CUST-${p.id}</div>
      <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(p.paidAt || p.createdAt)}</div>
      <div><strong>Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong> ${escapeHtml(p.customerName || 'Ø¹Ù…ÙŠÙ„')}</div>
      <div><strong>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹:</strong> ${escapeHtml(p.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ')}</div>
      <div><strong>Ø§Ù„Ù…Ø±Ø¬Ø¹:</strong> ${escapeHtml(p.saleNumber || p.reference || 'â€”')}</div>
      <hr>
      ${withPrice ? `
        <div class="center bold" style="font-size:16px; padding:6px; background:#f1f5f9; border-radius:4px;">
          ${formatCurrency(p.amount)}
        </div>
      ` : '<div class="center bold">Ø³Ù†Ø¯ Ø§Ø³ØªÙ„Ø§Ù… (Ø¨Ø¯ÙˆÙ† Ø³Ø¹Ø±)</div>'}
      <hr>
      <div style="display:flex; justify-content:space-between; font-size:10px; margin-top:12px;">
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚: .........</span>
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø¹Ù…ÙŠÙ„: .........</span>
      </div>
    </div>`;
}

/**
 * Ø³Ù†Ø¯ 2: Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯ (Bon de dÃ©caissement fournisseur)
 */
function buildSupplierPaymentA4(p, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="voucher-a4">
      <div class="header">
        <div>
          <div class="store-name">${escapeHtml(reg.tradeName)}</div>
          <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
          <div class="legal-info" style="font-size:11px; color:#475569;">
            RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
          </div>
        </div>
        <div style="text-align:left;">
          <div class="invoice-title" style="color:#d97706;">Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯</div>
          <div style="font-size:12px; color:#64748b; font-weight:700;">BON DE PAIEMENT FOURNISSEUR</div>
          <div class="invoice-meta">
            <div><strong>Ø±Ù‚Ù… Ø§Ù„Ø³Ù†Ø¯:</strong> PAY-SUP-${p.id}</div>
            <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(p.paidAt || p.createdAt)}</div>
          </div>
        </div>
      </div>

      <div class="voucher-details-grid">
        <div><strong>Ø¯ÙÙØ¹ Ù„Ù„Ù…ÙˆØ±Ù‘Ø¯:</strong> ${escapeHtml(p.supplierName || 'Ù…ÙˆØ±Ø¯')}</div>
        <div><strong>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø³Ø¯Ø§Ø¯:</strong> ${escapeHtml(p.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ CASH')}</div>
        <div><strong>Ø£Ù…Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ / Ø§Ù„ÙØ§ØªÙˆØ±Ø©:</strong> ${escapeHtml(p.poNumber || p.reference || 'ØªØ³ÙˆÙŠØ© Ø¯ÙŠÙ† Ù…ÙˆØ±Ø¯')}</div>
        <div><strong>Ø§Ù„Ø¨ÙŠØ§Ù† / Ù…Ù„Ø§Ø­Ø¸Ø§Øª:</strong> ${escapeHtml(p.notes || 'Ø³Ø¯Ø§Ø¯ Ù…Ø³ØªØ­Ù‚Ø§Øª Ø¨Ø¶Ø§Ø¹Ø©')}</div>
      </div>

      ${withPrice ? `
        <div class="voucher-amount-box" style="border-color:#d97706; background:#fffbeb;">
          <div style="font-size:13px; color:#92400e;">Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹ / Montant DÃ©caissement:</div>
          <div class="amount-val" style="color:#b45309;">${formatCurrency(p.amount)}</div>
        </div>
      ` : `
        <div class="no-price-banner">
          Ø³Ù†Ø¯ ØªÙØ±ÙŠØº ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø¨Ø¶Ø§Ø¹Ø© Ù…ÙˆØ±Ø¯ Ø¨Ø¯ÙˆÙ† Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø£Ø³Ø¹Ø§Ø±
        </div>
      `}

      <div class="signatures-a4">
        <div class="signature-box">
          <span>Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø© / Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„)</span>
        </div>
        <div class="signature-box">
          <span>ØªÙˆÙ‚ÙŠØ¹ ÙˆØ§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ù…ÙˆØ±Ù‘Ø¯</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„Ù…Ø³ØªÙ„Ù…)</span>
        </div>
      </div>
    </div>`;
}

function buildSupplierPaymentThermal(p, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="invoice-thermal">
      <div class="center">
        <div class="store-name">${escapeHtml(reg.tradeName)}</div>
        <div style="font-size:9px;">RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}</div>
        <hr>
        <div class="bold" style="font-size:13px;">Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯</div>
        <div style="font-size:10px;">PAIEMENT FOURNISSEUR</div>
      </div>
      <hr>
      <div><strong>Ø±Ù‚Ù…:</strong> PAY-SUP-${p.id}</div>
      <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(p.paidAt || p.createdAt)}</div>
      <div><strong>Ø§Ù„Ù…ÙˆØ±Ø¯:</strong> ${escapeHtml(p.supplierName || 'Ù…ÙˆØ±Ø¯')}</div>
      <div><strong>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø¯ÙØ¹:</strong> ${escapeHtml(p.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ')}</div>
      <div><strong>Ø§Ù„Ù…Ø±Ø¬Ø¹:</strong> ${escapeHtml(p.poNumber || p.reference || 'â€”')}</div>
      <hr>
      ${withPrice ? `
        <div class="center bold" style="font-size:16px; padding:6px; background:#fef3c7; border-radius:4px;">
          ${formatCurrency(p.amount)}
        </div>
      ` : '<div class="center bold">Ø³Ù†Ø¯ Ø¯ÙØ¹ (Ø¨Ø¯ÙˆÙ† Ø³Ø¹Ø±)</div>'}
      <hr>
      <div style="display:flex; justify-content:space-between; font-size:10px; margin-top:12px;">
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚: .........</span>
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…ÙˆØ±Ø¯: .........</span>
      </div>
    </div>`;
}

/**
 * Ø³Ù†Ø¯ 3: Ø³Ù†Ø¯ ØµØ±Ù Ù…ØµØ±ÙˆÙ (Bon de dÃ©pense)
 */
function buildExpenseA4(exp, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="voucher-a4">
      <div class="header">
        <div>
          <div class="store-name">${escapeHtml(reg.tradeName)}</div>
          <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
          <div class="legal-info" style="font-size:11px; color:#475569;">
            RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
          </div>
        </div>
        <div style="text-align:left;">
          <div class="invoice-title" style="color:#dc2626;">Ø³Ù†Ø¯ ØµØ±Ù Ù…ØµØ±ÙˆÙ</div>
          <div style="font-size:12px; color:#64748b; font-weight:700;">BON DE DÃ‰PENSE</div>
          <div class="invoice-meta">
            <div><strong>Ø±Ù‚Ù… Ø§Ù„Ø¥Ø°Ù†:</strong> ${escapeHtml(exp.expenseNumber || ('EXP-' + exp.id))}</div>
            <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(exp.expenseDate || exp.createdAt)}</div>
          </div>
        </div>
      </div>

      <div class="voucher-details-grid">
        <div><strong>Ø¨Ù†Ø¯ Ø§Ù„Ù…ØµØ±ÙˆÙ (SCF Ø§Ù„ØµÙ†Ù 6):</strong> ${escapeHtml(exp.categoryName || 'Ù…ØµØ§Ø±ÙŠÙ ØªØ´ØºÙŠÙ„ÙŠØ©')}</div>
        <div><strong>Ø§Ù„Ù…Ø³ØªÙÙŠØ¯ / Ø§Ù„Ù…ØµØ±ÙˆÙ Ù„Ù‡:</strong> ${escapeHtml(exp.beneficiary || 'Ù…ØµØ±ÙˆÙ Ø¹Ø§Ù…')}</div>
        <div><strong>Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ø³Ø¯Ø§Ø¯:</strong> ${escapeHtml(exp.paymentMethod || 'Ù†Ù‚Ø¯ÙŠ Ù…Ù† Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚')}</div>
        <div><strong>Ø§Ù„Ø¨ÙŠØ§Ù† / Ø§Ù„Ù…Ø¨Ø±Ø±:</strong> ${escapeHtml(exp.notes || 'â€”')}</div>
      </div>

      ${withPrice ? `
        <div class="voucher-amount-box" style="border-color:#dc2626; background:#fef2f2;">
          <div style="font-size:13px; color:#991b1b;">Ù…Ø¨Ù„Øº Ø§Ù„Ù…ØµØ±ÙˆÙ Ø§Ù„ØµØ§Ø¯Ø± / Montant de la dÃ©pense:</div>
          <div class="amount-val" style="color:#b91c1c;">${formatCurrency(exp.amount)}</div>
        </div>
      ` : `
        <div class="no-price-banner">
          Ø³Ù†Ø¯ ØµØ±Ù Ø¯Ø§Ø®Ù„ÙŠ Ø¨Ø¯ÙˆÙ† Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ù‚ÙŠÙ…Ø©
        </div>
      `}

      <div class="signatures-a4">
        <div class="signature-box">
          <span>Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ù…Ø¯ÙŠØ± / Ø§Ù„Ù…Ø­Ø§Ø³Ø¨</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©)</span>
        </div>
        <div class="signature-box">
          <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙÙŠØ¯ Ø§Ù„Ù…Ø³ØªÙ„Ù…</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„Ù…Ø³ØªÙ„Ù…)</span>
        </div>
      </div>
    </div>`;
}

function buildExpenseThermal(exp, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="invoice-thermal">
      <div class="center">
        <div class="store-name">${escapeHtml(reg.tradeName)}</div>
        <div style="font-size:9px;">RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}</div>
        <hr>
        <div class="bold" style="font-size:13px;">Ø³Ù†Ø¯ ØµØ±Ù Ù…ØµØ±ÙˆÙ</div>
        <div style="font-size:10px;">BON DE DÃ‰PENSE</div>
      </div>
      <hr>
      <div><strong>Ø±Ù‚Ù…:</strong> ${escapeHtml(exp.expenseNumber || ('EXP-' + exp.id))}</div>
      <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(exp.expenseDate || exp.createdAt)}</div>
      <div><strong>Ø§Ù„Ø¨Ù†Ø¯:</strong> ${escapeHtml(exp.categoryName || 'Ù…ØµØ±ÙˆÙ')}</div>
      <div><strong>Ø§Ù„Ù…Ø³ØªÙÙŠØ¯:</strong> ${escapeHtml(exp.beneficiary || 'Ø¹Ø§Ù…')}</div>
      <div><strong>Ø§Ù„Ù…Ù„Ø§Ø­Ø¸Ø§Øª:</strong> ${escapeHtml(exp.notes || 'â€”')}</div>
      <hr>
      ${withPrice ? `
        <div class="center bold" style="font-size:16px; padding:6px; background:#fee2e2; border-radius:4px;">
          ${formatCurrency(exp.amount)}
        </div>
      ` : '<div class="center bold">Ø³Ù†Ø¯ ØµØ±Ù (Ø¨Ø¯ÙˆÙ† Ø³Ø¹Ø±)</div>'}
      <hr>
      <div style="display:flex; justify-content:space-between; font-size:10px; margin-top:12px;">
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©: .........</span>
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙÙŠØ¯: .........</span>
      </div>
    </div>`;
}

/**
 * Ø³Ù†Ø¯ 4: Ø³Ù†Ø¯ Ø­Ø±ÙƒØ© Ø®Ø²ÙŠÙ†Ø© (Bon de mouvement de caisse)
 */
function buildCashMovementA4(tx, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  let typeLabel = tx.type;
  if (tx.type === "DEPOSIT") typeLabel = "Ø¥ÙŠØ¯Ø§Ø¹ Ù†Ù‚Ø¯ÙŠ Ø¨Ø§Ù„Ø®Ø²ÙŠÙ†Ø© (EntrÃ©e de fonds)";
  else if (tx.type === "WITHDRAWAL") typeLabel = "Ø³Ø­Ø¨ Ù†Ù‚Ø¯ÙŠ Ù…Ù† Ø§Ù„Ø®Ø²ÙŠÙ†Ø© (Sortie de fonds)";
  else if (tx.type === "ADJUSTMENT") typeLabel = "ØªØ³ÙˆÙŠØ© Ø±ØµÙŠØ¯ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ (Ajustement)";

  return `
    <div class="voucher-a4">
      <div class="header">
        <div>
          <div class="store-name">${escapeHtml(reg.tradeName)}</div>
          <div class="store-info">${escapeHtml(reg.address || '')} | Ù‡Ø§ØªÙ: ${escapeHtml(reg.phone || '')}</div>
          <div class="legal-info" style="font-size:11px; color:#475569;">
            RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}
          </div>
        </div>
        <div style="text-align:left;">
          <div class="invoice-title" style="color:#4f46e5;">Ø³Ù†Ø¯ Ø­Ø±ÙƒØ© ØµÙ†Ø¯ÙˆÙ‚</div>
          <div style="font-size:12px; color:#64748b; font-weight:700;">MOUVEMENT DE CAISSE</div>
          <div class="invoice-meta">
            <div><strong>Ø±Ù‚Ù… Ø§Ù„Ø­Ø±ÙƒØ©:</strong> CSH-TX-${tx.id}</div>
            <div><strong>Ø¬Ù„Ø³Ø© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚:</strong> SESSION #${tx.sessionId || 'â€”'}</div>
            <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(tx.createdAt)}</div>
          </div>
        </div>
      </div>

      <div class="voucher-details-grid">
        <div><strong>Ù†ÙˆØ¹ Ø§Ù„Ø­Ø±ÙƒØ© Ø§Ù„Ù…Ø§Ù„ÙŠØ©:</strong> ${escapeHtml(typeLabel)}</div>
        <div><strong>Ø­Ø³Ø§Ø¨ Ø§Ù„Ø®Ø²ÙŠÙ†Ø© / Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚:</strong> Ø§Ù„Ø­Ø³Ø§Ø¨ #${tx.accountId || 1}</div>
        <div><strong>Ø§Ù„Ù…Ø±Ø¬Ø¹ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ:</strong> ${escapeHtml(tx.reference || 'â€”')}</div>
        <div><strong>Ø§Ù„Ø¨ÙŠØ§Ù† ÙˆØ§Ù„Ø³Ø¨Ø¨:</strong> ${escapeHtml(tx.notes || 'Ø­Ø±ÙƒØ© Ù†Ù‚Ø¯ÙŠØ© Ø¯Ø§Ø®Ù„ÙŠØ©')}</div>
      </div>

      ${withPrice ? `
        <div class="voucher-amount-box" style="border-color:#4f46e5; background:#eef2ff;">
          <div style="font-size:13px; color:#3730a3;">Ù…Ø¨Ù„Øº Ø§Ù„Ø­Ø±ÙƒØ© Ø§Ù„Ù…Ø§Ù„ÙŠØ© / Montant du mouvement:</div>
          <div class="amount-val" style="color:#4338ca;">${formatCurrency(tx.amount)}</div>
          ${tx.balanceAfter !== undefined && tx.balanceAfter !== null ? `
            <div class="amount-words">Ø§Ù„Ø±ØµÙŠØ¯ Ø¨Ø¹Ø¯ Ø§Ù„Ø­Ø±ÙƒØ©: <strong>${formatCurrency(tx.balanceAfter)}</strong></div>
          ` : ''}
        </div>
      ` : `
        <div class="no-price-banner">
          Ø³Ù†Ø¯ Ù†Ù‚Ù„ ÙˆØªØ­ÙˆÙŠÙ„ Ù†Ù‚Ø¯ÙŠ Ø¯ÙˆÙ† Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø±ØµÙŠØ¯
        </div>
      `}

      <div class="signatures-a4">
        <div class="signature-box">
          <span>Ø£Ù…ÙŠÙ† Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ (Ø§Ù„Ù…Ø³Ù„Ù‘Ù…)</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„ØªÙˆÙ‚ÙŠØ¹)</span>
        </div>
        <div class="signature-box">
          <span>Ø§Ù„Ù…Ø³ØªÙ„Ù… / Ø§Ù„Ù…Ø´Ø±Ù (Ø§Ù„Ù…Ø¹ØªÙ…Ø¯)</span>
          <span style="font-size:10px; color:#94a3b8;">(Ø§Ù„ØªÙˆÙ‚ÙŠØ¹)</span>
        </div>
      </div>
    </div>`;
}

function buildCashMovementThermal(tx, opts = {}) {
  const withPrice = opts.withPrice !== false;
  const reg = opts.register || STORE_INFO;

  return `
    <div class="invoice-thermal">
      <div class="center">
        <div class="store-name">${escapeHtml(reg.tradeName)}</div>
        <div style="font-size:9px;">RC: ${escapeHtml(reg.rcNumber || 'â€”')} | NIF: ${escapeHtml(reg.nifNumber || 'â€”')}</div>
        <hr>
        <div class="bold" style="font-size:13px;">Ø³Ù†Ø¯ Ø­Ø±ÙƒØ© ØµÙ†Ø¯ÙˆÙ‚</div>
        <div style="font-size:10px;">MOUVEMENT DE CAISSE</div>
      </div>
      <hr>
      <div><strong>Ø±Ù‚Ù…:</strong> CSH-TX-${tx.id}</div>
      <div><strong>Ø¬Ù„Ø³Ø©:</strong> #${tx.sessionId || 'â€”'}</div>
      <div><strong>Ø§Ù„Ù†ÙˆØ¹:</strong> ${escapeHtml(tx.type)}</div>
      <div><strong>Ø§Ù„ØªØ§Ø±ÙŠØ®:</strong> ${formatDate(tx.createdAt)}</div>
      <div><strong>Ø§Ù„Ø¨ÙŠØ§Ù†:</strong> ${escapeHtml(tx.notes || tx.reference || 'â€”')}</div>
      <hr>
      ${withPrice ? `
        <div class="center bold" style="font-size:16px; padding:6px; background:#e0e7ff; border-radius:4px;">
          ${formatCurrency(tx.amount)}
        </div>
      ` : '<div class="center bold">Ø­Ø±ÙƒØ© ØµÙ†Ø¯ÙˆÙ‚ (Ø¨Ø¯ÙˆÙ† Ø³Ø¹Ø±)</div>'}
      <hr>
      <div style="display:flex; justify-content:space-between; font-size:10px; margin-top:12px;">
        <span>ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚: .........</span>
        <span>Ø§Ø¹ØªÙ…Ø§Ø¯ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©: .........</span>
      </div>
    </div>`;
}

// ==========================================
// ==========================================
// 3. PRINT ENGINE & MODAL DIALOG
// ==========================================

let CURRENT_PRINT_HTML = "";
let CURRENT_PRINT_TITLE = "Ù…Ø³ØªÙ†Ø¯";

/**
 * Execute silent/direct printing via an isolated DOM iframe.
 * Never blocked by browser popup blockers and safe in desktop WebView2.
 */
function executeDirectPrint(innerHtml, docTitle = "Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯") {
  // Remove any stale iframe from a previous print to prevent memory buildup
  // and stale CSS/DOM. Each print creates a fresh, isolated iframe.
  const old = document.getElementById("librairiePrintIframe");
  if (old && old.parentNode) {
    try { old.parentNode.removeChild(old); } catch (e) { /* ignore */ }
  }

  const iframe = document.createElement("iframe");
  iframe.id = "librairiePrintIframe";
  iframe.style.position = "fixed";
  iframe.style.top = "0";
  iframe.style.left = "0";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  iframe.style.zIndex = "-9999";
  document.body.appendChild(iframe);

  toast("Ø¬Ø§Ø±ÙŠ Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ù…Ø³ØªÙ†Ø¯ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©...", "info");

  const printCssUrl = `${window.location.origin}/assets/css/print.css`;
  const mainCssUrl = `${window.location.origin}/assets/css/main.css`;
  const safeTitle = (docTitle || "Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯").replace(/[<>"]/g, "");

  const iframeDoc = iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>${safeTitle}</title>
<link rel="stylesheet" href="${mainCssUrl}">
<link rel="stylesheet" href="${printCssUrl}">
<style>
  body { margin: 0; padding: 0; background: white; color: #000; direction: rtl; font-family: 'Almarai', Tahoma, sans-serif; }
  @media print {
    @page { margin: 4mm; }
  }
</style>
</head>
<body>${innerHtml}</body>
</html>`);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn("Iframe print error, attempting fallback:", e);
      tryFallbackPrint(innerHtml, docTitle);
    }
  }, 450);
}

/** Fallback to window print if iframe is unavailable */
function tryFallbackPrint(innerHtml, docTitle = "Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯") {
  try {
    const win = window.open("", "_blank", "width=900,height=700");
    if (win) {
      const safeTitle = (docTitle || "Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯").replace(/[<>"]/g, "");
      win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>${safeTitle}</title><link rel="stylesheet" href="${window.location.origin}/assets/css/main.css"><link rel="stylesheet" href="${window.location.origin}/assets/css/print.css"></head><body>${innerHtml}</body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 350);
    }
  } catch (err) {
    console.error("Print fallback error:", err);
  }
}

/**
 * Export HTML string or DOM element to a downloadable PDF file using html2pdf.js.
 * Preserves full Arabic typography, RTL alignment, tables, borders, and colors.
 * Fully compatible with offline/LAN deployments and CSP 'self'.
 */
async function exportHtmlToPdf(elementOrHtml, filename = "document", customOpts = {}) {
  const baseName = (filename || "document").replace(/[\/\\?%*:|"<>]/g, '_').replace(/\.pdf$/i, "");
  const safeFilename = (baseName || "document") + ".pdf";

  if (typeof window.html2pdf !== "function") {
    console.warn("html2pdf library is not loaded. Falling back to browser print...");
    toast("Ø¬Ø§Ø±ÙŠ ÙØªØ­ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© Ù„Ø­ÙØ¸ Ø§Ù„Ù…Ø³ØªÙ†Ø¯...", "info");
    const content = typeof elementOrHtml === "string" ? elementOrHtml : elementOrHtml.innerHTML;
    executeDirectPrint(content, baseName);
    return;
  }

  toast("Ø¬Ø§Ø±ÙŠ Ø¥Ù†Ø´Ø§Ø¡ ÙˆØªØ­Ù…ÙŠÙ„ Ù…Ù„Ù PDF...", "info");

  let targetElement;
  let shouldRemoveTarget = false;

  if (typeof elementOrHtml === "string") {
    targetElement = document.createElement("div");
    targetElement.className = "pdf-export-container";
    targetElement.style.position = "fixed";
    targetElement.style.left = "-9999px";
    targetElement.style.top = "0";
    targetElement.style.width = "210mm";
    targetElement.style.backgroundColor = "#ffffff";
    targetElement.style.color = "#000000";
    targetElement.style.direction = "rtl";
    targetElement.style.fontFamily = "'Almarai', 'Almarai', Tahoma, sans-serif";
    targetElement.innerHTML = elementOrHtml;
    document.body.appendChild(targetElement);
    shouldRemoveTarget = true;
  } else if (elementOrHtml instanceof HTMLElement) {
    targetElement = elementOrHtml;
  } else {
    toast("Ù…Ø­ØªÙˆÙ‰ ØºÙŠØ± ØµØ§Ù„Ø­ Ù„ØªØµØ¯ÙŠØ± PDF", "error");
    return;
  }

  const opt = {
    margin: [6, 6, 6, 6],
    filename: safeFilename,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      scrollY: 0,
      scrollX: 0,
      backgroundColor: "#ffffff"
    },
    jsPDF: {
      unit: "mm",
      format: "a4",
      orientation: "portrait"
    },
    pagebreak: {
      mode: ["avoid-all", "css", "legacy"]
    },
    ...customOpts
  };

  try {
    await window.html2pdf().set(opt).from(targetElement).save();
    toast("ØªÙ… ØªÙ†Ø²ÙŠÙ„ Ù…Ù„Ù PDF Ø¨Ù†Ø¬Ø§Ø­: " + safeFilename, "success");
  } catch (err) {
    console.error("html2pdf export failed:", err);
    toast("ØªØ¹Ø°Ø± Ø¥Ù†Ø´Ø§Ø¡ Ù…Ù„Ù PDF ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ØŒ Ø³ÙŠØªÙ… ÙØªØ­ Ù†Ø§ÙØ°Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©...", "warning");
    const content = typeof elementOrHtml === "string" ? elementOrHtml : elementOrHtml.innerHTML;
    executeDirectPrint(content, baseName);
  } finally {
    if (shouldRemoveTarget && targetElement && targetElement.parentNode) {
      try { targetElement.parentNode.removeChild(targetElement); } catch (e) {}
    }
  }
}

/**
 * Downloads the currently rendered print preview as a PDF file.
 */
async function downloadCurrentPdf(title = null) {
  const btn = document.getElementById("downloadPdfBtn");
  const oldText = btn ? btn.innerHTML : "";
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = "â³ Ø¬Ø§Ø±ÙŠ Ø§Ù„ØªÙ†Ø²ÙŠÙ„...";
  }

  try {
    const docTitle = title || CURRENT_PRINT_TITLE || "Ù…Ø³ØªÙ†Ø¯";
    const dateStr = new Date().toISOString().slice(0, 10);
    const safeTitle = docTitle.replace(/[\/\\?%*:|"<>]/g, '_');
    const filename = `${safeTitle}_${dateStr}`;

    const sheet = document.querySelector("#librairiePrintPreviewModal .print-preview-sheet");
    const contentToExport = (sheet && sheet.firstElementChild) ? sheet.firstElementChild : (sheet || CURRENT_PRINT_HTML);

    if (contentToExport) {
      await exportHtmlToPdf(contentToExport, filename);
    } else {
      toast("Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…Ø­ØªÙˆÙ‰ Ù„ØªØµØ¯ÙŠØ±Ù‡ ÙƒÙ…Ù„Ù PDF", "warning");
    }
  } catch (e) {
    console.error("PDF download failed:", e);
    toast("Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªÙ†Ø²ÙŠÙ„ PDF: " + (e.message || e), "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = oldText;
    }
  }
}

/** Legacy alias so existing saveAsPdfHelp callers download the PDF directly */
function saveAsPdfHelp() {
  downloadCurrentPdf();
}

/**
 * Universal print preview modal with Print and true PDF Download actions.
 */
function openPrintPreview(innerHtml, title = "Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©") {
  CURRENT_PRINT_HTML = innerHtml;
  CURRENT_PRINT_TITLE = title;
  let modal = document.getElementById("librairiePrintPreviewModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "librairiePrintPreviewModal";
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="print-preview-container">
      <div class="print-preview-toolbar">
        <h3><span>ðŸ–¨ï¸</span> <span id="printPreviewTitle">${escapeHtml(title)}</span></h3>
        <div class="print-preview-actions">
          <button class="btn btn-primary" onclick="executeDirectPrint(CURRENT_PRINT_HTML, CURRENT_PRINT_TITLE)" style="font-weight:700;">
            ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø¢Ù† (Print)
          </button>
          <button class="btn btn-success" id="downloadPdfBtn" onclick="downloadCurrentPdf()" title="Ø­ÙØ¸ ÙˆØªÙ†Ø²ÙŠÙ„ ÙƒÙ…Ù„Ù PDF">
            ðŸ“¥ ØªÙ†Ø²ÙŠÙ„ ÙƒÙ…Ù„Ù PDF
          </button>
          <button class="btn btn-outline" onclick="closePrintPreview()" style="color:#fff; border-color:#64748b;">
            âœ• Ø¥ØºÙ„Ø§Ù‚
          </button>
        </div>
      </div>
      <div class="print-preview-viewport">
        <div class="print-preview-sheet">
          ${innerHtml}
        </div>
      </div>
    </div>
  `;

  modal.classList.remove("hidden");
}

function closePrintPreview() {
  const m = document.getElementById("librairiePrintPreviewModal");
  if (m) m.classList.add("hidden");
}

/**
 * Universal print dispatch: displays preview or executes direct printing.
 */
function openPrintWindow(innerHtml, options = {}) {
  CURRENT_PRINT_HTML = innerHtml;
  CURRENT_PRINT_TITLE = options.title || "Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…Ø³ØªÙ†Ø¯ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©";
  if (options && options.preview === false) {
    executeDirectPrint(innerHtml, CURRENT_PRINT_TITLE);
  } else {
    // Open preview dialog with instant print and direct PDF download buttons
    openPrintPreview(innerHtml, CURRENT_PRINT_TITLE);
  }
}

/**
 * Universal print options modal for all documents.
 */
function promptPrintOptions({ title, isSale = false, onConfirm }) {
  let modal = document.getElementById("universalPrintModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "universalPrintModal";
    modal.className = "modal-backdrop hidden";
    modal.style.zIndex = "99999";
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal" style="max-width:440px; font-family:inherit;">
      <div class="modal-header">
        <h3 id="upmTitle">${escapeHtml(title || 'Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©')}</h3>
        <button class="btn btn-outline" onclick="closeUniversalPrintModal()">âœ•</button>
      </div>
      <div class="modal-body" style="padding:16px 20px;">
        ${isSale ? `
          <div class="form-group mb-3">
            <label class="form-label">Ù†ÙˆØ¹ Ø§Ù„Ù…Ø³ØªÙ†Ø¯</label>
            <div style="display:flex; gap:10px;">
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="upmDocType" value="FACTURE" checked>
                <span>ðŸ§¾ ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹ Ù†Ù‡Ø§Ø¦ÙŠØ©</span>
              </label>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                <input type="radio" name="upmDocType" value="PROFORMA">
                <span>ðŸ“‘ ÙØ§ØªÙˆØ±Ø© Ø´ÙƒÙ„ÙŠØ© Proforma</span>
              </label>
            </div>
          </div>
        ` : ''}

        <div class="form-group mb-3">
          <label class="form-label">ØªÙ†Ø³ÙŠÙ‚ Ø§Ù„ÙˆØ±Ù‚</label>
          <div style="display:flex; gap:12px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="upmFormat" value="a4" checked>
              <span>ðŸ“„ ÙˆØ±Ù‚Ø© Ø¹Ø§Ø¯ÙŠØ© A4</span>
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="upmFormat" value="thermal80">
              <span>ðŸ§¾ ØªØ°ÙƒØ±Ø© Ø­Ø±Ø§Ø±ÙŠØ© 80mm</span>
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="upmFormat" value="thermal58">
              <span>58mm</span>
            </label>
          </div>
        </div>

        ${isSale ? `
          <div class="form-group mb-3" id="upmTemplateGroup">
            <label class="form-label">Ù†Ù…ÙˆØ°Ø¬ ÙˆØªØµÙ…ÙŠÙ… Ø§Ù„ÙØ§ØªÙˆØ±Ø© A4</label>
            <select class="form-control" id="upmTemplateSelect">
              <option value="MODERN_A4" selected>ðŸ’Ž Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¹ØµØ±ÙŠ A4 (ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ø´Ø±ÙƒØ§Øª ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø§Øª)</option>
              <option value="classic">ðŸ›ï¸ Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„ÙƒÙ„Ø§Ø³ÙŠÙƒÙŠ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯ (Classique Officiel)</option>
              <option value="commercial">ðŸ“Š Ø§Ù„Ù†Ù…ÙˆØ°Ø¬ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„ØªÙØµÙŠÙ„ÙŠ (Commercial DÃ©taillÃ©)</option>
            </select>
          </div>
        ` : ''}

        <div class="form-group mb-3">
          <label class="form-label">Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ù…Ø¨Ø§Ù„Øº ÙˆØ§Ù„Ø£Ø³Ø¹Ø§Ø±</label>
          <div style="display:flex; gap:12px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="upmPrice" value="with" checked>
              <span>ðŸ’° Ù…Ø¹ Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø£Ø³Ø¹Ø§Ø± (Avec prix)</span>
            </label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
              <input type="radio" name="upmPrice" value="without">
              <span>ðŸ™ˆ Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø£Ø³Ø¹Ø§Ø± (Sans prix)</span>
            </label>
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:4px;">
            * Ø®ÙŠØ§Ø± "Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø£Ø³Ø¹Ø§Ø±" ÙŠØ­Ø¬Ø¨ Ø§Ù„Ù‚ÙŠÙ… Ø§Ù„Ù…Ø§Ù„ÙŠØ© Ù…Ù† ÙˆØ±Ù‚Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© ÙÙ‚Ø·ØŒ Ø¯ÙˆÙ† Ø£ÙŠ ØªØ¹Ø¯ÙŠÙ„ Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø© Ø£Ùˆ Ø¨ÙŠØ§Ù†Ø§ØªÙ‡Ø§ Ø§Ù„Ø£ØµÙ„ÙŠØ©.
          </div>
        </div>
      </div>
      <div class="modal-footer" style="display:flex; justify-content:space-between; gap:8px;">
        <button class="btn btn-outline" onclick="closeUniversalPrintModal()">Ø¥Ù„ØºØ§Ø¡</button>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-outline" id="upmPreviewBtn">ðŸ‘ï¸ Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ù…Ø³ØªÙ†Ø¯</button>
          <button class="btn btn-primary" id="upmConfirmBtn">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ø¢Ù†</button>
        </div>
      </div>
    </div>`;

  modal.classList.remove("hidden");

  // Restore saved template selection
  const savedTemplate = localStorage.getItem("librairiepro_invoice_template") || "MODERN_A4";
  const tplSelect = modal.querySelector("#upmTemplateSelect");
  if (tplSelect && savedTemplate) {
    tplSelect.value = savedTemplate;
  }

  const handleChoice = (isPreview) => {
    const format = modal.querySelector("input[name='upmFormat']:checked").value;
    const withPrice = modal.querySelector("input[name='upmPrice']:checked").value === "with";
    const isProforma = isSale ? (modal.querySelector("input[name='upmDocType']:checked").value === "PROFORMA") : false;
    const templateSelect = modal.querySelector("#upmTemplateSelect");
    const template = templateSelect ? templateSelect.value : (localStorage.getItem("librairiepro_invoice_template") || "MODERN_A4");
    if (templateSelect) {
      localStorage.setItem("librairiepro_invoice_template", template);
    }

    closeUniversalPrintModal();
    onConfirm({ format, withPrice, isProforma, template, preview: isPreview });
  };

  document.getElementById("upmConfirmBtn").onclick = () => handleChoice(false);
  const prevBtn = document.getElementById("upmPreviewBtn");
  if (prevBtn) prevBtn.onclick = () => handleChoice(true);
}

function closeUniversalPrintModal() {
  const m = document.getElementById("universalPrintModal");
  if (m) m.classList.add("hidden");
}

// ==========================================
// 4. HIGH-LEVEL API PRINT CALLS
// ==========================================

async function printSale(saleId, options = null) {
  try {
    const sale = typeof saleId === "object" ? saleId : await Api.get("/api/sales/" + saleId);
    const reg = await getRegisterForPrint(sale.commercialRegisterId);

    if (options && options.format) {
      executePrintSale(sale, reg, options);
    } else {
      promptPrintOptions({
        title: `Ø·Ø¨Ø§Ø¹Ø© ÙØ§ØªÙˆØ±Ø©: ${sale.saleNumber}`,
        isSale: true,
        onConfirm: (opts) => executePrintSale(sale, reg, opts)
      });
    }
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø¬Ù„Ø¨ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙØ§ØªÙˆØ±Ø©: " + (e.message || e), "error");
  }
}

function executePrintSale(sale, reg, opts) {
  const format = opts.format || "a4";
  const withPrice = opts.withPrice !== false;
  const isProforma = Boolean(opts.isProforma);
  const template = opts.template || localStorage.getItem("librairiepro_invoice_template") || "modern";

  const html = (format === "a4")
    ? buildSaleA4(sale, { withPrice, isProforma, register: reg, template })
    : buildSaleThermal(sale, { size: format === "thermal58" ? "58" : "80", withPrice, isProforma, register: reg });

  const title = (format === "a4")
    ? `${isProforma ? 'ÙØ§ØªÙˆØ±Ø© Ø´ÙƒÙ„ÙŠØ©' : 'ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹'}: ${sale.saleNumber}`
    : `ØªØ°ÙƒØ±Ø© Ø¨ÙŠØ¹: ${sale.saleNumber}`;

  openPrintWindow(html, { preview: opts.preview === true, title });
}

async function printCustomerReceipt(payment, options = null) {
  try {
    const p = typeof payment === "object" ? payment : await Api.get("/api/returns/customer-payments/" + payment);
    const reg = await getRegisterForPrint(p.commercialRegisterId);

    if (options && options.format) {
      executePrintCustomerReceipt(p, reg, options);
    } else {
      promptPrintOptions({
        title: `Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¹Ù…ÙŠÙ„ #${p.id}`,
        isSale: false,
        onConfirm: (opts) => executePrintCustomerReceipt(p, reg, opts)
      });
    }
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ø§Ù„Ù‚Ø¨Ø¶: " + (e.message || e), "error");
  }
}

function executePrintCustomerReceipt(p, reg, opts) {
  const format = (opts && opts.format) || "a4";
  const withPrice = !opts || opts.withPrice !== false;
  const html = (format === "a4")
    ? buildCustomerReceiptA4(p, { withPrice, register: reg })
    : buildCustomerReceiptThermal(p, { size: "80", withPrice, register: reg });
  openPrintWindow(html, { preview: opts && opts.preview === true, title: `Ø³Ù†Ø¯ Ù‚Ø¨Ø¶ Ø¹Ù…ÙŠÙ„ #${p.id}` });
}

async function printSupplierPayment(payment, options = null) {
  try {
    const p = payment;
    const reg = await getRegisterForPrint(p.commercialRegisterId);

    if (options && options.format) {
      executePrintSupplierPayment(p, reg, options);
    } else {
      promptPrintOptions({
        title: `Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯ #${p.id || ''}`,
        isSale: false,
        onConfirm: (opts) => executePrintSupplierPayment(p, reg, opts)
      });
    }
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ø¯ÙØ¹ Ø§Ù„Ù…ÙˆØ±Ø¯: " + (e.message || e), "error");
  }
}

function executePrintSupplierPayment(p, reg, opts) {
  const format = (opts && opts.format) || "a4";
  const withPrice = !opts || opts.withPrice !== false;
  const html = (format === "a4")
    ? buildSupplierPaymentA4(p, { withPrice, register: reg })
    : buildSupplierPaymentThermal(p, { size: "80", withPrice, register: reg });
  openPrintWindow(html, { preview: opts && opts.preview === true, title: `Ø³Ù†Ø¯ Ø¯ÙØ¹ Ù…ÙˆØ±Ø¯ #${p.id || ''}` });
}

async function printExpense(expense, options = null) {
  try {
    const exp = typeof expense === "object" ? expense : await Api.get("/api/expenses/" + expense);
    const reg = await getRegisterForPrint(exp.commercialRegisterId);

    if (options && options.format) {
      executePrintExpense(exp, reg, options);
    } else {
      promptPrintOptions({
        title: `Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ ØµØ±Ù Ù…ØµØ±ÙˆÙ: ${exp.expenseNumber || ('#' + exp.id)}`,
        isSale: false,
        onConfirm: (opts) => executePrintExpense(exp, reg, opts)
      });
    }
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ø§Ù„Ù…ØµØ±ÙˆÙ: " + (e.message || e), "error");
  }
}

function executePrintExpense(exp, reg, opts) {
  const format = (opts && opts.format) || "a4";
  const withPrice = !opts || opts.withPrice !== false;
  const html = (format === "a4")
    ? buildExpenseA4(exp, { withPrice, register: reg })
    : buildExpenseThermal(exp, { size: "80", withPrice, register: reg });
  openPrintWindow(html, { preview: opts && opts.preview === true, title: `Ø³Ù†Ø¯ ØµØ±Ù: ${exp.expenseNumber || ('#' + exp.id)}` });
}

async function printCashMovement(tx, options = null) {
  try {
    const reg = await getRegisterForPrint(tx.commercialRegisterId);

    if (options && options.format) {
      executePrintCashMovement(tx, reg, options);
    } else {
      promptPrintOptions({
        title: `Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ Ø­Ø±ÙƒØ© ØµÙ†Ø¯ÙˆÙ‚ #${tx.id}`,
        isSale: false,
        onConfirm: (opts) => executePrintCashMovement(tx, reg, opts)
      });
    }
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø·Ø¨Ø§Ø¹Ø© Ø­Ø±ÙƒØ© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚: " + (e.message || e), "error");
  }
}

function executePrintCashMovement(tx, reg, opts) {
  const format = (opts && opts.format) || "a4";
  const withPrice = !opts || opts.withPrice !== false;
  const html = (format === "a4")
    ? buildCashMovementA4(tx, { withPrice, register: reg })
    : buildCashMovementThermal(tx, { size: "80", withPrice, register: reg });
  openPrintWindow(html, { preview: opts && opts.preview === true, title: `Ø­Ø±ÙƒØ© ØµÙ†Ø¯ÙˆÙ‚ #${tx.id}` });
}

/** Share invoice via WhatsApp (uses store settings for name/phone) */
async function shareViaWhatsApp(saleId, phone) {
  const sale = await Api.get("/api/sales/" + saleId);
  const settings = await Api.get("/api/settings/public");

  const storeName = settings["shop.name_ar"] || settings["shop.name"] || "LibrairiePro";
  const currency = settings["shop.currency"] || settings["receipt.currency"] || "DA";

  let msg = `*${storeName}*\n`;
  msg += `ÙØ§ØªÙˆØ±Ø©: ${sale.saleNumber}\n`;
  msg += `Ø§Ù„ØªØ§Ø±ÙŠØ®: ${new Date(sale.createdAt).toLocaleString("ar-DZ")}\n`;
  msg += `â”â”â”â”â”â”â”â”â”â”â”â”â”â”\n`;

  sale.items.forEach(i => {
    msg += `â€¢ ${i.productName}\n`;
    msg += `  ${i.quantity} Ã— ${i.unitPrice} = ${i.lineTotal} ${currency}\n`;
  });

  msg += `â”â”â”â”â”â”â”â”â”â”â”â”â”â”\n`;
  msg += `*Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ: ${sale.total} ${currency}*\n`;
  if (sale.paidAmount > 0) msg += `Ø§Ù„Ù…Ø¯ÙÙˆØ¹: ${sale.paidAmount} ${currency}\n`;
  if (sale.changeAmount > 0) msg += `Ø§Ù„Ø¨Ø§Ù‚ÙŠ: ${sale.changeAmount} ${currency}\n`;

  const url = phone
    ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;

  window.open(url, "_blank");
}




