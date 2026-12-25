/* LibrairiePro - Office-Grade Word-Like Invoice Visual Editor
 * EL GOLEA DEV - Full WYSIWYG Drag, Align, Layer & Layout Designer
 */

const InvoiceVisualEditor = (function () {
  let containerEl = null;
  let currentTemplate = null;
  let config = {};
  let selectedBlock = null;
  let zoomLevel = 1.0;
  let showRulers = true;
  let showMargins = true;
  let sampleMode = "NORMAL"; // "NORMAL" | "LONG" | "ACTUAL"
  let isDirty = false;
  let isSaving = false;
  let activeSidebarTab = "layers"; // "layers" | "props"

  // Dragging state
  let isDragging = false;
  let dragBlockId = null;
  let dragStartMouseX = 0;
  let dragStartMouseY = 0;
  let dragStartBlockX = 0;
  let dragStartBlockY = 0;
  let dragActiveEl = null;

  // Undo / Redo History Stack
  const historyStack = [];
  let historyIndex = -1;
  const MAX_HISTORY = 30;

  // Master Component Blocks Registry with Metadata & Legal/Accounting Guard
  const BLOCKS_REGISTRY = [
    { id: "headerLogo", name: "Ø´Ø¹Ø§Ø± ÙˆÙ‡ÙˆÙŠØ© Ø§Ù„Ù…Ø¤Ø³Ø³Ø© (Ø§Ù„ÙƒØªØ§Ø¨ Ø§Ù„Ù…Ø²Ø¯ÙˆØ¬)", icon: "ðŸ–¼ï¸", mandatory: false, isRemovable: true, configKey: "showLogo" },
    { id: "storeDetails", name: "Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠØ© ÙˆØ§Ù„Ù‚Ø§Ù†ÙˆÙ†ÙŠØ© (RC / NIF / NIS / AI)", icon: "ðŸ›ï¸", mandatory: false, isRemovable: true, configKey: "showLegalDetails" },
    { id: "metaCard", name: "ÙƒØ¨Ø³ÙˆÙ„Ø© Ø¹Ù†ÙˆØ§Ù† Ø§Ù„ÙØ§ØªÙˆØ±Ø© ÙˆØ§Ù„Ø±Ù‚Ù… ÙˆØ§Ù„ØªØ§Ø±ÙŠØ®", icon: "ðŸ§¾", mandatory: true, isRemovable: false, configKey: "showDocNumber" },
    { id: "customerBox", name: "ØµÙ†Ø¯ÙˆÙ‚ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„ ÙˆØ±Ù…Ø² QR", icon: "ðŸ‘¤", mandatory: false, isRemovable: true, configKey: "showCustomer" },
    { id: "productTable", name: "Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ø£Ø³Ø¹Ø§Ø± ÙˆØ§Ù„ÙƒÙ…ÙŠØ§Øª", icon: "ðŸ“‹", mandatory: true, isRemovable: false, configKey: null },
    { id: "summaryGrid", name: "Ù…Ù„Ø®Øµ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª ÙˆØ§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠØ§Øª ÙˆØ§Ù„ØªÙÙ‚ÙŠØ·", icon: "ðŸ’°", mandatory: true, isRemovable: false, configKey: "showSubtotal" },
    { id: "barcodeCard", name: "Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Code 128", icon: "ðŸ“±", mandatory: false, isRemovable: true, configKey: "showBarcode" },
    { id: "termsBox", name: "ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ø´Ø±ÙˆØ· ÙˆØ§Ù„Ø£Ø­ÙƒØ§Ù…", icon: "âš–ï¸", mandatory: false, isRemovable: true, configKey: "showNotes" },
    { id: "bankBox", name: "Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ / CCP ÙÙŠ Ø§Ù„ØªØ°ÙŠÙŠÙ„", icon: "ðŸ¦", mandatory: false, isRemovable: true, configKey: "showBankDetails" },
    { id: "stampSignature", name: "ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±", icon: "ðŸ–‹ï¸", mandatory: false, isRemovable: true, configKey: "showManagerSignature" },
    { id: "footerNote", name: "Ø±Ø³Ø§Ù„Ø© Ø´ÙƒØ± ÙˆØªØ°ÙŠÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø©", icon: "ðŸ’¬", mandatory: false, isRemovable: true, configKey: "showFooter" },
    { id: "watermarkBg", name: "Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù…Ø§Ø¦ÙŠØ© Ø§Ù„Ø´ÙØ§ÙØ© (Watermark)", icon: "ðŸŒŠ", mandatory: false, isRemovable: true, configKey: "watermark.enabled" }
  ];

  // Dynamic Fields Catalog (Real LibrairiePro database fields)
  const DYNAMIC_FIELDS = [
    { label: "Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø©", token: "{{sale.saleNumber}}", sample: "R1-FV-2025-0042" },
    { label: "ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥ØµØ¯Ø§Ø±", token: "{{sale.date}}", sample: "27/04/2025" },
    { label: "Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„", token: "{{customer.name}}", sample: "Ø´Ø±ÙƒØ© Ø§Ù„ØªÙˆØ± Ù„Ù„ØªØ¬Ø§Ø±Ø©" },
    { label: "Ù‡Ø§ØªÙ Ø§Ù„Ø¹Ù…ÙŠÙ„", token: "{{customer.phone}}", sample: "021 98 76 54" },
    { label: "Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø¹Ù…ÙŠÙ„", token: "{{customer.address}}", sample: "12 Ø´Ø§Ø±Ø¹ Ø§Ù„Ù…Ø¬Ø§Ù‡Ø¯ÙŠÙ† - Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±" },
    { label: "Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ Ù„Ù„Ø¹Ù…ÙŠÙ„ (NIF)", token: "{{customer.nif}}", sample: "000123456789012" },
    { label: "Ø±Ù…Ø² Ø§Ù„Ø¹Ù…ÙŠÙ„", token: "{{customer.code}}", sample: "CL-0005" },
    { label: "Ø§Ø³Ù… Ø§Ù„Ù…Ø¤Ø³Ø³Ø© (Ø§Ù„Ø¨Ø§Ø¦Ø¹)", token: "{{store.name}}", sample: "Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ" },
    { label: "Ø±Ù‚Ù… Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ (RC)", token: "{{store.rc}}", sample: "1234567890123" },
    { label: "Ø±Ù‚Ù… Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ (NIF)", token: "{{store.nif}}", sample: "098765432109876" },
    { label: "Ø±Ù‚Ù… Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¥Ø­ØµØ§Ø¦ÙŠ (NIS)", token: "{{store.nis}}", sample: "001234567890123" },
    { label: "Ø±Ù‚Ù… Ø§Ù„Ù…Ø§Ø¯Ø© Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠØ© (AI)", token: "{{store.ai}}", sample: "123456789012" },
    { label: "Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø¨Ø§Ù„Ø£Ø±Ù‚Ø§Ù… (TTC)", token: "{{sale.total}}", sample: "4,882.50 DA" },
    { label: "Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ Ø¨Ø§Ù„Ø­Ø±ÙˆÙ (Tafqeet)", token: "{{sale.totalInWords}}", sample: "Ø£Ø±Ø¨Ø¹Ø© Ø¢Ù„Ø§Ù ÙˆØ«Ù…Ø§Ù†Ù…Ø§Ø¦Ø© ÙˆØ§Ø«Ù†Ø§Ù† ÙˆØ«Ù…Ø§Ù†ÙˆÙ† Ø¯ÙŠÙ†Ø§Ø± Ø¬Ø²Ø§Ø¦Ø±ÙŠ ÙˆØ®Ù…Ø³ÙˆÙ† Ø³Ù†ØªÙŠÙ…" }
  ];

  function init(containerId, templateObj) {
    containerEl = document.getElementById(containerId);
    if (!containerEl) {
      console.error(`[InvoiceVisualEditor] Container element '#${containerId}' not found.`);
      return;
    }

    currentTemplate = templateObj;
    config = parseJsonSafe(templateObj.configJson, {});
    normalizeConfig();

    // Reset history
    historyStack.length = 0;
    historyIndex = -1;
    pushHistoryState("Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ø£ÙˆÙ„ÙŠØ© Ù„Ù„Ù‚Ø§Ù„Ø¨");
    isDirty = false;

    renderEditorShell();
    renderDocumentPages();
    renderLayersList();
    updateStatusBar();
    initGlobalDragListeners();
  }

  function normalizeConfig() {
    config.paperSize = config.paperSize || currentTemplate.paperSize || "A4";
    config.fontFamily = (config.fontFamily === "Tajawal" ? "Cairo" : config.fontFamily) || "Cairo";
    config.fontSize = config.fontSize || 12;
    config.headerFontSize = config.headerFontSize || 20;
    config.accentColor = config.accentColor || "#1e40af";
    config.backgroundColor = config.backgroundColor || "#ffffff";
    config.direction = config.direction || "rtl";
    config.lineHeight = config.lineHeight || 1.5;
    config.density = config.density || "normal";
    config.logoWidth = config.logoWidth || 180;
    config.logoPosition = "center";
    config.headerLayout = "logo-center";

    config.showLogo = config.showLogo !== false;
    config.showStoreName = config.showStoreName !== false;
    config.showLegalDetails = config.showLegalDetails !== false; // Prominently displayed in header (RC/NIF/NIS/AI)
    config.showAddress = config.showAddress !== false;
    config.showPhone = config.showPhone !== false;
    config.showDocTitle = config.showDocTitle !== false;
    config.showDocNumber = config.showDocNumber !== false;
    config.showDate = config.showDate !== false;
    config.showTime = false;
    config.customFields = Array.isArray(config.customFields) ? config.customFields : [];
    config.showCustomer = config.showCustomer !== false;
    config.showSubtotal = config.showSubtotal !== false;
    config.showDiscount = config.showDiscount !== false;
    config.showTax = config.showTax !== false;
    config.showGrandTotal = config.showGrandTotal !== false;
    config.showPaidAmount = config.showPaidAmount !== false;
    config.showRemainingAmount = config.showRemainingAmount !== false;
    config.showTafqeet = config.showTafqeet !== false;
    config.showNotes = config.showNotes !== false;
    config.showBankDetails = config.showBankDetails !== false;
    config.showStamp = false; // Replaced by Manager Signature
    config.showManagerSignature = config.showManagerSignature !== false;
    config.managerSignatureTitle = config.managerSignatureTitle || "ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±";
    config.managerSignatureUrl = config.managerSignatureUrl || "";
    config.showQr = config.showQr !== false;
    config.showBarcode = config.showBarcode !== false;
    config.showFooter = config.showFooter !== false;
    config.footerMessage = config.footerMessage || "ÙØ§ØªÙˆØ±Ø© Ù…Ø­Ø±Ø±Ø© Ø¨Ø§Ù„Ø¯ÙŠÙ†Ø§Ø± Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ - Ø´ÙƒØ±Ø§Ù‹ Ù„ØªØ¹Ø§Ù…Ù„ÙƒÙ… Ù…Ø¹ Ù…Ø¤Ø³Ø³ØªÙ†Ø§";

    config.watermark = Object.assign({
      enabled: true,
      opacity: 0.05,
      size: 380,
      imageUrl: "/assets/img/librairiepro_book_logo_transparent.png",
      position: "center",
      behindContent: true
    }, config.watermark || {});

    config.columns = Object.assign({
      sku: true,
      name: true,
      unit: false,
      qty: true,
      unitPrice: true,
      discount: true,
      tax: true,
      total: true
    }, config.columns || {});

    config.columnTitles = Object.assign({
      sku: "Ø§Ù„Ø±Ù…Ø²",
      name: "Ø§Ù„ØµÙ†Ù",
      unit: "Ø§Ù„ÙˆØ­Ø¯Ø©",
      qty: "Ø§Ù„ÙƒÙ…ÙŠØ©",
      unitPrice: "Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©",
      discount: "Ø§Ù„Ø®ØµÙ…",
      tax: "Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©",
      total: "Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹"
    }, config.columnTitles || {});

    config.blockOffsets = config.blockOffsets || {};
    config.blockZIndexes = config.blockZIndexes || {};
  }

  function pushHistoryState(actionLabel = "ØªØ¹Ø¯ÙŠÙ„") {
    if (historyIndex < historyStack.length - 1) {
      historyStack.splice(historyIndex + 1);
    }
    historyStack.push({
      label: actionLabel,
      config: JSON.parse(JSON.stringify(config)),
      timestamp: Date.now()
    });
    if (historyStack.length > MAX_HISTORY) {
      historyStack.shift();
    }
    historyIndex = historyStack.length - 1;
    isDirty = true;
    updateStatusBar();
  }

  function undo() {
    if (historyIndex > 0) {
      historyIndex--;
      config = JSON.parse(JSON.stringify(historyStack[historyIndex].config));
      renderDocumentPages();
      renderLayersList();
      if (selectedBlock) renderPropertiesPanel(selectedBlock);
      updateStatusBar();
      toast(`ØªØ±Ø§Ø¬Ø¹: ${historyStack[historyIndex + 1].label}`, "info");
    }
  }

  function redo() {
    if (historyIndex < historyStack.length - 1) {
      historyIndex++;
      config = JSON.parse(JSON.stringify(historyStack[historyIndex].config));
      renderDocumentPages();
      renderLayersList();
      if (selectedBlock) renderPropertiesPanel(selectedBlock);
      updateStatusBar();
      toast(`Ø¥Ø¹Ø§Ø¯Ø©: ${historyStack[historyIndex].label}`, "info");
    }
  }

  /**
   * Renders the complete Word-style Office layout frame.
   */
  function renderEditorShell() {
    containerEl.innerHTML = `
      <div class="word-editor-container">
        <!-- 1. Top Ribbon Toolbar (Word Style) -->
        <div class="word-editor-ribbon">
          <!-- Group A: File, History & Save -->
          <div class="ribbon-group">
            <span class="ribbon-label">Ù…Ù„Ù ÙˆØ¥Ø¬Ø±Ø§Ø¡Ø§Øª:</span>
            <button type="button" class="ribbon-btn" id="editorUndoBtn" onclick="InvoiceVisualEditor.undo()" title="ØªØ±Ø§Ø¬Ø¹ (Ctrl+Z)" ${historyIndex <= 0 ? 'disabled' : ''}>â†©ï¸ ØªØ±Ø§Ø¬Ø¹</button>
            <button type="button" class="ribbon-btn" id="editorRedoBtn" onclick="InvoiceVisualEditor.redo()" title="Ø¥Ø¹Ø§Ø¯Ø© (Ctrl+Y)" ${historyIndex >= historyStack.length - 1 ? 'disabled' : ''}>â†ªï¸ Ø¥Ø¹Ø§Ø¯Ø©</button>
            <button type="button" class="ribbon-btn btn-primary" onclick="InvoiceVisualEditor.saveTemplate()" style="background:#2563eb; font-weight:800;" title="Ø­ÙØ¸ Ø§Ù„Ù‚Ø§Ù„Ø¨ ÙˆØªØ·Ø¨ÙŠÙ‚Ù‡ ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù…">ðŸ’¾ Ø­ÙØ¸ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.testPrint()" title="Ø·Ø¨Ø§Ø¹Ø© Ø£Ùˆ ØªØµØ¯ÙŠØ± PDF ØªØ¬Ø±ÙŠØ¨ÙŠ">ðŸ–¨ï¸ ØªØ¬Ø±Ø¨Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© / PDF</button>
          </div>

          <!-- Group B: Paper & Format -->
          <div class="ribbon-group">
            <span class="ribbon-label">Ø§Ù„Ù…Ø³ØªÙ†Ø¯ ÙˆØ§Ù„ÙˆØ±Ù‚:</span>
            <select class="ribbon-select" id="editorPaperSizeSelect" onchange="InvoiceVisualEditor.setPaperSize(this.value)">
              <option value="A4" ${config.paperSize === 'A4' ? 'selected' : ''}>ðŸ“„ ÙˆØ±Ù‚Ø© Ø±Ø³Ù…ÙŠØ© A4</option>
              <option value="80mm" ${config.paperSize === '80mm' ? 'selected' : ''}>ðŸ§¾ Ø¥ÙŠØµØ§Ù„ Ø­Ø±Ø§Ø±ÙŠ 80mm</option>
              <option value="58mm" ${config.paperSize === '58mm' ? 'selected' : ''}>ðŸ§¾ Ø¥ÙŠØµØ§Ù„ Ø­Ø±Ø§Ø±ÙŠ 58mm</option>
            </select>
            <select class="ribbon-select" id="editorSampleModeSelect" onchange="InvoiceVisualEditor.setSampleMode(this.value)">
              <option value="NORMAL" ${sampleMode === 'NORMAL' ? 'selected' : ''}>ðŸ“„ ÙØ§ØªÙˆØ±Ø© Ø¹Ø§Ø¯ÙŠØ© (ØµÙØ­Ø© ÙˆØ§Ø­Ø¯Ø©)</option>
              <option value="LONG" ${sampleMode === 'LONG' ? 'selected' : ''}>ðŸ“‘ ÙØ§ØªÙˆØ±Ø© Ø·ÙˆÙŠÙ„Ø© (2-3 ØµÙØ­Ø§Øª)</option>
            </select>
          </div>

          <!-- Group C: Typography & Colors -->
          <div class="ribbon-group">
            <span class="ribbon-label">Ø§Ù„Ø®Ø· ÙˆØ§Ù„ØªÙ†Ø³ÙŠÙ‚:</span>
            <select class="ribbon-select" id="editorFontFamily" onchange="InvoiceVisualEditor.setFontFamily(this.value)">
              <option value="Cairo" ${config.fontFamily === 'Cairo' ? 'selected' : ''}>Cairo (Ù‡Ù†Ø¯Ø³ÙŠ ØªÙ‚Ù†ÙŠ)</option>
              <option value="Amiri" ${config.fontFamily === 'Amiri' ? 'selected' : ''}>Amiri (ÙƒÙ„Ø§Ø³ÙŠÙƒÙŠ Ø±Ø³Ù…ÙŠ)</option>
              <option value='Almarai' ${config.fontFamily === 'Almarai' ? 'selected' : ''}>Almarai (Ù†Ø¸Ø§Ù…ÙŠ)</option>
            </select>
            <select class="ribbon-select" id="editorFontSize" onchange="InvoiceVisualEditor.setFontSize(parseInt(this.value))">
              <option value="10" ${config.fontSize === 10 ? 'selected' : ''}>10pt</option>
              <option value="11" ${config.fontSize === 11 ? 'selected' : ''}>11pt</option>
              <option value="12" ${config.fontSize === 12 ? 'selected' : ''}>12pt</option>
              <option value="13" ${config.fontSize === 13 ? 'selected' : ''}>13pt</option>
              <option value="14" ${config.fontSize === 14 ? 'selected' : ''}>14pt</option>
            </select>
            <input type="color" class="ribbon-color-picker" id="editorAccentColor" value="${config.accentColor || '#1e40af'}" onchange="InvoiceVisualEditor.setAccentColor(this.value)" title="Ø§Ù„Ù„ÙˆÙ† Ø§Ù„Ù…Ù…ÙŠØ² Ù„Ù„Ù…Ø³ØªÙ†Ø¯">
          </div>

          <!-- Group D: Insert Elements -->
          <div class="ribbon-group">
            <span class="ribbon-label">Ø¥Ø¯Ø±Ø§Ø¬ ÙˆØ£Ø¹Ù…Ø¯Ø©:</span>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.openInsertFieldModal()">âž• Ø­Ù‚Ù„ Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠ</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.openCustomTextModal()">âž• Ù†Øµ Ø­Ø±</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.openTableColumnsModal()">ðŸ“‹ Ø£Ø¹Ù…Ø¯Ø© Ø§Ù„Ø¬Ø¯ÙˆÙ„</button>
          </div>

          <!-- Group E: View & Zoom -->
          <div class="ribbon-group">
            <span class="ribbon-label">Ø§Ù„Ø¹Ø±Ø¶:</span>
            <button type="button" class="ribbon-btn ${showMargins ? 'active' : ''}" onclick="InvoiceVisualEditor.toggleMargins()" title="Ø¥Ø¸Ù‡Ø§Ø± / Ø¥Ø®ÙØ§Ø¡ Ø®Ø·ÙˆØ· Ø§Ù„Ù‡ÙˆØ§Ù…Ø´">ðŸ“ Ø§Ù„Ù‡ÙˆØ§Ù…Ø´</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.setZoom(0.75)">75%</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.setZoom(1.0)">100%</button>
            <button type="button" class="ribbon-btn" onclick="InvoiceVisualEditor.setZoom(1.25)">125%</button>
          </div>
        </div>

        <!-- 2. Main Desk Workspace & Layers Panel -->
        <div class="word-editor-body">
          <!-- Central Desk Workspace -->
          <div class="word-editor-desk" id="wordEditorDesk">
            <!-- Horizontal Ruler -->
            <div class="word-horizontal-ruler" id="editorRuler">
              <div class="ruler-ticks">
                <div class="ruler-tick major"><span>0</span></div>
                <div class="ruler-tick"></div>
                <div class="ruler-tick major"><span>50</span></div>
                <div class="ruler-tick"></div>
                <div class="ruler-tick major"><span>100</span></div>
                <div class="ruler-tick"></div>
                <div class="ruler-tick major"><span>150</span></div>
                <div class="ruler-tick"></div>
                <div class="ruler-tick major"><span>200mm</span></div>
              </div>
            </div>

            <!-- Alignment Guide Lines -->
            <div class="canvas-alignment-guide-x" id="alignGuideX"></div>
            <div class="canvas-alignment-guide-y" id="alignGuideY"></div>

            <!-- Realistic Paper Sheets Container -->
            <div class="word-paper-pages-wrapper" id="wordPaperPagesWrapper">
              <!-- Rendered invoice pages will mount here -->
            </div>
          </div>

          <!-- Right Sidebar: Layers & Properties Panel -->
          <div class="word-editor-sidebar" id="wordEditorSidebar">
            <div class="sidebar-tab-headers">
              <button type="button" class="sidebar-tab-btn active" id="tabLayersBtn" onclick="InvoiceVisualEditor.switchSidebarTab('layers')">
                ðŸ—ºï¸ Ø§Ù„Ø¹Ù†Ø§ØµØ± ÙˆØ§Ù„Ø·Ø¨Ù‚Ø§Øª
              </button>
              <button type="button" class="sidebar-tab-btn" id="tabPropsBtn" onclick="InvoiceVisualEditor.switchSidebarTab('props')">
                âš™ï¸ Ø®ØµØ§Ø¦Øµ Ø§Ù„Ø¹Ù†ØµØ±
              </button>
            </div>
            <div class="sidebar-tab-content" id="sidebarTabContent">
              <!-- Dynamic Sidebar Tabs Content (Layers or Properties) -->
            </div>
          </div>
        </div>

        <!-- 3. Bottom Status Bar -->
        <div class="word-editor-statusbar">
          <div class="status-indicator">
            <span class="status-dot" id="editorStatusDot"></span>
            <span id="editorStatusText">Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø¬Ø§Ù‡Ø² Ù„Ù„ØªØ¹Ø¯ÙŠÙ„</span>
          </div>
          <div>
            <span>Ø§Ù„Ù…Ù‚Ø§Ø³: <strong>${config.paperSize}</strong></span> | 
            <span>Ø§Ù„Ø®Ø·: <strong>${config.fontFamily} (${config.fontSize}pt)</strong></span> | 
            <span>Ø§Ù„ØªÙƒØ¨ÙŠØ±: <strong>${Math.round(zoomLevel * 100)}%</strong></span>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Renders the invoice pages into the desk workspace.
   */
  function renderDocumentPages() {
    const wrapper = document.getElementById("wordPaperPagesWrapper");
    if (!wrapper) return;

    const sale = getSampleSaleData(sampleMode);
    const reg = (typeof COMMERCIAL_REGISTERS_LIST !== "undefined" && COMMERCIAL_REGISTERS_LIST[0]) || {
      tradeName: "Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ",
      tradeNameAr: "Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ",
      rcNumber: "1234567890123",
      nifNumber: "098765432109876",
      nisNumber: "001234567890123",
      aiNumber: "123456789012",
      taxRegime: "Ø­Ù‚ÙŠÙ‚ÙŠ",
      address: "Ø´Ø§Ø±Ø¹ Ø§Ù„Ø£Ù…ÙŠØ± Ø¹Ø¨Ø¯ Ø§Ù„Ù‚Ø§Ø¯Ø± - Ø§Ù„Ø¬Ø²Ø§Ø¦Ø± Ø§Ù„Ø¹Ø§ØµÙ…Ø©",
      phone: "0555 12 34 56",
      bankDetails: "Ø§Ù„Ø¨Ù†Ùƒ Ø§Ù„ÙˆØ·Ù†ÙŠ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ 002 006 00 123456789 01 / CCP 123456789",
      bankName: "Ø§Ù„Ø¨Ù†Ùƒ Ø§Ù„ÙˆØ·Ù†ÙŠ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ",
      bankAccount: "002 006 00 123456789 01",
      ccpAccount: "123456789",
      logoUrl: config.logoUrl || "/assets/img/librairiepro_book_logo_transparent.png",
      stampUrl: config.stampUrl || "/assets/img/librairiepro_stamp_transparent.png"
    };

    if (config.paperSize === "A4") {
      renderA4Document(wrapper, sale, reg);
    } else {
      renderThermalDocument(wrapper, sale, reg);
    }

    attachOnCanvasEventListeners();
    if (selectedBlock) {
      const el = containerEl.querySelector(`[data-block-id="${selectedBlock}"]`);
      if (el) {
        el.classList.add("is-selected");
        injectFloatingToolbar(el, selectedBlock);
      }
    }
  }

  function renderA4Document(wrapper, sale, reg) {
    const isLong = (sampleMode === "LONG" && sale.items.length > 8);

    if (!isLong) {
      // Single Page Standard A4
      const innerHtml = buildSaleA4(sale, { templateConfig: config, register: reg, isInteractivePreview: true });
      wrapper.innerHTML = `
        <div class="word-paper-sheet format-a4 ${showMargins ? 'show-margins' : ''}" id="paperPage_1" data-page="1">
          ${innerHtml}
        </div>
      `;
    } else {
      // Multi-Page A4: Page 1 (Top header + Items 1 to 11), Page 2 (Items 12 to end + Summary + Footer)
      const page1Items = sale.items.slice(0, 11);
      const page2Items = sale.items.slice(11);

      const salePage1 = Object.assign({}, sale, { items: page1Items });
      const salePage2 = Object.assign({}, sale, { items: page2Items });

      const htmlPage1 = buildSaleA4(salePage1, {
        templateConfig: Object.assign({}, config, { showSubtotal: false, showGrandTotal: false, showStamp: false, showManagerSignature: false, showFooter: false, showBankDetails: false, showNotes: false, showBarcode: false }),
        register: reg,
        isInteractivePreview: true
      });

      const htmlPage2 = buildSaleA4(salePage2, {
        templateConfig: Object.assign({}, config, { showLogo: false, showLegalDetails: false, showCustomer: false }),
        register: reg,
        isInteractivePreview: true
      });

      wrapper.innerHTML = `
        <div class="word-paper-sheet format-a4 ${showMargins ? 'show-margins' : ''}" id="paperPage_1" data-page="1">
          ${htmlPage1}
          <div style="text-align:center; font-size:10px; color:#94a3b8; margin-top:14px; border-top:1px dashed #e2e8f0; padding-top:4px;">â€” ØµÙØ­Ø© 1 Ù…Ù† 2 â€”</div>
        </div>

        <div class="page-break-badge">
          <span>âœ‚ï¸ ÙØ§ØµÙ„ Ø§Ù„ØµÙØ­Ø§Øª Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ ÙÙŠ Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© ÙˆØ§Ù„ØªØµØ¯ÙŠØ±</span>
        </div>

        <div class="word-paper-sheet format-a4 ${showMargins ? 'show-margins' : ''}" id="paperPage_2" data-page="2">
          ${htmlPage2}
          <div style="text-align:center; font-size:10px; color:#94a3b8; margin-top:14px; border-top:1px dashed #e2e8f0; padding-top:4px;">â€” ØµÙØ­Ø© 2 Ù…Ù† 2 (Ø§Ù„ØµÙØ­Ø© Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠØ©) â€”</div>
        </div>
      `;
    }
  }

  function renderThermalDocument(wrapper, sale, reg) {
    const size = config.paperSize === "58mm" ? "58" : "80";
    const innerHtml = buildSaleThermal(sale, { templateConfig: config, register: reg, size: size, isInteractivePreview: true });
    wrapper.innerHTML = `
      <div class="word-paper-sheet format-${size}mm ${showMargins ? 'show-margins' : ''}" id="paperPage_1" data-page="1">
        ${innerHtml}
      </div>
    `;
  }

  /**
   * Attaches interactive selection, floating toolbar, and inline drag hooks on canvas elements.
   */
  function attachOnCanvasEventListeners() {
    const blocks = containerEl.querySelectorAll(".preview-interactive-block");
    blocks.forEach(el => {
      const blockId = el.getAttribute("data-block-id") || determineBlockIdFromElement(el);
      el.setAttribute("data-block-id", blockId);

      // Mouse click to select
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        selectBlock(blockId, el);
      });

      // Mouse drag start
      el.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return; // only left click
        if (e.target.closest(".canvas-floating-toolbar") || e.target.closest("button") || e.target.closest("input")) {
          return;
        }

        isDragging = true;
        dragBlockId = blockId;
        dragActiveEl = el;
        dragStartMouseX = e.clientX;
        dragStartMouseY = e.clientY;

        const curOff = (config.blockOffsets && config.blockOffsets[blockId]) || { x: 0, y: 0 };
        dragStartBlockX = curOff.x || 0;
        dragStartBlockY = curOff.y || 0;

        el.classList.add("is-dragging");
        selectBlock(blockId, el);

        // Show alignment guides
        const gx = document.getElementById("alignGuideX");
        const gy = document.getElementById("alignGuideY");
        if (gx) gx.style.display = "block";
        if (gy) gy.style.display = "block";
      });
    });

    // Deselect when clicking empty desk area
    const desk = document.getElementById("wordEditorDesk");
    if (desk) {
      desk.addEventListener("click", function (e) {
        if (!e.target.closest(".preview-interactive-block") && !e.target.closest(".canvas-floating-toolbar")) {
          deselectCurrentBlock();
        }
      });
    }
  }

  function initGlobalDragListeners() {
    window.addEventListener("mousemove", function (e) {
      if (!isDragging || !dragActiveEl || !dragBlockId) return;

      const dx = (e.clientX - dragStartMouseX) / zoomLevel;
      const dy = (e.clientY - dragStartMouseY) / zoomLevel;

      const newX = Math.round(dragStartBlockX + dx);
      const newY = Math.round(dragStartBlockY + dy);

      // Snap to center guideline if near 0
      const snappedX = Math.abs(newX) < 8 ? 0 : newX;

      dragActiveEl.style.transform = `translate(${snappedX}px, ${newY}px)`;

      // Guide lines positioning
      const rect = dragActiveEl.getBoundingClientRect();
      const desk = document.getElementById("wordEditorDesk");
      if (desk) {
        const deskRect = desk.getBoundingClientRect();
        const gx = document.getElementById("alignGuideX");
        const gy = document.getElementById("alignGuideY");
        if (gx) gx.style.left = (rect.left + rect.width / 2 - deskRect.left + desk.scrollLeft) + "px";
        if (gy) gy.style.top = (rect.top + rect.height / 2 - deskRect.top + desk.scrollTop) + "px";
      }

      // Show coordinates tooltip
      let tt = dragActiveEl.querySelector(".canvas-drag-coords-tooltip");
      if (!tt) {
        tt = document.createElement("div");
        tt.className = "canvas-drag-coords-tooltip";
        dragActiveEl.appendChild(tt);
      }
      tt.textContent = `X: ${snappedX}px | Y: ${newY}px`;
    });

    window.addEventListener("mouseup", function (e) {
      if (!isDragging) return;
      isDragging = false;

      const gx = document.getElementById("alignGuideX");
      const gy = document.getElementById("alignGuideY");
      if (gx) gx.style.display = "none";
      if (gy) gy.style.display = "none";

      if (dragActiveEl) {
        dragActiveEl.classList.remove("is-dragging");
        const tt = dragActiveEl.querySelector(".canvas-drag-coords-tooltip");
        if (tt) tt.remove();
      }

      if (dragBlockId) {
        const dx = (e.clientX - dragStartMouseX) / zoomLevel;
        const dy = (e.clientY - dragStartMouseY) / zoomLevel;
        const finalX = Math.round(dragStartBlockX + dx);
        const finalY = Math.round(dragStartBlockY + dy);
        const snappedX = Math.abs(finalX) < 8 ? 0 : finalX;

        if (!config.blockOffsets) config.blockOffsets = {};
        config.blockOffsets[dragBlockId] = { x: snappedX, y: finalY };

        pushHistoryState(`Ø³Ø­Ø¨ Ù…ÙˆØ¶Ø¹: ${dragBlockId} (X:${snappedX}, Y:${finalY})`);
        renderPropertiesPanel(dragBlockId);
      }

      dragBlockId = null;
      dragActiveEl = null;
    });
  }

  function determineBlockIdFromElement(el) {
    if (el.getAttribute("data-block-id")) return el.getAttribute("data-block-id");
    if (el.classList.contains("modern-a4-header")) return "headerLogo";
    if (el.classList.contains("modern-a4-title-row") || el.classList.contains("modern-a4-meta-card")) return "metaCard";
    if (el.classList.contains("modern-a4-customer-box")) return "customerBox";
    if (el.querySelector(".modern-a4-table")) return "productTable";
    if (el.classList.contains("modern-a4-summary-grid")) return "summaryGrid";
    if (el.classList.contains("modern-a4-bank-line-footer") || el.innerHTML.includes("Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ")) return "bankBox";
    if (el.classList.contains("modern-a4-manager-sig-card") || el.innerHTML.includes("ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±")) return "stampSignature";
    if (el.innerHTML.includes("Ø´Ø±ÙˆØ· ÙˆØ£Ø­ÙƒØ§Ù…")) return "termsBox";
    if (el.innerHTML.includes("img src") && el.innerHTML.includes("QR")) return "barcodeCard";
    if (el.classList.contains("modern-a4-footer") || el.innerHTML.includes("ÙØ§ØªÙˆØ±Ø© Ù…Ø­Ø±Ø±Ø© Ø¨Ø§Ù„Ø¯ÙŠÙ†Ø§Ø±")) return "footerNote";
    return "metaCard";
  }

  function selectBlock(blockId, domElement) {
    deselectCurrentBlock();
    selectedBlock = blockId;

    if (domElement) {
      domElement.classList.add("is-selected");
      injectFloatingToolbar(domElement, blockId);
    }

    if (activeSidebarTab === "props") {
      renderPropertiesPanel(blockId);
    } else {
      renderLayersList();
    }
  }

  function deselectCurrentBlock() {
    selectedBlock = null;
    const prev = containerEl.querySelectorAll(".preview-interactive-block.is-selected");
    prev.forEach(el => el.classList.remove("is-selected"));
    const tb = containerEl.querySelector(".canvas-floating-toolbar");
    if (tb) tb.remove();

    if (activeSidebarTab === "props") {
      renderPropertiesPanel(null);
    } else {
      renderLayersList();
    }
  }

  function openPropertiesForBlock(blockId) {
    if (!blockId) {
      deselectCurrentBlock();
      switchSidebarTab("props");
      return;
    }
    const el = containerEl.querySelector(`[data-block-id="${blockId}"]`);
    selectBlock(blockId, el);
    switchSidebarTab("props");
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function injectFloatingToolbar(domElement, blockId) {
    const existing = containerEl.querySelector(".canvas-floating-toolbar");
    if (existing) existing.remove();

    const regInfo = BLOCKS_REGISTRY.find(b => b.id === blockId) || { name: "Ø¹Ù†ØµØ±", mandatory: false };

    const toolbar = document.createElement("div");
    toolbar.className = "canvas-floating-toolbar";
    toolbar.innerHTML = `
      <span style="font-weight:700; color:#38bdf8; font-size:10.5px; margin-left:4px;">${escapeHtml(regInfo.name)}</span>
      <button type="button" onclick="InvoiceVisualEditor.openPropertiesForBlock('${blockId}')" title="ÙØªØ­ Ù„ÙˆØ­Ø© Ø§Ù„Ø®ØµØ§Ø¦Øµ ÙˆØ§Ù„Ø¥Ø²Ø§Ø­Ø©" style="background:#2563eb; color:#fff;">âš™ï¸ Ø§Ù„Ø®ØµØ§Ø¦Øµ</button>
      ${regInfo.mandatory ? `
        <span class="mandatory-tag">ðŸ”’ Ø¥Ù„Ø²Ø§Ù…ÙŠ</span>
      ` : `
        <button type="button" onclick="InvoiceVisualEditor.hideSelectedBlock('${blockId}')" title="Ø¥Ø®ÙØ§Ø¡ Ù…Ù† ÙˆØ±Ù‚Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©">ðŸ‘ï¸ Ø¥Ø®ÙØ§Ø¡</button>
        <button type="button" class="btn-danger" onclick="InvoiceVisualEditor.deleteSelectedBlock('${blockId}')" title="Ø­Ø°Ù Ø§Ù„Ø¹Ù†ØµØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ù„Ø¨">ðŸ—‘ï¸ Ø­Ø°Ù</button>
      `}
      <button type="button" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 0, -5)" title="ØªØ­Ø±ÙŠÙƒ Ù„Ø£Ø¹Ù„Ù‰ 5px">â¬†ï¸</button>
      <button type="button" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 0, 5)" title="ØªØ­Ø±ÙŠÙƒ Ù„Ø£Ø³ÙÙ„ 5px">â¬‡ï¸</button>
      <button type="button" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 5, 0)" title="ØªØ­Ø±ÙŠÙƒ Ù„Ù„ÙŠÙ…ÙŠÙ† 5px">âž¡ï¸</button>
      <button type="button" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', -5, 0)" title="ØªØ­Ø±ÙŠÙƒ Ù„Ù„ÙŠØ³Ø§Ø± 5px">â¬…ï¸</button>
      <button type="button" onclick="InvoiceVisualEditor.bringToFront('${blockId}')" title="ØªÙ‚Ø¯ÙŠÙ… Ù„Ù„Ø£Ù…Ø§Ù…">ðŸ” Ø£Ù…Ø§Ù…</button>
      <button type="button" onclick="InvoiceVisualEditor.sendToBack('${blockId}')" title="Ø¥Ø±Ø¬Ø§Ø¹ Ù„Ù„Ø®Ù„Ù">ðŸ”š Ø®Ù„Ù</button>
    `;

    domElement.appendChild(toolbar);
  }

  /**
   * Returns all blocks including user-added dynamic custom fields.
   */
  function getAllBlocks() {
    const customList = (config.customFields || []).map(cf => ({
      id: cf.id,
      name: `Ø­Ù‚Ù„: ${cf.label}`,
      icon: "ðŸ·ï¸",
      mandatory: false,
      isRemovable: true,
      isCustomField: true,
      customField: cf
    }));
    return [...BLOCKS_REGISTRY, ...customList];
  }

  function findBlock(blockId) {
    if (!blockId) return null;
    const b = BLOCKS_REGISTRY.find(x => x.id === blockId);
    if (b) return b;
    const cf = (config.customFields || []).find(f => f.id === blockId);
    if (cf) {
      return {
        id: cf.id,
        name: `Ø­Ù‚Ù„ Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠ: ${cf.label}`,
        icon: "ðŸ·ï¸",
        mandatory: false,
        isRemovable: true,
        isCustomField: true,
        customField: cf
      };
    }
    return null;
  }

  /**
   * Renders the Sidebar: Layers List.
   */
  function renderLayersList() {
    const content = document.getElementById("sidebarTabContent");
    if (!content) return;

    const allBlocks = getAllBlocks();
    const layersHtml = allBlocks.map(b => {
      const isSelected = selectedBlock === b.id;
      let isHidden = false;
      if (b.isCustomField) {
        isHidden = b.customField.visible === false;
      } else if (b.configKey) {
        isHidden = b.configKey.includes(".") ?
          config[b.configKey.split(".")[0]]?.[b.configKey.split(".")[1]] === false :
          config[b.configKey] === false;
      }
      const curOff = (config.blockOffsets && config.blockOffsets[b.id]) || { x: 0, y: 0 };
      const curZ = (config.blockZIndexes && config.blockZIndexes[b.id]) || 0;
      const hasOffset = (curOff.x || 0) !== 0 || (curOff.y || 0) !== 0;

      return `
        <div class="layer-item-row ${isSelected ? 'is-selected' : ''} ${isHidden ? 'is-hidden' : ''}" onclick="InvoiceVisualEditor.onLayerItemClicked('${b.id}')">
          <div class="layer-title-badge">
            <span style="font-size:14px;">${b.icon}</span>
            <div style="display:flex; flex-direction:column; min-width:0; overflow:hidden;">
              <span style="font-weight:${isSelected ? '800' : '600'}; font-size:11.5px; color:#f8fafc; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">
                ${escapeHtml(b.name)}
              </span>
              <div style="display:flex; gap:4px; font-size:9.5px; color:#94a3b8; font-family:'Almarai'; margin-top:2px;">
                ${curZ !== 0 ? `<span class="badge" style="background:#334155; color:#38bdf8; padding:1px 4px;">Z:${curZ}</span>` : ''}
                ${hasOffset ? `<span class="badge" style="background:#1e293b; color:#fbbf24; padding:1px 4px;">X:${curOff.x} Y:${curOff.y}</span>` : ''}
                ${isHidden ? `<span class="badge" style="background:#451a1a; color:#f87171; padding:1px 4px;">Ù…Ø®ÙÙŠ</span>` : ''}
                ${b.isCustomField ? `<span class="badge" style="background:#1e3a5f; color:#38bdf8; padding:1px 4px;">Ù…Ø®ØµØµ</span>` : ''}
              </div>
            </div>
          </div>
          <div class="layer-actions" onclick="event.stopPropagation()">
            <button type="button" class="layer-btn" onclick="InvoiceVisualEditor.openPropertiesForBlock('${b.id}')" title="ØªØ¹Ø¯ÙŠÙ„ Ø®ØµØ§Ø¦Øµ ÙˆÙ…ÙˆØ¶Ø¹ Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù†ØµØ± Ø¨Ø§Ù„ØªÙØµÙŠÙ„" style="color:#38bdf8;">
              âš™ï¸
            </button>
            ${b.mandatory ? `
              <span class="mandatory-tag" title="Ø¹Ù†ØµØ± Ø¥Ù„Ø²Ø§Ù…ÙŠ Ù…Ø­Ø§Ø³Ø¨ÙŠØ§Ù‹ ÙˆÙ‚Ø§Ù†ÙˆÙ†ÙŠØ§Ù‹ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø­Ø°ÙÙ‡">ðŸ”’ Ø¥Ù„Ø²Ø§Ù…ÙŠ</span>
            ` : `
              <button type="button" class="layer-btn" onclick="InvoiceVisualEditor.toggleBlockVisibility('${b.id}')" title="${isHidden ? 'Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø¹Ù†ØµØ±' : 'Ø¥Ø®ÙØ§Ø¡ Ø§Ù„Ø¹Ù†ØµØ±'}">
                ${isHidden ? 'ðŸ™ˆ' : 'ðŸ‘ï¸'}
              </button>
              ${b.isRemovable ? `
                <button type="button" class="layer-btn" onclick="InvoiceVisualEditor.deleteSelectedBlock('${b.id}')" title="Ø­Ø°Ù Ø§Ù„Ø¹Ù†ØµØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ù„Ø¨" style="color:#ef4444;">
                  ðŸ—‘ï¸
                </button>
              ` : ''}
            `}
            <button type="button" class="layer-btn" onclick="InvoiceVisualEditor.bringToFront('${b.id}')" title="Ø±ÙØ¹ Ù„Ù„Ø£Ù…Ø§Ù… (Z-Index)">ðŸ”</button>
            <button type="button" class="layer-btn" onclick="InvoiceVisualEditor.sendToBack('${b.id}')" title="ØªÙ†Ø²ÙŠÙ„ Ù„Ù„Ø®Ù„Ù (Z-Index)">ðŸ”š</button>
          </div>
        </div>
      `;
    }).join("");

    content.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div>
          <span style="font-size:12.5px; font-weight:800; color:#38bdf8;">ðŸ—ºï¸ Ø¹Ù†Ø§ØµØ± ÙˆØ·Ø¨Ù‚Ø§Øª Ø§Ù„ÙØ§ØªÙˆØ±Ø©</span>
          <div style="font-size:10.5px; color:#94a3b8;">Ø¥Ø¬Ù…Ø§Ù„ÙŠ ${allBlocks.length} Ø¹Ù†Ø§ØµØ± Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„ØªØ­ÙƒÙ…</div>
        </div>
        <button type="button" class="btn btn-outline" style="padding:2px 8px; font-size:11px;" onclick="InvoiceVisualEditor.resetAllOffsets()" title="Ø¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ† Ù…ÙˆØ§Ù‚Ø¹ ÙƒØ§ÙØ© Ø§Ù„Ø¹Ù†Ø§ØµØ± Ø¥Ù„Ù‰ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ">
          ðŸ”„ Ø¶Ø¨Ø· Ø§Ù„Ù…ÙˆØ§Ø¶Ø¹
        </button>
      </div>

      <div style="font-size:11px; color:#94a3b8; line-height:1.5; margin-bottom:10px; background:#0f172a; padding:8px 10px; border-radius:6px; border:1px solid #334155;">
        ðŸ’¡ <strong>Ø§Ù„ØªØ­ÙƒÙ…:</strong> Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø£ÙŠ Ø³Ø·Ø± Ù„ØªØ­Ø¯ÙŠØ¯ Ø§Ù„Ø¹Ù†ØµØ± ÙÙŠ ÙˆØ±Ù‚Ø© Ø§Ù„ÙØ§ØªÙˆØ±Ø©ØŒ Ø£Ùˆ Ø§Ø¶ØºØ· <strong>âš™ï¸</strong> Ù„Ø¶Ø¨Ø· Ø®ØµØ§Ø¦ØµÙ‡ ÙˆÙ…ÙƒØ§Ù†Ù‡ Ø¨Ø¯Ù‚Ø©.
      </div>

      <div class="layers-scroll-container">
        ${layersHtml}
      </div>
    `;
  }

  function renderPropertiesPanel(blockId) {
    const content = document.getElementById("sidebarTabContent");
    if (!content) return;

    const allBlocks = getAllBlocks();

    if (!blockId) {
      // General Template Properties + Element Quick Picker
      content.innerHTML = `
        <div style="font-size:13px; font-weight:800; color:#38bdf8; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
          <span>âš™ï¸</span> <span>Ù„ÙˆØ­Ø© Ø§Ù„Ø®ØµØ§Ø¦Øµ ÙˆØ§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¹Ø§Ù…Ø©</span>
        </div>

        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <label style="font-size:11.5px; font-weight:700; color:#f8fafc; display:block; margin-bottom:6px;">ðŸŽ¯ Ø§Ø®ØªØ± Ø¹Ù†ØµØ±Ø§Ù‹ Ù„ØªØ¹Ø¯ÙŠÙ„ Ø®ØµØ§Ø¦ØµÙ‡ Ø¨Ø§Ù„ØªÙØµÙŠÙ„:</label>
          <select class="form-control" style="font-size:12px; padding:6px 10px; background:#1e293b; color:#fff; border-color:#475569;" onchange="InvoiceVisualEditor.openPropertiesForBlock(this.value)">
            <option value="">-- Ø§Ø¶ØºØ· Ù‡Ù†Ø§ Ù„Ø§Ø®ØªÙŠØ§Ø± Ø£ÙŠ Ø¹Ù†ØµØ± --</option>
            ${allBlocks.map(b => `<option value="${b.id}">${b.icon} ${escapeHtml(b.name)}</option>`).join("")}
          </select>
        </div>

        <!-- Global Formatting Options -->
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:10px;">ðŸ“ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„ØµÙØ­Ø© ÙˆØ§Ù„Ø®Ø·:</strong>

          <div class="form-group" style="margin-bottom:8px;">
            <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:2px;">Ù…Ù‚Ø§Ø³ Ø§Ù„ÙˆØ±Ù‚:</label>
            <select class="form-control" style="font-size:11.5px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.setPaperSize(this.value)">
              <option value="A4" ${config.paperSize === 'A4' ? 'selected' : ''}>ðŸ“„ ÙˆØ±Ù‚Ø© Ø±Ø³Ù…ÙŠØ© A4</option>
              <option value="80mm" ${config.paperSize === '80mm' ? 'selected' : ''}>ðŸ§¾ Ø¥ÙŠØµØ§Ù„ Ø­Ø±Ø§Ø±ÙŠ 80mm</option>
              <option value="58mm" ${config.paperSize === '58mm' ? 'selected' : ''}>ðŸ§¾ Ø¥ÙŠØµØ§Ù„ Ø­Ø±Ø§Ø±ÙŠ 58mm</option>
            </select>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div>
              <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:2px;">Ù†ÙˆØ¹ Ø§Ù„Ø®Ø·:</label>
              <select class="form-control" style="font-size:11.5px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.setFontFamily(this.value)">
                <option value="Cairo" ${config.fontFamily === 'Cairo' ? 'selected' : ''}>Cairo (Ù‡Ù†Ø¯Ø³ÙŠ)</option>
                <option value="Amiri" ${config.fontFamily === 'Amiri' ? 'selected' : ''}>Amiri (ÙƒÙ„Ø§Ø³ÙŠÙƒÙŠ)</option>
                <option value='Almarai' ${config.fontFamily === 'Almarai' ? 'selected' : ''}>Almarai</option>
              </select>
            </div>
            <div>
              <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:2px;">Ø­Ø¬Ù… Ø§Ù„Ø®Ø·:</label>
              <select class="form-control" style="font-size:11.5px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.setFontSize(parseInt(this.value))">
                <option value="10" ${config.fontSize === 10 ? 'selected' : ''}>10pt</option>
                <option value="11" ${config.fontSize === 11 ? 'selected' : ''}>11pt</option>
                <option value="12" ${config.fontSize === 12 ? 'selected' : ''}>12pt</option>
                <option value="13" ${config.fontSize === 13 ? 'selected' : ''}>13pt</option>
                <option value="14" ${config.fontSize === 14 ? 'selected' : ''}>14pt</option>
              </select>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; padding-top:8px; border-top:1px dashed #334155;">
            <span style="font-size:11px; color:#94a3b8;">Ø§Ù„Ù„ÙˆÙ† Ø§Ù„Ù…Ù…ÙŠØ² (Accent):</span>
            <input type="color" value="${config.accentColor || '#1e40af'}" onchange="InvoiceVisualEditor.setAccentColor(this.value)" style="width:34px; height:26px; border:none; border-radius:4px; cursor:pointer;">
          </div>
        </div>

        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ“‹ ØªØ®ØµÙŠØµ Ø£Ø¹Ù…Ø¯Ø© Ø§Ù„Ø¬Ø¯ÙˆÙ„:</strong>
          <button type="button" class="btn btn-primary" style="width:100%; font-size:12px; padding:6px;" onclick="InvoiceVisualEditor.openTableColumnsModal()">
            ðŸ“‹ ØªØ®ØµÙŠØµ Ø£Ø¹Ù…Ø¯Ø© Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØªØ³Ù…ÙŠØ§ØªÙ‡Ø§
          </button>
        </div>
      `;
      return;
    }

    const b = findBlock(blockId);
    if (!b) return;

    const curOff = (config.blockOffsets && config.blockOffsets[blockId]) || { x: 0, y: 0 };
    const curZ = (config.blockZIndexes && config.blockZIndexes[blockId]) || 0;
    let isHidden = false;
    if (b.isCustomField) {
      isHidden = b.customField.visible === false;
    } else if (b.configKey) {
      isHidden = b.configKey.includes(".") ?
        config[b.configKey.split(".")[0]]?.[b.configKey.split(".")[1]] === false :
        config[b.configKey] === false;
    }

    content.innerHTML = `
      <!-- Element Switcher Dropdown at Top -->
      <div style="margin-bottom:10px;">
        <label style="font-size:10.5px; color:#94a3b8; display:block; margin-bottom:3px;">Ø§Ù„Ø¹Ù†ØµØ± Ø§Ù„Ù…Ø­Ø¯Ø¯ Ø­Ø§Ù„ÙŠØ§Ù‹:</label>
        <select class="form-control" style="font-size:12px; padding:5px 8px; background:#0f172a; color:#38bdf8; font-weight:700; border-color:#334155;" onchange="InvoiceVisualEditor.openPropertiesForBlock(this.value)">
          ${allBlocks.map(x => `<option value="${x.id}" ${x.id === blockId ? 'selected' : ''}>${x.icon} ${escapeHtml(x.name)}</option>`).join("")}
        </select>
      </div>

      <!-- Legal Status & Visibility Toggle -->
      <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span style="font-weight:700; font-size:12px; color:#f8fafc;">${b.icon} ${escapeHtml(b.name)}</span>
          ${b.mandatory ? '<span class="mandatory-tag">ðŸ”’ Ø¥Ù„Ø²Ø§Ù…ÙŠ Ù‚Ø§Ù†ÙˆÙ†ÙŠØ§Ù‹</span>' : '<span class="badge" style="background:#1e3a5f; color:#38bdf8; font-size:9.5px;">Ø¹Ù†ØµØ± Ù…Ø±Ù†</span>'}
        </div>

        ${b.isCustomField ? `
          <div style="font-size:11px; color:#94a3b8; margin-bottom:6px;">
            <div>Ø§Ù„Ø±Ù…Ø²: <code style="color:#38bdf8;">${escapeHtml(b.customField.token)}</code></div>
            <div>Ø§Ù„Ù‚ÙŠÙ…Ø©: <strong style="color:#f8fafc;">${escapeHtml(b.customField.sample)}</strong></div>
          </div>
          <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #334155;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; color:#f8fafc;">
              <input type="checkbox" ${!isHidden ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleBlockVisibility('${blockId}')">
              <span>Ø¥Ø¸Ù‡Ø§Ø± Ù‡Ø°Ø§ Ø§Ù„Ø­Ù‚Ù„ ÙÙŠ Ø§Ù„Ù…Ø³ØªÙ†Ø¯ ÙˆØ§Ù„Ø·Ø¨Ø§Ø¹Ø©</span>
            </label>
          </div>
        ` : (b.configKey ? `
          <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #334155;">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; color:#f8fafc;">
              <input type="checkbox" ${!isHidden ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleBlockVisibility('${blockId}')">
              <span>Ø¥Ø¸Ù‡Ø§Ø± Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù†ØµØ± ÙÙŠ Ø§Ù„Ù…Ø³ØªÙ†Ø¯ ÙˆØ§Ù„Ø·Ø¨Ø§Ø¹Ø©</span>
            </label>
          </div>
        ` : '')}

        ${b.isCustomField ? `
          <div style="margin-top:10px; padding-top:8px; border-top:1px solid #334155;">
            <button type="button" class="btn btn-outline" style="width:100%; color:#f87171; border-color:#ef4444; font-size:11.5px; padding:5px;" onclick="InvoiceVisualEditor.deleteCustomField('${blockId}')">
              ðŸ—‘ï¸ Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ø­Ù‚Ù„ Ù…Ù† Ø§Ù„ÙØ§ØªÙˆØ±Ø©
            </button>
          </div>
        ` : ''}
      </div>

      <!-- Numeric Positioning & Layer Ordering (Stages 1.1, 1.2, 1.3) -->
      <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
        <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ“ Ø§Ù„Ù…ÙˆØ¶Ø¹ Ø§Ù„Ø¯Ù‚ÙŠÙ‚ Ø¨Ø§Ù„Ø£Ø±Ù‚Ø§Ù… (X / Y) ÙˆØªØ±ØªÙŠØ¨ Ø§Ù„Ø·Ø¨Ù‚Ø§Øª:</strong>
        
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:2px;">Ø§Ù„Ø¥Ø²Ø§Ø­Ø© Ø§Ù„Ø£ÙÙ‚ÙŠØ© X (px):</label>
            <input type="number" class="form-control" value="${curOff.x || 0}" style="font-size:11.5px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.setBlockOffset('${blockId}', parseInt(this.value) || 0, ${curOff.y || 0})">
          </div>
          <div>
            <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:2px;">Ø§Ù„Ø¥Ø²Ø§Ø­Ø© Ø§Ù„Ø±Ø£Ø³ÙŠØ© Y (px):</label>
            <input type="number" class="form-control" value="${curOff.y || 0}" style="font-size:11.5px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.setBlockOffset('${blockId}', ${curOff.x || 0}, parseInt(this.value) || 0)">
          </div>
        </div>

        <div style="display:flex; gap:5px; margin-bottom:12px;">
          <button type="button" class="btn btn-outline" style="flex:1; padding:4px; font-size:11px;" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 0, -5)">â¬†ï¸ +5</button>
          <button type="button" class="btn btn-outline" style="flex:1; padding:4px; font-size:11px;" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 0, 5)">â¬‡ï¸ -5</button>
          <button type="button" class="btn btn-outline" style="flex:1; padding:4px; font-size:11px;" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', 5, 0)">âž¡ï¸ ÙŠÙ…ÙŠÙ†</button>
          <button type="button" class="btn btn-outline" style="flex:1; padding:4px; font-size:11px;" onclick="InvoiceVisualEditor.nudgeBlock('${blockId}', -5, 0)">â¬…ï¸ ÙŠØ³Ø§Ø±</button>
          <button type="button" class="btn btn-outline" style="padding:4px 8px; font-size:11px;" onclick="InvoiceVisualEditor.resetBlockPosition('${blockId}')" title="Ø¥Ø¹Ø§Ø¯Ø© Ù„Ù„Ù…ÙˆØ¶Ø¹ Ø§Ù„Ø£ØµÙ„ÙŠ">ðŸ”„</button>
        </div>

        <div style="border-top:1px dashed #334155; padding-top:8px;">
          <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:4px;">ØªØ±ØªÙŠØ¨ Ø§Ù„Ø·Ø¨Ù‚Ø§Øª Ø£Ù…Ø§Ù…/Ø®Ù„Ù (Z-Index: <strong style="color:#38bdf8;">${curZ}</strong>):</label>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-outline" style="flex:1; padding:5px; font-size:11px;" onclick="InvoiceVisualEditor.bringToFront('${blockId}')">ðŸ” Ø±ÙØ¹ Ù„Ù„Ø£Ù…Ø§Ù…</button>
            <button type="button" class="btn btn-outline" style="flex:1; padding:5px; font-size:11px;" onclick="InvoiceVisualEditor.sendToBack('${blockId}')">ðŸ”š ØªÙ†Ø²ÙŠÙ„ Ù„Ù„Ø®Ù„Ù</button>
          </div>
        </div>
      </div>

      <!-- Specific Component Property Editors -->
      ${blockId === 'headerLogo' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ–¼ï¸ Ø®ÙŠØ§Ø±Ø§Øª Ø§Ù„Ø´Ø¹Ø§Ø± ÙˆØ§Ù„Ù‡ÙˆÙŠØ©:</strong>
          <label style="font-size:11px; color:#94a3b8; display:block; margin-bottom:4px;">Ø¹Ø±Ø¶ Ø§Ù„Ø´Ø¹Ø§Ø± (${config.logoWidth || 180}px):</label>
          <input type="range" min="60" max="260" value="${config.logoWidth || 180}" style="width:100%; margin-bottom:10px;" oninput="InvoiceVisualEditor.updateLogoWidth(parseInt(this.value))">
          
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showStoreName !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showStoreName', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø§Ø³Ù… Ø§Ù„Ù…ØªØ¬Ø± (Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ø±ÙˆÙƒ)</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showAddress !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showAddress', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ù…ØªØ¬Ø± ÙÙŠ Ø§Ù„ØªØ±ÙˆÙŠØ³Ø©</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; cursor:pointer;">
            <input type="checkbox" ${config.showPhone !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showPhone', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ ÙÙŠ Ø§Ù„ØªØ±ÙˆÙŠØ³Ø©</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'metaCard' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ§¾ ÙƒØ¨Ø³ÙˆÙ„Ø© Ø§Ù„Ø¹Ù†ÙˆØ§Ù† ÙˆØ§Ù„Ø±Ù‚Ù… ÙˆØ§Ù„ØªØ§Ø±ÙŠØ®:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showDocTitle !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showDocTitle', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ù…Ø³ØªÙ†Ø¯ (ÙØ§ØªÙˆØ±Ø© Ø¨ÙŠØ¹)</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showDocNumber !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showDocNumber', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø§Ù„ØªØ³Ù„Ø³Ù„ÙŠ</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showDate !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showDate', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± ØªØ§Ø±ÙŠØ® Ø¥ØµØ¯Ø§Ø± Ø§Ù„ÙØ§ØªÙˆØ±Ø©</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'customerBox' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ‘¤ ØµÙ†Ø¯ÙˆÙ‚ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; cursor:pointer;">
            <input type="checkbox" ${config.showCustomer !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showCustomer', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¹Ù…ÙŠÙ„ (Ø§Ù„Ø§Ø³Ù…ØŒ Ø§Ù„Ø¹Ù†ÙˆØ§Ù†ØŒ NIF)</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'productTable' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ“‹ Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ø¨Ù†ÙˆØ¯ ÙˆØ§Ù„Ù…Ù†ØªØ¬Ø§Øª:</strong>
          <button type="button" class="btn btn-primary" style="width:100%; font-size:12px; padding:6px; margin-bottom:8px;" onclick="InvoiceVisualEditor.openTableColumnsModal()">
            ðŸ“‹ ØªØ®ØµÙŠØµ Ø£Ø¹Ù…Ø¯Ø© Ø§Ù„Ø¬Ø¯ÙˆÙ„ ÙˆØªØ³Ù…ÙŠØ§ØªÙ‡Ø§
          </button>
          <div style="font-size:10.5px; color:#94a3b8; line-height:1.5;">
            ÙŠÙ…ÙƒÙ†Ùƒ Ø¥Ø¸Ù‡Ø§Ø± Ø£Ùˆ Ø¥Ø®ÙØ§Ø¡ Ø£Ø¹Ù…Ø¯Ø©: Ø§Ù„Ø±Ù…Ø² (SKU)ØŒ Ø§Ø³Ù… Ø§Ù„ØµÙ†ÙØŒ Ø§Ù„ÙƒÙ…ÙŠØ©ØŒ Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©ØŒ Ø§Ù„Ø®ØµÙ…ØŒ Ù†Ø³Ø¨Ø© Ø§Ù„Ø¶Ø±ÙŠØ¨Ø©ØŒ ÙˆØ§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ÙƒÙ„ÙŠ Ù„Ù„Ø¨Ù†Ø¯.
          </div>
        </div>
      ` : ''}

      ${blockId === 'summaryGrid' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ’° Ù…Ù„Ø®Øµ Ø§Ù„Ù…Ø¨Ø§Ù„Øº ÙˆØ§Ù„ØªÙÙ‚ÙŠØ·:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showSubtotal !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showSubtotal', this.checked)">
            <span>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ÙØ±Ø¹ÙŠ Ø§Ù„ØµØ§ÙÙŠ (HT)</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showDiscount !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showDiscount', this.checked)">
            <span>Ø³Ø·Ø± Ø§Ù„ØªØ®ÙÙŠØ¶ ÙˆØ§Ù„Ø®ØµÙ…</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showTax !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showTax', this.checked)">
            <span>Ø³Ø·Ø± Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© (TVA)</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showGrandTotal !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showGrandTotal', this.checked)">
            <span>Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ù†Ù‡Ø§Ø¦ÙŠ (TTC)</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showPaidAmount !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showPaidAmount', this.checked)">
            <span>Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø¯ÙÙˆØ¹</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showRemainingAmount !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showRemainingAmount', this.checked)">
            <span>Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…ØªØ¨Ù‚ÙŠ</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; cursor:pointer;">
            <input type="checkbox" ${config.showTafqeet !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showTafqeet', this.checked)">
            <span>Ø§Ù„ØªÙÙ‚ÙŠØ· Ø¨Ø§Ù„Ø­Ø±ÙˆÙ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ (Tafqeet)</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'barcodeCard' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ“± Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙˆØ±Ù…Ø² Ø§Ù„Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ø§Ù„Ø³Ø±ÙŠØ¹Ø© QR:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showBarcode !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showBarcode', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„Ø´Ø±ÙŠØ·ÙŠ Code 128</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; cursor:pointer;">
            <input type="checkbox" ${config.showQr !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showQr', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø±Ù…Ø² Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø³Ø±ÙŠØ¹ (QR Code)</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'termsBox' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ›ï¸ Ø§Ù„Ø´Ø±ÙˆØ· ÙˆØ§Ù„Ø£Ø­ÙƒØ§Ù…:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:8px; cursor:pointer;">
            <input type="checkbox" ${config.showNotes !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showNotes', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ø´Ø±ÙˆØ· ÙˆØ§Ù„Ù…Ù„Ø§Ø­Ø¸Ø§Øª</span>
          </label>
        </div>
      ` : ''}

      ${blockId === 'bankBox' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ¦ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ / CCP:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:6px; cursor:pointer;">
            <input type="checkbox" ${config.showBankDetails !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showBankDetails', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø´Ø±ÙŠØ· Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ ÙÙŠ Ø§Ù„ØªØ°ÙŠÙŠÙ„</span>
          </label>
          <div style="font-size:10.5px; color:#94a3b8; line-height:1.4;">
            ØªØ¤Ø®Ø° Ø£Ø±Ù‚Ø§Ù… Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ù…Ù† Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø¹ØªÙ…Ø¯.
          </div>
        </div>
      ` : ''}

      ${blockId === 'stampSignature' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ–‹ï¸ ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:8px; cursor:pointer;">
            <input type="checkbox" ${config.showManagerSignature !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showManagerSignature', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± ØµÙ†Ø¯ÙˆÙ‚ ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±</span>
          </label>
          <label style="font-size:11px; font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;">ØªØ³Ù…ÙŠØ© ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„ØªÙˆÙ‚ÙŠØ¹:</label>
          <input type="text" class="form-control" value="${escapeHtml(config.managerSignatureTitle || 'ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±')}" style="font-size:11.5px; padding:4px 8px; margin-bottom:8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.updateManagerSigTitle(this.value)">
          
          <label style="font-size:11px; font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;">Ø±Ø§Ø¨Ø· ØµÙˆØ±Ø© Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø´ÙØ§ÙØ© (Ø§Ø®ØªÙŠØ§Ø±ÙŠ):</label>
          <input type="text" class="form-control" value="${escapeHtml(config.managerSignatureUrl || '')}" placeholder="/assets/img/signatures/manager.png" style="font-size:11px; padding:4px 8px; background:#1e293b; color:#fff;" onchange="InvoiceVisualEditor.updateManagerSigUrl(this.value)">
        </div>
      ` : ''}

      ${blockId === 'footerNote' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸ’¬ Ø±Ø³Ø§Ù„Ø© ØªØ°ÙŠÙŠÙ„ Ø§Ù„ÙØ§ØªÙˆØ±Ø©:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:8px; cursor:pointer;">
            <input type="checkbox" ${config.showFooter !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('showFooter', this.checked)">
            <span>Ø¥Ø¸Ù‡Ø§Ø± Ø±Ø³Ø§Ù„Ø© Ø§Ù„ØªØ°ÙŠÙŠÙ„ ÙÙŠ Ø£Ø³ÙÙ„ Ø§Ù„ØµÙØ­Ø©</span>
          </label>
          <label style="font-size:11px; font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;">Ù†Øµ Ø±Ø³Ø§Ù„Ø© Ø§Ù„ØªØ°ÙŠÙŠÙ„:</label>
          <textarea class="form-control" rows="2" style="font-size:11.5px; padding:6px; background:#1e293b; color:#fff; resize:vertical;" onchange="InvoiceVisualEditor.updateFooterMessage(this.value)">${escapeHtml(config.footerMessage || '')}</textarea>
        </div>
      ` : ''}

      ${blockId === 'watermarkBg' ? `
        <div style="background:#0f172a; padding:12px; border-radius:8px; border:1px solid #334155; margin-bottom:12px;">
          <strong style="font-size:12px; color:#38bdf8; display:block; margin-bottom:8px;">ðŸŒŠ Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù…Ø§Ø¦ÙŠØ© Ø§Ù„Ø´ÙØ§ÙØ©:</strong>
          <label style="display:flex; align-items:center; gap:8px; font-size:11.5px; color:#f8fafc; margin-bottom:8px; cursor:pointer;">
            <input type="checkbox" ${config.watermark?.enabled !== false ? 'checked' : ''} onchange="InvoiceVisualEditor.toggleConfigKey('watermark.enabled', this.checked)">
            <span>ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù…Ø§Ø¦ÙŠØ© Ø®Ù„Ù Ù…Ø­ØªÙˆÙ‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø©</span>
          </label>
          <label style="font-size:11px; font-weight:700; color:#94a3b8; display:block; margin-bottom:4px;">Ø´ÙØ§ÙÙŠØ© Ø§Ù„Ø¹Ù„Ø§Ù…Ø© (${Math.round((config.watermark?.opacity || 0.05) * 100)}%):</label>
          <input type="range" min="0" max="50" value="${Math.round((config.watermark?.opacity || 0.05) * 100)}" style="width:100%;" oninput="InvoiceVisualEditor.updateWatermarkOpacity(parseInt(this.value) / 100)">
        </div>
      ` : ''}
    `;
  }

  function switchSidebarTab(tabName) {
    activeSidebarTab = tabName;
    const tabLayersBtn = document.getElementById("tabLayersBtn");
    const tabPropsBtn = document.getElementById("tabPropsBtn");
    if (tabName === "layers") {
      tabLayersBtn?.classList.add("active");
      tabPropsBtn?.classList.remove("active");
      renderLayersList();
    } else {
      tabPropsBtn?.classList.add("active");
      tabLayersBtn?.classList.remove("active");
      renderPropertiesPanel(selectedBlock);
    }
  }

  function resetAllOffsets() {
    if (confirm("Ù‡Ù„ ØªØ±ÙŠØ¯ Ø¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ù…ÙˆØ§Ù‚Ø¹ ÙˆØ¥Ø­Ø¯Ø§Ø«ÙŠØ§Øª ÙƒØ§ÙØ© Ø§Ù„Ø¹Ù†Ø§ØµØ± Ø¥Ù„Ù‰ Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©ØŸ")) {
      config.blockOffsets = {};
      config.blockZIndexes = {};
      pushHistoryState("Ø¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ù…ÙˆØ§Ù‚Ø¹ ÙƒØ§ÙØ© Ø§Ù„Ø¹Ù†Ø§ØµØ± Ù„Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ");
      renderDocumentPages();
      renderLayersList();
      if (selectedBlock && activeSidebarTab === "props") renderPropertiesPanel(selectedBlock);
      toast("ØªÙ…Øª Ø¥Ø¹Ø§Ø¯Ø© Ø¶Ø¨Ø· ÙƒØ§ÙØ© Ø§Ù„Ù…ÙˆØ§Ù‚Ø¹ Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
  }

  // ==========================================
  // Actions, Transformations & Position Mutators
  // ==========================================
  function setBlockOffset(blockId, x, y) {
    if (!config.blockOffsets) config.blockOffsets = {};
    config.blockOffsets[blockId] = { x, y };
    pushHistoryState(`ØªØ¹Ø¯ÙŠÙ„ Ù…ÙˆØ¶Ø¹ ${blockId}: X:${x}, Y:${y}`);
    renderDocumentPages();
    renderPropertiesPanel(blockId);
  }

  function nudgeBlock(blockId, deltaX, deltaY) {
    if (!config.blockOffsets) config.blockOffsets = {};
    const cur = config.blockOffsets[blockId] || { x: 0, y: 0 };
    setBlockOffset(blockId, (cur.x || 0) + deltaX, (cur.y || 0) + deltaY);
  }

  function resetBlockPosition(blockId) {
    if (config.blockOffsets && config.blockOffsets[blockId]) {
      delete config.blockOffsets[blockId];
      pushHistoryState(`Ø¥Ø¹Ø§Ø¯Ø© Ù…ÙˆØ¶Ø¹ ${blockId} Ù„Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ`);
      renderDocumentPages();
      renderPropertiesPanel(blockId);
    }
  }

  function bringToFront(blockId) {
    if (!config.blockZIndexes) config.blockZIndexes = {};
    const curZ = config.blockZIndexes[blockId] || 0;
    config.blockZIndexes[blockId] = curZ + 10;
    pushHistoryState(`Ø±ÙØ¹ ${blockId} Ù„Ù„Ø£Ù…Ø§Ù… (z-index)`);
    renderDocumentPages();
    renderLayersList();
    renderPropertiesPanel(blockId);
    toast(`ØªÙ… Ø±ÙØ¹ ${blockId} Ø¥Ù„Ù‰ Ø·Ø¨Ù‚Ø© Ø£Ù…Ø§Ù…ÙŠØ© Ø£Ø¹Ù„Ù‰`, "info");
  }

  function sendToBack(blockId) {
    if (!config.blockZIndexes) config.blockZIndexes = {};
    const curZ = config.blockZIndexes[blockId] || 0;
    config.blockZIndexes[blockId] = Math.max(-10, curZ - 10);
    pushHistoryState(`ØªÙ†Ø²ÙŠÙ„ ${blockId} Ù„Ù„Ø®Ù„Ù (z-index)`);
    renderDocumentPages();
    renderLayersList();
    renderPropertiesPanel(blockId);
    toast(`ØªÙ… ØªÙ†Ø²ÙŠÙ„ ${blockId} Ø¥Ù„Ù‰ Ø·Ø¨Ù‚Ø© Ø®Ù„ÙÙŠØ©`, "info");
  }

  function setPaperSize(size) {
    config.paperSize = size;
    pushHistoryState(`ØªØºÙŠÙŠØ± Ø­Ø¬Ù… Ø§Ù„ÙˆØ±Ù‚ Ø¥Ù„Ù‰ ${size}`);
    renderEditorShell();
    renderDocumentPages();
  }

  function setSampleMode(mode) {
    sampleMode = mode;
    renderDocumentPages();
  }

  function setFontFamily(font) {
    config.fontFamily = font;
    pushHistoryState(`ØªØºÙŠÙŠØ± Ù†ÙˆØ¹ Ø§Ù„Ø®Ø· Ø¥Ù„Ù‰ ${font}`);
    renderDocumentPages();
  }

  function setFontSize(size) {
    config.fontSize = size;
    pushHistoryState(`ØªØºÙŠÙŠØ± Ø­Ø¬Ù… Ø§Ù„Ø®Ø· Ø¥Ù„Ù‰ ${size}pt`);
    renderDocumentPages();
  }

  function setAccentColor(color) {
    config.accentColor = color;
    pushHistoryState(`ØªØºÙŠÙŠØ± Ø§Ù„Ù„ÙˆÙ† Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ø¥Ù„Ù‰ ${color}`);
    renderDocumentPages();
  }

  function setZoom(level) {
    zoomLevel = level;
    const wrapper = document.getElementById("wordPaperPagesWrapper");
    if (wrapper) wrapper.style.transform = `scale(${zoomLevel})`;
    updateStatusBar();
  }

  function toggleMargins() {
    showMargins = !showMargins;
    renderDocumentPages();
  }

  function updateLogoWidth(w) {
    config.logoWidth = w;
    renderDocumentPages();
    pushHistoryState(`ØªØ¹Ø¯ÙŠÙ„ Ø­Ø¬Ù… Ø§Ù„Ø´Ø¹Ø§Ø±: ${w}px`);
  }

  function updateManagerSigTitle(tit) {
    config.managerSignatureTitle = tit.trim() || "ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±";
    pushHistoryState(`ØªØ¹Ø¯ÙŠÙ„ ØªØ³Ù…ÙŠØ© ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±`);
    renderDocumentPages();
  }

  function updateManagerSigUrl(url) {
    config.managerSignatureUrl = url.trim();
    pushHistoryState(`ØªØ¹Ø¯ÙŠÙ„ ØµÙˆØ±Ø© ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¯ÙŠØ±`);
    renderDocumentPages();
  }

  function updateWatermarkOpacity(op) {
    if (!config.watermark) config.watermark = {};
    config.watermark.opacity = op;
    renderDocumentPages();
    pushHistoryState(`ØªØ¹Ø¯ÙŠÙ„ Ø´ÙØ§ÙÙŠØ© Ø§Ù„Ø¹Ù„Ø§Ù…Ø© Ø§Ù„Ù…Ø§Ø¦ÙŠØ©: ${Math.round(op * 100)}%`);
  }

  function updateFooterMessage(msg) {
    config.footerMessage = msg.trim();
    pushHistoryState("ØªØ¹Ø¯ÙŠÙ„ Ù†Øµ Ø±Ø³Ø§Ù„Ø© Ø§Ù„ØªØ°ÙŠÙŠÙ„");
    renderDocumentPages();
  }

  function toggleConfigKey(key, value) {
    if (key.includes(".")) {
      const parts = key.split(".");
      if (!config[parts[0]]) config[parts[0]] = {};
      config[parts[0]][parts[1]] = value;
    } else {
      config[key] = value;
    }
    pushHistoryState(`ØªØ¨Ø¯ÙŠÙ„ Ø¸Ù‡ÙˆØ± Ø¹Ù†ØµØ±: ${key}`);
    renderDocumentPages();
    renderLayersList();
    if (selectedBlock && activeSidebarTab === "props") renderPropertiesPanel(selectedBlock);
  }

  function hideSelectedBlock(blockId) {
    const b = BLOCKS_REGISTRY.find(x => x.id === blockId);
    if (!b || b.mandatory) {
      toast("Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù†ØµØ± Ø¥Ù„Ø²Ø§Ù…ÙŠ Ù…Ø­Ø§Ø³Ø¨ÙŠØ§Ù‹ ÙˆØ¬Ø¨Ø§Ø¦ÙŠØ§Ù‹ ÙˆÙ„Ø§ ÙŠÙ…ÙƒÙ† Ø¥Ø®ÙØ§Ø¤Ù‡", "warning");
      return;
    }
    if (b.configKey) {
      if (b.configKey.includes(".")) {
        const parts = b.configKey.split(".");
        if (!config[parts[0]]) config[parts[0]] = {};
        config[parts[0]][parts[1]] = false;
      } else {
        config[b.configKey] = false;
      }
      pushHistoryState(`Ø¥Ø®ÙØ§Ø¡: ${b.name}`);
      renderDocumentPages();
      renderLayersList();
      if (selectedBlock === blockId && activeSidebarTab === "props") renderPropertiesPanel(blockId);
      toast(`ØªÙ… Ø¥Ø®ÙØ§Ø¡ ${b.name} Ø¨Ù†Ø¬Ø§Ø­`, "info");
    }
  }

  function deleteCustomField(fieldId) {
    if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ø­Ù‚Ù„ Ù…Ù† ØªØµÙ…ÙŠÙ… Ø§Ù„ÙØ§ØªÙˆØ±Ø©ØŸ")) return;
    config.customFields = (config.customFields || []).filter(f => f.id !== fieldId);
    if (config.blockOffsets) delete config.blockOffsets[fieldId];
    if (config.blockZIndexes) delete config.blockZIndexes[fieldId];
    if (selectedBlock === fieldId) deselectCurrentBlock();
    pushHistoryState("Ø­Ø°Ù Ø­Ù‚Ù„ Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠ");
    renderDocumentPages();
    renderLayersList();
    if (activeSidebarTab === "props") renderPropertiesPanel();
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ø­Ù‚Ù„ Ø¨Ù†Ø¬Ø§Ø­", "info");
  }

  function deleteSelectedBlock(blockId) {
    if (blockId && blockId.startsWith("custom_field_")) {
      deleteCustomField(blockId);
      return;
    }
    const b = BLOCKS_REGISTRY.find(x => x.id === blockId);
    if (!b || b.mandatory) {
      toast("Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø­Ø°Ù Ø§Ù„Ø¹Ù†Ø§ØµØ± Ø§Ù„Ø£Ø³Ø§Ø³ÙŠØ© Ø§Ù„Ù…Ù„Ø²Ù…Ø© Ù‚Ø§Ù†ÙˆÙ†ÙŠØ§Ù‹", "warning");
      return;
    }
    if (confirm(`Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù ${b.name} Ù…Ù† ØªØµÙ…ÙŠÙ… Ø§Ù„ÙØ§ØªÙˆØ±Ø©ØŸ`)) {
      if (b.configKey) {
        if (b.configKey.includes(".")) {
          const parts = b.configKey.split(".");
          if (!config[parts[0]]) config[parts[0]] = {};
          config[parts[0]][parts[1]] = false;
        } else {
          config[b.configKey] = false;
        }
      }
      pushHistoryState(`Ø­Ø°Ù: ${b.name}`);
      renderDocumentPages();
      renderLayersList();
      deselectCurrentBlock();
      toast(`ØªÙ… Ø­Ø°Ù ${b.name} Ù…Ù† Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø¨Ù†Ø¬Ø§Ø­`, "success");
    }
  }

  function toggleBlockVisibility(blockId) {
    if (blockId && blockId.startsWith("custom_field_")) {
      const cf = (config.customFields || []).find(f => f.id === blockId);
      if (cf) {
        cf.visible = (cf.visible === false);
        pushHistoryState(`ØªØ¨Ø¯ÙŠÙ„ Ø±Ø¤ÙŠØ© Ø§Ù„Ø­Ù‚Ù„: ${cf.label}`);
        renderDocumentPages();
        renderLayersList();
        if (selectedBlock === blockId && activeSidebarTab === "props") renderPropertiesPanel(blockId);
      }
      return;
    }
    const b = BLOCKS_REGISTRY.find(x => x.id === blockId);
    if (!b || !b.configKey) return;
    let current;
    if (b.configKey.includes(".")) {
      const parts = b.configKey.split(".");
      current = config[parts[0]]?.[parts[1]] !== false;
      if (!config[parts[0]]) config[parts[0]] = {};
      config[parts[0]][parts[1]] = !current;
    } else {
      current = config[b.configKey] !== false;
      config[b.configKey] = !current;
    }
    pushHistoryState(`ØªØ¨Ø¯ÙŠÙ„ Ø±Ø¤ÙŠØ© ${b.name}`);
    renderDocumentPages();
    renderLayersList();
    if (selectedBlock === blockId && activeSidebarTab === "props") {
      renderPropertiesPanel(blockId);
    }
  }

  function onLayerItemClicked(blockId) {
    const el = containerEl.querySelector(`[data-block-id="${blockId}"]`);
    selectBlock(blockId, el);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // ==========================================
  // Modals & Advanced Dialogs
  // ==========================================
  function openInsertFieldModal() {
    let modal = document.getElementById("editorInsertFieldModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "editorInsertFieldModal";
      modal.className = "modal-backdrop hidden";
      modal.style.zIndex = "99999";
      document.body.appendChild(modal);
    }

    const fieldCards = DYNAMIC_FIELDS.map(f => `
      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;" onclick="InvoiceVisualEditor.insertDynamicField('${f.token}', '${escapeHtml(f.label)}')">
        <div>
          <strong style="font-size:12px; color:#1e293b;">${escapeHtml(f.label)}</strong>
          <div style="font-size:10.5px; font-family:'Almarai'; color:#2563eb;">${escapeHtml(f.token)}</div>
        </div>
        <span class="badge" style="background:#e0e7ff; color:#3730a3; font-size:10px;">Ù†Ù…ÙˆØ°Ø¬: ${escapeHtml(f.sample)}</span>
      </div>
    `).join("");

    modal.innerHTML = `
      <div class="modal" style="max-width:520px; font-family:inherit;">
        <div class="modal-header">
          <div class="modal-title">âž• Ø¥Ø¯Ø±Ø§Ø¬ Ø­Ù‚Ù„ Ø¯ÙŠÙ†Ø§Ù…ÙŠÙƒÙŠ Ù…Ù† Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙØ§ØªÙˆØ±Ø©</div>
          <button class="modal-close" onclick="document.getElementById('editorInsertFieldModal').classList.add('hidden')">Ã—</button>
        </div>
        <div class="modal-body" style="padding:16px;">
          <p style="font-size:12px; color:#64748b; margin-bottom:12px;">Ø§Ø®ØªØ± Ø§Ù„Ø­Ù‚Ù„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ Ø¥Ø¯Ø±Ø§Ø¬Ù‡ ÙÙŠ ØªØ±ÙˆÙŠØ³Ø© Ø£Ùˆ Ù…Ø­ØªÙˆÙ‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ù…Ø¨Ø§Ø´Ø±Ø©:</p>
          <div style="display:grid; grid-template-columns:1fr; gap:6px; max-height:360px; overflow-y:auto;">
            ${fieldCards}
          </div>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  function insertDynamicField(token, label) {
    document.getElementById("editorInsertFieldModal")?.classList.add("hidden");
    if (!config.customFields) config.customFields = [];
    
    const fieldDef = DYNAMIC_FIELDS.find(f => f.token === token) || { label, token, sample: label };
    const fieldId = "custom_field_" + Date.now();
    const newField = {
      id: fieldId,
      token: token,
      label: label,
      sample: fieldDef.sample || label,
      visible: true,
      createdAt: new Date().toISOString()
    };
    
    config.customFields.push(newField);
    pushHistoryState(`Ø¥Ø¯Ø±Ø§Ø¬ Ø­Ù‚Ù„: ${label}`);
    
    renderDocumentPages();
    renderLayersList();
    selectBlock(fieldId);
    switchSidebarTab("props");
    openPropertiesForBlock(fieldId);
    
    toast(`ØªÙ… Ø¥Ø¯Ø±Ø§Ø¬ Ø§Ù„Ø­Ù‚Ù„ Ø¨Ù†Ø¬Ø§Ø­: ${label}`, "success");
  }

  function openCustomTextModal() {
    const label = prompt("Ø£Ø¯Ø®Ù„ ØªØ³Ù…ÙŠØ© Ø§Ù„Ø­Ù‚Ù„ / Ø§Ù„Ù…Ù„Ø§Ø­Ø¸Ø© (Ù…Ø«Ø§Ù„: ØªÙ†Ø¨ÙŠÙ‡ØŒ Ø´Ø±Ø·ØŒ Ù…Ø¯Ø© Ø§Ù„Ø¶Ù…Ø§Ù†):", "Ù…Ù„Ø§Ø­Ø¸Ø© Ø®Ø§ØµØ©");
    if (!label || !label.trim()) return;
    const value = prompt("Ø£Ø¯Ø®Ù„ Ù†Øµ Ø§Ù„Ø­Ù‚Ù„ Ø£Ùˆ Ø§Ù„Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©:", "Ø§Ù„Ø¨Ø¶Ø§Ø¹Ø© Ø§Ù„Ù…Ø¨Ø§Ø¹Ø© Ø®Ø§Ø¶Ø¹Ø© Ù„Ø´Ø±ÙˆØ· Ø§Ù„Ø¶Ù…Ø§Ù† Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©");
    if (!value || !value.trim()) return;
    
    if (!config.customFields) config.customFields = [];
    const fieldId = "custom_field_" + Date.now();
    config.customFields.push({
      id: fieldId,
      token: "custom_text",
      label: label.trim(),
      sample: value.trim(),
      visible: true,
      createdAt: new Date().toISOString()
    });
    
    pushHistoryState(`Ø¥Ø¶Ø§ÙØ© Ù†Øµ Ù…Ø®ØµØµ: ${label}`);
    renderDocumentPages();
    renderLayersList();
    selectBlock(fieldId);
    switchSidebarTab("props");
    openPropertiesForBlock(fieldId);
    toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù†Øµ Ø§Ù„Ù…Ø®ØµØµ Ø¨Ù†Ø¬Ø§Ø­", "success");
  }

  function openTableColumnsModal() {
    let modal = document.getElementById("editorTableColumnsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "editorTableColumnsModal";
      modal.className = "modal-backdrop hidden";
      modal.style.zIndex = "99999";
      document.body.appendChild(modal);
    }

    const colKeys = ["sku", "name", "unit", "qty", "unitPrice", "discount", "tax", "total"];
    const colLabels = {
      sku: "Ø§Ù„Ø±Ù…Ø² / Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ (SKU)",
      name: "Ø§Ø³Ù… Ø§Ù„ØµÙ†Ù ÙˆØ§Ù„Ø®Ø¯Ù…Ø©",
      unit: "ÙˆØ­Ø¯Ø© Ø§Ù„Ù‚ÙŠØ§Ø³ (Unit)",
      qty: "Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ù…Ø¨Ø§Ø¹Ø©",
      unitPrice: "Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø© Ø§Ù„ØµØ§ÙÙŠ",
      discount: "Ù‚ÙŠÙ…Ø© Ø§Ù„ØªØ®ÙÙŠØ¶ / Ø§Ù„Ø®ØµÙ…",
      tax: "Ù†Ø³Ø¨Ø© Ø§Ù„Ø±Ø³Ù… ÙˆØ§Ù„Ø¶Ø±ÙŠØ¨Ø© (TVA)",
      total: "Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„ÙƒÙ„ÙŠ Ù„Ù„Ø¨Ù†Ø¯"
    };

    const rows = colKeys.map(k => {
      const isChecked = config.columns[k] !== false;
      const isMandatory = (k === "name" || k === "qty" || k === "total");
      const title = config.columnTitles[k] || colLabels[k];

      return `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px; border-bottom:1px solid #e2e8f0;">
          <label style="display:flex; align-items:center; gap:8px; font-size:12px; cursor:pointer;">
            <input type="checkbox" id="colCheck_${k}" ${isChecked ? 'checked' : ''} ${isMandatory ? 'disabled' : ''}>
            <span style="font-weight:${isMandatory ? '800' : '600'};">${escapeHtml(colLabels[k])}</span>
            ${isMandatory ? '<span class="mandatory-tag" style="font-size:9px;">Ø¥Ù„Ø²Ø§Ù…ÙŠ</span>' : ''}
          </label>
          <input type="text" id="colTitle_${k}" value="${escapeHtml(title)}" class="form-control" style="width:140px; font-size:11px; padding:3px 6px;">
        </div>
      `;
    }).join("");

    modal.innerHTML = `
      <div class="modal" style="max-width:540px; font-family:inherit;">
        <div class="modal-header">
          <div class="modal-title">ðŸ“‹ ØªØ®ØµÙŠØµ Ø£Ø¹Ù…Ø¯Ø© Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª</div>
          <button class="modal-close" onclick="document.getElementById('editorTableColumnsModal').classList.add('hidden')">Ã—</button>
        </div>
        <div class="modal-body" style="padding:16px;">
          <div style="font-size:11.5px; color:#64748b; margin-bottom:10px;">
            Ø­Ø¯Ø¯ Ø§Ù„Ø£Ø¹Ù…Ø¯Ø© Ø§Ù„Ø¸Ø§Ù‡Ø±Ø© ÙÙŠ Ø§Ù„ÙØ§ØªÙˆØ±Ø© ÙˆØ¹Ø¯Ù‘Ù„ Ø§Ù„ØªØ³Ù…ÙŠØ§Øª Ø§Ù„ØªÙŠ ØªØ¸Ù‡Ø± ÙÙŠ Ø±Ø£Ø³ Ø§Ù„Ø¬Ø¯ÙˆÙ„ Ø¨Ø­Ø±ÙŠØ© ØªØ§Ù…Ø©:
          </div>
          <div>${rows}</div>
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between;">
          <button type="button" class="btn btn-outline" onclick="document.getElementById('editorTableColumnsModal').classList.add('hidden')">Ø¥Ù„ØºØ§Ø¡</button>
          <button type="button" class="btn btn-primary" onclick="InvoiceVisualEditor.saveTableColumnsFromModal()">âœ“ ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª</button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  function saveTableColumnsFromModal() {
    const colKeys = ["sku", "name", "unit", "qty", "unitPrice", "discount", "tax", "total"];
    colKeys.forEach(k => {
      const cb = document.getElementById("colCheck_" + k);
      if (cb) config.columns[k] = cb.checked;
      const tit = document.getElementById("colTitle_" + k);
      if (tit) config.columnTitles[k] = tit.value.trim() || k;
    });

    document.getElementById("editorTableColumnsModal")?.classList.add("hidden");
    pushHistoryState("ØªØ®ØµÙŠØµ Ø£Ø¹Ù…Ø¯Ø© Ø¬Ø¯ÙˆÙ„ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª");
    renderDocumentPages();
    toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø£Ø¹Ù…Ø¯Ø© ÙˆØªØ³Ù…ÙŠØ§Øª Ø§Ù„Ø¬Ø¯ÙˆÙ„ Ø¨Ù†Ø¬Ø§Ø­", "success");
  }

  // ==========================================
  // Save, Print & Export Persistence
  // ==========================================
  async function saveTemplate() {
    if (!currentTemplate || !currentTemplate.id) {
      toast("Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…Ø¹Ø±Ù ØµØ§Ù„Ø­ Ù„Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø­Ø§Ù„ÙŠ", "error");
      return;
    }

    isSaving = true;
    updateStatusBar();

    const payload = {
      code: currentTemplate.code,
      name: currentTemplate.name,
      paperSize: config.paperSize || currentTemplate.paperSize,
      commercialRegisterId: currentTemplate.commercialRegisterId,
      docType: currentTemplate.docType || "SALE",
      active: currentTemplate.active !== false,
      defaultTemplate: Boolean(currentTemplate.defaultTemplate || currentTemplate.isDefault),
      configJson: JSON.stringify(config)
    };

    try {
      const updated = await Api.put("/api/invoice-templates/" + currentTemplate.id, payload);
      currentTemplate = JSON.parse(JSON.stringify(updated));
      isDirty = false;
      isSaving = false;
      updateStatusBar();
      toast("âœ“ ØªÙ… Ø­ÙØ¸ ØªØµÙ…ÙŠÙ… Ø§Ù„Ù‚Ø§Ù„Ø¨ ÙˆØªØ·Ø¨ÙŠÙ‚Ù‡ ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­!", "success");

      if (typeof loadInvoiceTemplatesList === "function") {
        await loadInvoiceTemplatesList();
      }
    } catch (err) {
      isSaving = false;
      updateStatusBar();
      toast("Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø­ÙØ¸ Ø§Ù„Ù‚Ø§Ù„Ø¨: " + err.message, "error");
    }
  }

  function testPrint() {
    const sheet = document.getElementById("paperPage_1");
    if (!sheet) {
      toast("Ù„Ø§ ØªÙˆØ¬Ø¯ ØµÙØ­Ø© Ù…Ø¹Ø±ÙˆØ¶Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©", "warning");
      return;
    }

    // Strip editing badges before sending to print window
    const clone = sheet.cloneNode(true);
    clone.querySelectorAll(".preview-block-action-badge, .canvas-floating-toolbar, .canvas-drag-coords-tooltip").forEach(el => el.remove());

    if (typeof openPrintWindow === "function") {
      openPrintWindow(clone.innerHTML, { title: `Ù…Ø¹Ø§ÙŠÙ†Ø© Ø·Ø¨Ø§Ø¹Ø©: ${currentTemplate.name}` });
    } else {
      window.print();
    }
  }

  function updateStatusBar() {
    const dot = document.getElementById("editorStatusDot");
    const txt = document.getElementById("editorStatusText");
    const undoBtn = document.getElementById("editorUndoBtn");
    const redoBtn = document.getElementById("editorRedoBtn");

    if (undoBtn) undoBtn.disabled = (historyIndex <= 0);
    if (redoBtn) redoBtn.disabled = (historyIndex >= historyStack.length - 1);

    if (dot && txt) {
      if (isSaving) {
        dot.className = "status-dot saving";
        txt.textContent = "Ø¬Ø§Ø±Ù Ø­ÙØ¸ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ù‚Ø§Ù„Ø¨...";
      } else if (isDirty) {
        dot.className = "status-dot dirty";
        txt.textContent = "ØªÙˆØ¬Ø¯ ØªØ¹Ø¯ÙŠÙ„Ø§Øª ØºÙŠØ± Ù…Ø­ÙÙˆØ¸Ø© (Ø§Ø¶ØºØ· Ø­ÙØ¸ Ù„Ù„Ø§Ø¹ØªÙ…Ø§Ø¯)";
      } else {
        dot.className = "status-dot";
        txt.textContent = "Ø¬Ù…ÙŠØ¹ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª Ù…Ø­ÙÙˆØ¸Ø© ÙÙŠ Ø§Ù„Ø®Ø§Ø¯Ù…";
      }
    }
  }

  return {
    init,
    undo,
    redo,
    setPaperSize,
    setSampleMode,
    setFontFamily,
    setFontSize,
    setAccentColor,
    setZoom,
    toggleMargins,
    updateLogoWidth,
    updateManagerSigTitle,
    updateManagerSigUrl,
    updateWatermarkOpacity,
    toggleConfigKey,
    hideSelectedBlock,
    deleteSelectedBlock,
    toggleBlockVisibility,
    setBlockOffset,
    nudgeBlock,
    resetBlockPosition,
    bringToFront,
    sendToBack,
    onLayerItemClicked,
    openPropertiesForBlock,
    switchSidebarTab,
    resetAllOffsets,
    updateFooterMessage,
    openInsertFieldModal,
    insertDynamicField,
    deleteCustomField,
    openCustomTextModal,
    openTableColumnsModal,
    saveTableColumnsFromModal,
    saveTemplate,
    testPrint
  };
})();


