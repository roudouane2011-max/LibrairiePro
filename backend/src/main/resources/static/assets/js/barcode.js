/* LibrairiePro - Barcode rendering helper (uses JsBarcode) */

/** Renders a barcode into the given canvas element */
function renderBarcode(canvasId, value, opts) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !value) return;
  try {
    JsBarcode(canvas, String(value), Object.assign({
      format: "CODE128",
      width: 2,
      height: 60,
      displayValue: true,
      fontSize: 14,
      margin: 6
    }, opts || {}));
  } catch (err) {
    console.warn("Barcode error for", value, err);
  }
}

/** Generates a data URL for a barcode (for printing) */
function barcodeDataUrl(value, opts) {
  if (!value) return null;
  const canvas = document.createElement("canvas");
  try {
    if (typeof JsBarcode !== "undefined") {
      JsBarcode(canvas, String(value), Object.assign({
        format: "CODE128",
        width: 2,
        height: 48,
        displayValue: true,
        fontSize: 13,
        margin: 4
      }, opts || {}));
      return canvas.toDataURL("image/png");
    }
    return null;
  } catch (err) {
    console.warn("Barcode generation error for", value, err);
    return null;
  }
}

/** Generates a data URL for a QR code (for printing & invoices) */
function qrCodeDataUrl(value, size = 100) {
  if (!value) return null;
  try {
    if (typeof QRCode !== "undefined") {
      const tempDiv = document.createElement("div");
      tempDiv.style.position = "absolute";
      tempDiv.style.left = "-9999px";
      tempDiv.style.top = "-9999px";
      document.body.appendChild(tempDiv);
      new QRCode(tempDiv, {
        text: String(value),
        width: size,
        height: size,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: (typeof QRCode.CorrectLevel !== "undefined" ? QRCode.CorrectLevel.M : 0)
      });
      const canvas = tempDiv.querySelector("canvas");
      let dataUrl = null;
      if (canvas) {
        dataUrl = canvas.toDataURL("image/png");
      } else {
        const img = tempDiv.querySelector("img");
        if (img && img.src) dataUrl = img.src;
      }
      document.body.removeChild(tempDiv);
      return dataUrl;
    }
  } catch (err) {
    console.warn("QR code generation error for", value, err);
  }
  return null;
}

/** Opens a print window with a grid of product labels */
function printLabels(products, options) {
  options = options || {};
  const perRow = options.perRow || 3;
  const showName = options.showName !== false;
  const showPrice = options.showPrice !== false;
  const showSku = options.showSku !== false;
  const labelWidth = options.labelWidth || "60mm";

  const cards = products.map(p => {
    const code = p.barcode || p.sku || String(p.id);
    const img = barcodeDataUrl(code, { width: 1.6, height: 40, fontSize: 12, margin: 2 });
    const imgTag = img ? `<img src="${img}" style="width:100%;">` : "";
    return `
      <div class="label-card" style="width:${labelWidth};">
        ${showName ? `<div class="label-name">${escapeHtml(p.name)}</div>` : ""}
        ${imgTag}
        ${showSku ? `<div class="label-sku">${escapeHtml(p.sku)}</div>` : ""}
        ${showPrice ? `<div class="label-price">${formatNumber(p.salePrice)} DA</div>` : ""}
      </div>`;
  }).join("");

  const html = `
    <div class="labels-sheet" style="display:grid; grid-template-columns:repeat(${perRow}, max-content); gap:6mm;">
      ${cards}
    </div>`;

  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) { toast("Ø§Ù„Ù…ØªØµÙØ­ Ù…Ù†Ø¹ ÙØªØ­ Ø§Ù„Ù†Ø§ÙØ°Ø©", "error"); return; }
  win.document.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl"><head>
<meta charset="UTF-8"><title>Ù…Ù„ØµÙ‚Ø§Øª</title>
<style>
  body { font-family: 'Almarai','Almarai',sans-serif; padding: 10mm; background: white; margin: 0; }
  .label-card { border: 1px dashed #ccc; padding: 4px; text-align: center; page-break-inside: avoid; }
  .label-name { font-size: 11px; font-weight: 700; margin-bottom: 3px; height: 26px; overflow: hidden; }
  .label-sku { font-size: 10px; color: #555; margin-top: 2px; }
  .label-price { font-size: 13px; font-weight: 800; color: #1e40af; margin-top: 2px; }
  @media print { @page { margin: 5mm; } }
</style>
</head><body>${html}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 600);
}

