/* Settings page: general + receipt + services (photocopy/printing/research) + licenses + backups */

if (typeof window.parseJsonSafe === "undefined") {
  window.parseJsonSafe = function(val, fallback = null) {
    if (val === null || val === undefined) return fallback;
    if (typeof val === "object") return val;
    try { return JSON.parse(val); } catch (e) { return fallback; }
  };
}

let SETTINGS = {};
let LICENSES = [];
let POS_SERVICES = [];

function switchTab(tab) {
  const isAdmin = Auth.hasRole("ROLE_ADMIN");
  const canManage = isAdmin || Auth.hasPermission("MANAGE_SETTINGS") || Auth.hasPermission("SETTINGS_MANAGE");
  const canDevices = isAdmin || Auth.hasPermission("DEVICE_VIEW");

  if (!tab || tab === "licenses") {
    tab = canManage ? "general" : (canDevices ? "devices" : "general");
  }
  if (!canManage && tab !== "devices") {
    if (canDevices) tab = "devices";
    else return;
  }
  try { window.location.hash = tab; } catch (e) {}
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.dataset.panel === tab));
  if (tab === "commercial-docs") initCommercialDocsTab();
  if (tab === "services") loadPosServices();
  if (tab === "barcode") initBarcodeTab();
  if (tab === "categories") loadCategories();
  if (tab === "units") loadUnits();
  if (tab === "brands") loadBrands();
  if (tab === "users" && isAdmin) { loadUserRoles(); loadUsers(); }
  if (tab === "status") loadStatus();
  if (tab === "devices" && canDevices) loadDeviceInfo();
  if (tab === "licenses") { loadLicenseStatus(); loadLicenses(); }
  if (tab === "menu") loadMenu();
  if (tab === "backups" && isAdmin) {
    loadBackups();
    toggleGDriveFields();
  }
}

async function loadSettings() {
  try {
    SETTINGS = await Api.get("/api/settings") || {};
    // Fill fields
    document.querySelectorAll("[data-setting]").forEach(el => {
      const key = el.dataset.setting;
      const value = SETTINGS[key];
      if (value === undefined || value === null) return;
      if (el.type === "checkbox") el.checked = (value === "true");
      else el.value = value;
    });
    toggleGDriveFields();
  } catch (err) {
    console.error("Failed to load settings:", err);
    if (typeof toast === "function") {
      toast("ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ Ø¨Ø¹Ø¶ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ù…Ù† Ø§Ù„Ø®Ø§Ø¯Ù…: " + (err.message || err), "error");
    }
  }
}

async function saveSettings() {
  const payload = {};
  document.querySelectorAll("[data-setting]").forEach(el => {
    const key = el.dataset.setting;
    if (el.type === "checkbox") payload[key] = el.checked ? "true" : "false";
    else payload[key] = el.value;
  });

  try {
    await Api.put("/api/settings", payload);
    toast("ØªÙ… Ø­ÙØ¸ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª", "success");
    SETTINGS = await Api.get("/api/settings");
    toggleGDriveFields();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// ===== POS Multiservices (Photocopy, Printing, Research) =====

const SERVICE_CATEGORY_NAMES = {
  PHOTOCOPY: "ðŸ“„ ÙÙˆØªÙˆÙƒÙˆØ¨ÙŠ",
  PRINTING: "ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯Ø§Øª ÙˆØµÙˆØ±",
  RESEARCH: "ðŸ”¬ Ø¨Ø­ÙˆØ« ÙˆÙ…Ø°ÙƒØ±Ø§Øª",
  SCAN: "ðŸ“· Ø³ÙƒØ§Ù† ÙˆØªØµÙˆÙŠØ±",
  FINISHING: "ðŸ“š ØªØ¬Ù„ÙŠØ¯ ÙˆØªØºÙ„ÙŠÙ",
  OTHER: "ðŸŒ Ø®Ø¯Ù…Ø§Øª Ø£Ø®Ø±Ù‰"
};

async function loadPosServices() {
  const area = document.getElementById("posServicesArea");
  if (!area) return;
  try {
    POS_SERVICES = await Api.get("/api/pos-services?onlyActive=false") || [];
    if (!POS_SERVICES.length) {
      area.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø®Ø¯Ù…Ø§Øª Ù…Ø¶Ø§ÙØ© Ø­ØªÙ‰ Ø§Ù„Ø¢Ù†</div>';
      return;
    }

    area.innerHTML = `
      <div style="overflow-x: auto;">
        <table class="table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 2px solid var(--border);">
              <th style="width:40px;">Ø§Ù„Ø£ÙŠÙ‚ÙˆÙ†Ø©</th>
              <th>Ø§Ø³Ù… Ø§Ù„Ø®Ø¯Ù…Ø©</th>
              <th>Ø§Ù„ÙØ¦Ø©</th>
              <th style="width:130px;">Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹ (DA)</th>
              <th style="width:120px;">Ø§Ù„ØªÙƒÙ„ÙØ© (DA)</th>
              <th style="width:90px;">Ø§Ù„ÙˆØ­Ø¯Ø©</th>
              <th style="width:70px; text-align:center;">Ù†Ø´Ø· ÙÙŠ POS</th>
              <th style="width:110px; text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
            </tr>
          </thead>
          <tbody>
            ${POS_SERVICES.map(s => `
              <tr data-service-row="${s.id}" style="border-bottom: 1px solid var(--border);">
                <td style="text-align:center;">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:8px; background:${s.color || '#2563eb'}18; font-size:18px;">
                    ${s.icon || 'ðŸ“„'}
                  </span>
                </td>
                <td>
                  <strong>${escapeHtml(s.name)}</strong>
                  ${s.nameFr ? `<br><small class="text-muted">${escapeHtml(s.nameFr)}</small>` : ''}
                </td>
                <td>
                  <span class="badge badge-muted" style="font-size:11px;">
                    ${SERVICE_CATEGORY_NAMES[s.category] || s.category}
                  </span>
                </td>
                <td>
                  <input type="number" step="0.5" min="0" class="form-control srv-price-input"
                    data-id="${s.id}" data-field="price" value="${s.price}"
                    style="font-weight:700; color:var(--primary); text-align:left;">
                </td>
                <td>
                  <input type="number" step="0.5" min="0" class="form-control srv-cost-input"
                    data-id="${s.id}" data-field="costPrice" value="${s.costPrice || 0}"
                    style="text-align:left;">
                </td>
                <td>
                  <span style="font-size:13px; font-weight:600; color:#475569;">${escapeHtml(s.unitName || 'ØµÙØ­Ø©')}</span>
                </td>
                <td style="text-align:center;">
                  <input type="checkbox" class="srv-active-input" data-id="${s.id}" data-field="active" ${s.active ? 'checked' : ''} style="width:18px; height:18px; cursor:pointer;">
                </td>
                <td style="text-align:center;">
                  <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="openServiceModal(${s.id})">ØªØ¹Ø¯ÙŠÙ„</button>
                  <button class="btn btn-danger" style="padding:4px 8px; font-size:12px;" onclick="deleteService(${s.id})">Ø­Ø°Ù</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    area.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£: ${escapeHtml(err.message)}</div>`;
  }
}

async function saveQuickPrices() {
  const rows = document.querySelectorAll("[data-service-row]");
  if (!rows.length) return;

  const items = [];
  rows.forEach(r => {
    const id = Number(r.dataset.serviceRow);
    const priceInput = r.querySelector('.srv-price-input');
    const costInput = r.querySelector('.srv-cost-input');
    const activeInput = r.querySelector('.srv-active-input');

    if (id && priceInput) {
      items.push({
        id: id,
        price: Number(priceInput.value) || 0,
        costPrice: costInput ? (Number(costInput.value) || 0) : 0,
        active: activeInput ? activeInput.checked : true
      });
    }
  });

  try {
    await Api.put("/api/pos-services/quick-prices", { items });
    toast("ØªÙ… Ø­ÙØ¸ Ø£Ø³Ø¹Ø§Ø± Ø®Ø¯Ù…Ø§Øª Ø§Ù„Ù…ÙƒØªØ¨Ø© Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadPosServices();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ø£Ø³Ø¹Ø§Ø±: " + err.message, "error");
  }
}

function openServiceModal(id = null) {
  const form = document.getElementById("serviceForm");
  form.reset();
  document.getElementById("formServiceId").value = id || "";

  if (id) {
    const s = POS_SERVICES.find(x => x.id === id);
    if (!s) return;
    document.getElementById("serviceModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø®Ø¯Ù…Ø©: " + s.name;
    document.getElementById("formServiceCode").value = s.code || "";
    document.getElementById("formServiceName").value = s.name || "";
    document.getElementById("formServiceNameFr").value = s.nameFr || "";
    document.getElementById("formServiceCategory").value = s.category || "PHOTOCOPY";
    document.getElementById("formServicePrice").value = s.price || 0;
    document.getElementById("formServiceCostPrice").value = s.costPrice || 0;
    document.getElementById("formServiceUnitName").value = s.unitName || "ØµÙØ­Ø©";
    document.getElementById("formServiceIcon").value = s.icon || "ðŸ“„";
    document.getElementById("formServiceColor").value = s.color || "#2563eb";
    document.getElementById("formServiceSortOrder").value = s.sortOrder || 0;
    document.getElementById("formServiceActive").checked = (s.active !== false);
  } else {
    document.getElementById("serviceModalTitle").textContent = "Ø¥Ø¶Ø§ÙØ© Ø®Ø¯Ù…Ø© Ø¬Ø¯ÙŠØ¯Ø©";
    document.getElementById("formServiceCode").value = "";
    document.getElementById("formServiceCategory").value = "PHOTOCOPY";
    document.getElementById("formServicePrice").value = "10.00";
    document.getElementById("formServiceCostPrice").value = "2.00";
    document.getElementById("formServiceUnitName").value = "ØµÙØ­Ø©";
    document.getElementById("formServiceIcon").value = "ðŸ“„";
    document.getElementById("formServiceColor").value = "#2563eb";
    document.getElementById("formServiceSortOrder").value = (POS_SERVICES.length + 1);
    document.getElementById("formServiceActive").checked = true;
  }

  document.getElementById("serviceModal").classList.remove("hidden");
}

function closeServiceModal() {
  document.getElementById("serviceModal").classList.add("hidden");
}

async function submitService(e) {
  e.preventDefault();
  const id = document.getElementById("formServiceId").value;
  const payload = {
    code: document.getElementById("formServiceCode").value.trim() || null,
    name: document.getElementById("formServiceName").value.trim(),
    nameFr: document.getElementById("formServiceNameFr").value.trim() || null,
    category: document.getElementById("formServiceCategory").value,
    price: Number(document.getElementById("formServicePrice").value) || 0,
    costPrice: Number(document.getElementById("formServiceCostPrice").value) || 0,
    unitName: document.getElementById("formServiceUnitName").value.trim() || "ØµÙØ­Ø©",
    icon: document.getElementById("formServiceIcon").value.trim() || "ðŸ“„",
    color: document.getElementById("formServiceColor").value.trim() || "#2563eb",
    sortOrder: Number(document.getElementById("formServiceSortOrder").value) || 0,
    active: document.getElementById("formServiceActive").checked
  };

  try {
    if (id) {
      await Api.put("/api/pos-services/" + id, payload);
      toast("ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø®Ø¯Ù…Ø© Ø¨Ù†Ø¬Ø§Ø­", "success");
    } else {
      await Api.post("/api/pos-services", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø®Ø¯Ù…Ø© Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    closeServiceModal();
    await loadPosServices();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteService(id) {
  if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ù‡ Ø§Ù„Ø®Ø¯Ù…Ø©ØŸ Ù„Ù† ØªØ¸Ù‡Ø± Ù…Ø¬Ø¯Ø¯Ø§Ù‹ ÙÙŠ Ù„ÙˆØ­Ø© Ø§Ù„Ø¨ÙŠØ¹.")) return;
  try {
    await Api.del("/api/pos-services/" + id);
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ø®Ø¯Ù…Ø©", "success");
    await loadPosServices();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

// ===== Licenses =====

async function loadLicenses() {
  try {
    const r = await Api.get("/api/licenses?size=100");
    LICENSES = r.content || [];
    const area = document.getElementById("licensesArea");
    if (!LICENSES.length) {
      area.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ ØªØ±Ø§Ø®ÙŠØµ</div>';
      return;
    }
    area.innerHTML = `<table>
      <thead><tr><th>Ø§Ù„Ù…ÙØªØ§Ø­</th><th>Ø§Ù„Ø¹Ù…ÙŠÙ„</th><th>Ø§Ù„Ø¨Ø§Ù‚Ø©</th><th>Ø§Ù„Ø£Ø¬Ù‡Ø²Ø©</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th></tr></thead>
      <tbody>${LICENSES.map(l => `
        <tr>
          <td style="font-family: 'Almarai'; font-size: 12px;">${escapeHtml(l.licenseKey.substring(0, 12))}...</td>
          <td>${escapeHtml(l.customerName || l.companyName || "â€”")}</td>
          <td><span class="badge badge-muted">${l.plan}</span></td>
          <td>${l.deviceCount} / ${l.maxDevices}</td>
          <td>${statusBadge(l.status)}</td>
          <td>
            <button class="btn btn-outline" onclick="showKey('${escapeHtml(l.licenseKey)}')">Ø¹Ø±Ø¶</button>
            <button class="btn btn-danger" onclick="revokeLicense(${l.id})">Ø¥Ù„ØºØ§Ø¡</button>
          </td>
        </tr>`).join("")}
      </tbody></table>`;
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

function statusBadge(s) {
  const map = { ISSUED: "badge-muted", ACTIVE: "badge-success", REVOKED: "badge-danger", EXPIRED: "badge-danger" };
  return `<span class="badge ${map[s] || "badge-muted"}">${s}</span>`;
}

function showKey(k) {
  document.getElementById("keyValue").textContent = k;
  document.getElementById("keyModal").classList.remove("hidden");
}

function closeKeyModal() { document.getElementById("keyModal").classList.add("hidden"); }

function closeLicenseModal() { document.getElementById("licenseModal").classList.add("hidden"); }

function openLicenseModal() {
  document.getElementById("licenseForm").reset();
  document.getElementById("formMaxDevices").value = "1";
  document.getElementById("licenseModal").classList.remove("hidden");
}

async function submitLicense(e) {
  e.preventDefault();
  const payload = {
    customerName:  document.getElementById("formCustomerName").value.trim() || null,
    companyName:   document.getElementById("formCompanyName").value.trim() || null,
    customerPhone: document.getElementById("formCustomerPhone").value.trim() || null,
    customerEmail: document.getElementById("formCustomerEmail").value.trim() || null,
    plan:          document.getElementById("formPlan").value,
    maxDevices:    Number(document.getElementById("formMaxDevices").value) || 1,
    notes:         document.getElementById("formNotes").value.trim() || null
  };
  try {
    const created = await Api.post("/api/licenses", payload);
    closeLicenseModal();
    showKey(created.licenseKey);
    await loadLicenses();
    toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„ØªØ±Ø®ÙŠØµ", "success");
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

async function revokeLicense(id) {
  if (!confirm("Ù‡Ù„ ØªØ±ÙŠØ¯ Ø¥Ù„ØºØ§Ø¡ Ù‡Ø°Ø§ Ø§Ù„ØªØ±Ø®ÙŠØµØŸ")) return;
  try {
    await Api.post("/api/licenses/" + id + "/revoke", {});
    toast("ØªÙ… Ø§Ù„Ø¥Ù„ØºØ§Ø¡", "success");
    await loadLicenses();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

// ===== Backups & Google Drive Cloud Sync =====

async function loadBackups() {
  try {
    const r = await Api.get("/api/backups?size=100");
    const items = r.content || [];
    const area = document.getElementById("backupsArea");
    if (!area) return;
    if (!items.length) {
      area.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù†Ø³Ø® Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ù…Ø³Ø¬Ù„Ø© Ø¨Ø¹Ø¯</div>';
      return;
    }
    area.innerHTML = `
      <div style="overflow-x: auto;">
        <table class="table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 2px solid var(--border);">
              <th>Ø§Ù„ØªØ§Ø±ÙŠØ® ÙˆØ§Ù„ÙˆÙ‚Øª</th>
              <th>Ø§Ø³Ù… Ø§Ù„Ù…Ù„Ù</th>
              <th>Ø§Ù„Ø­Ø¬Ù…</th>
              <th>Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ù…Ø­Ù„ÙŠØ©</th>
              <th>Google Drive â˜ï¸</th>
              <th style="text-align: center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
            </tr>
          </thead>
          <tbody>${items.map(b => {
            let gdriveBadge = '<span class="badge badge-muted" title="Ù„Ù… ÙŠØªÙ… Ø±ÙØ¹Ù‡ Ø¥Ù„Ù‰ Ø§Ù„Ø³Ø­Ø§Ø¨Ø©">ðŸ“ Ù…Ø­Ù„ÙŠ ÙÙ‚Ø·</span>';
            if (b.gdriveStatus === "SYNCED" || b.gdriveStatus === "UPLOADED") {
              const uploadDate = b.gdriveUploadedAt ? formatDate(b.gdriveUploadedAt) : "";
              gdriveBadge = `<span class="badge badge-success" title="ØªÙ… Ø§Ù„Ø±ÙØ¹: ${uploadDate}">â˜ï¸ Ù…ØªØ²Ø§Ù…Ù† Ø¨Ø§Ù„Ø³Ø­Ø§Ø¨Ø©</span>`;
            } else if (b.gdriveStatus === "FAILED") {
              gdriveBadge = '<span class="badge badge-danger" title="ØªØ¹Ø°Ø± Ø§Ù„Ø±ÙØ¹ Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ">âš ï¸ ÙØ´Ù„ Ø§Ù„Ø±ÙØ¹</span>';
            } else if (b.gdriveStatus === "SYNCING") {
              gdriveBadge = '<span class="badge badge-info">ðŸ”„ Ø¬Ø§Ø±Ù Ø§Ù„Ø±ÙØ¹...</span>';
            }

            return `
            <tr style="border-bottom: 1px solid var(--border);">
              <td>${formatDate(b.createdAt)}</td>
              <td style="font-family: 'Almarai'; font-size: 12px; font-weight: 600;">${escapeHtml(b.fileName)}</td>
              <td>${(b.fileSize / 1024 / 1024).toFixed(2)} MB</td>
              <td>${b.status === "SUCCESS" ? '<span class="badge badge-success">Ù†Ø§Ø¬Ø­</span>' : '<span class="badge badge-danger">ÙØ´Ù„</span>'}</td>
              <td>${gdriveBadge}</td>
              <td style="text-align: center; white-space: nowrap;">
                ${b.status === "SUCCESS" ? `
                  <a class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" href="#" onclick="downloadBackup(event, '${escapeHtml(b.fileName)}')">ðŸ“¥ ØªÙ†Ø²ÙŠÙ„</a>
                  <button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px; margin: 0 4px;" onclick="uploadBackupToGDrive(${b.id})" title="Ø±ÙØ¹ ÙŠØ¯ÙˆÙŠ Ù…Ø¨Ø§Ø´Ø± Ø¥Ù„Ù‰ Google Drive">â˜ï¸ Ø±ÙØ¹ Ù„Ø¯Ø±Ø§ÙŠÙ</button>
                ` : ""}
                <button class="btn btn-danger" style="padding: 4px 8px; font-size: 12px;" onclick="deleteBackup(${b.id})">ðŸ—‘ï¸ Ø­Ø°Ù</button>
              </td>
            </tr>`;
          }).join("")}
          </tbody>
        </table>
      </div>`;
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

async function createBackup() {
  const btn = document.getElementById("createBackupBtn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Ø¬Ø§Ø±Ù Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù†Ø³Ø®Ø© ÙˆØ§Ù„Ø±ÙØ¹...";
  }
  try {
    const res = await Api.post("/api/backups", {});
    if (res && res.gdriveStatus === "SYNCED") {
      toast("âœ… ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© ÙˆØ±ÙØ¹Ù‡Ø§ Ø¥Ù„Ù‰ Google Drive Ø¨Ù†Ø¬Ø§Ø­!", "success");
    } else {
      toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    await loadBackups();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "+ Ø¥Ù†Ø´Ø§Ø¡ Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„Ø¢Ù†";
    }
  }
}

async function uploadBackupToGDrive(id) {
  try {
    toast("Ø¬Ø§Ø±Ù Ø±ÙØ¹ Ø§Ù„Ù†Ø³Ø®Ø© Ø¥Ù„Ù‰ Google Drive...", "info");
    await Api.post("/api/backups/" + id + "/upload-gdrive", {});
    toast("âœ… ØªÙ… Ø±ÙØ¹ Ø§Ù„Ù†Ø³Ø®Ø© Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰ Google Drive!", "success");
    await loadBackups();
  } catch (err) {
    toast("âŒ ÙØ´Ù„ Ø§Ù„Ø±ÙØ¹ Ø¥Ù„Ù‰ Google Drive: " + err.message, "error");
    await loadBackups();
  }
}

async function testGDrive() {
  const btn = document.getElementById("testGDriveBtn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Ø¬Ø§Ø±Ù ÙØ­Øµ Ø§Ù„Ø§ØªØµØ§Ù„...";
  }
  try {
    await saveSettingsSilent();
    const res = await Api.post("/api/backups/test-gdrive", {});
    if (res && res.success) {
      toast("âœ… " + (res.message || "ØªÙ… Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ù†Ø¬Ø§Ø­ Ø¨Ù€ Google Drive!"), "success");
    } else {
      toast("âŒ " + ((res && res.message) || "ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ù€ Google Drive"), "error");
    }
  } catch (err) {
    toast("âŒ Ø®Ø·Ø£: " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "ðŸ§ª ÙØ­Øµ Ø§ØªØµØ§Ù„ Google Drive";
    }
  }
}

async function saveSettingsSilent() {
  const payload = {};
  document.querySelectorAll("[data-setting]").forEach(el => {
    const key = el.dataset.setting;
    if (el.type === "checkbox") payload[key] = el.checked ? "true" : "false";
    else payload[key] = el.value;
  });
  try {
    await Api.put("/api/settings", payload);
    SETTINGS = await Api.get("/api/settings");
  } catch (_) {}
}

function toggleGDriveFields() {
  const enabledEl = document.querySelector('[data-setting="backup.gdrive_enabled"]');
  const modeEl = document.querySelector('[data-setting="backup.gdrive_mode"]');
  const configBox = document.getElementById("gdriveConfigBox");
  const webhookFields = document.getElementById("gdriveWebhookFields");
  const folderFields = document.getElementById("gdriveFolderFields");

  const isEnabled = enabledEl ? enabledEl.checked : false;
  const mode = modeEl ? modeEl.value : "WEBHOOK";

  if (configBox) configBox.style.display = isEnabled ? "block" : "none";
  if (webhookFields) webhookFields.style.display = (mode === "WEBHOOK") ? "block" : "none";
  if (folderFields) folderFields.style.display = (mode === "FOLDER") ? "block" : "none";
}

function toggleGDriveHelp(e) {
  if (e) e.preventDefault();
  const guide = document.getElementById("gdriveScriptGuide");
  if (guide) {
    guide.style.display = (guide.style.display === "none" || !guide.style.display) ? "block" : "none";
  }
}

async function downloadBackup(e, fileName) {
  e.preventDefault();
  const token = Auth.getToken();
  try {
    const res = await fetch("/api/backups/" + fileName + "/download", {
      headers: { Authorization: "Bearer " + token }
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (err) { toast("ÙØ´Ù„ Ø§Ù„ØªÙ†Ø²ÙŠÙ„: " + err.message, "error"); }
}

async function deleteBackup(id) {
  if (!confirm("Ø­Ø°Ù Ù‡Ø°Ù‡ Ø§Ù„Ù†Ø³Ø®Ø©ØŸ")) return;
  try {
    await Api.del("/api/backups/" + id);
    toast("ØªÙ… Ø§Ù„Ø­Ø°Ù", "success");
    await loadBackups();
  } catch (err) { toast("Ø®Ø·Ø£: " + err.message, "error"); }
}

// ===== Init =====

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª");

  const user = Auth.getUser() || {};
  const isAdmin = (user.roles || []).includes("ROLE_ADMIN");
  const canManageSettings = isAdmin || Auth.hasPermission("MANAGE_SETTINGS") || Auth.hasPermission("SETTINGS_MANAGE");
  const canViewDevices = isAdmin || Auth.hasPermission("DEVICE_VIEW");

  if (!canManageSettings && !canViewDevices) {
    document.getElementById("pageContent").innerHTML = `
      <div style="padding:48px; text-align:center;">
        <div style="font-size:48px; margin-bottom:12px;">ðŸš«</div>
        <h3>ØºÙŠØ± Ù…ØµØ±Ø­ Ø¨Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª</h3>
        <p class="text-muted">Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø£Ùˆ Ø¹Ø±Ø¶ Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø´Ø¨ÙƒØ©.</p>
        <a href="/dashboard.html" class="btn btn-primary" style="margin-top:16px;">Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</a>
      </div>
    `;
    return;
  }

  let hash = (window.location.hash || "").replace("#", "");
  if (hash === "commercial-registers" || hash === "receipt") hash = "general";
  const defaultTab = canManageSettings ? (hash || "general") : "devices";
  const activeTab = (defaultTab === "devices" || canManageSettings) ? defaultTab : "devices";

  document.getElementById("pageContent").innerHTML = `
    <div class="tabs">
      ${canManageSettings ? `
        <button class="tab ${activeTab === "general" ? "active" : ""}" data-tab="general">ðŸª Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ØªØ¬Ø±</button>
        <button class="tab ${activeTab === "commercial-docs" ? "active" : ""}" data-tab="commercial-docs">ðŸ“„ ØªØ®ØµÙŠØµ ÙˆØªØµÙ…ÙŠÙ… Ø§Ù„ÙÙˆØ§ØªÙŠØ±</button>
        <button class="tab ${activeTab === "services" ? "active" : ""}" data-tab="services">ðŸ“‘ Ø®Ø¯Ù…Ø§Øª Ø§Ù„Ù†Ø³Ø® ÙˆØ§Ù„Ø·Ø¨Ø§Ø¹Ø©</button>
        <button class="tab ${activeTab === "barcode" ? "active" : ""}" data-tab="barcode">ðŸ·ï¸ Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯</button>
        <button class="tab ${activeTab === "categories" ? "active" : ""}" data-tab="categories">ðŸ“‚ Ø§Ù„ÙØ¦Ø§Øª</button>
        <button class="tab ${activeTab === "units" ? "active" : ""}" data-tab="units">ðŸ“ Ø§Ù„ÙˆØ­Ø¯Ø§Øª</button>
        <button class="tab ${activeTab === "brands" ? "active" : ""}" data-tab="brands">ðŸ·ï¸ Ø§Ù„Ø¹Ù„Ø§Ù…Ø§Øª</button>
      ` : ""}
      ${isAdmin ? `<button class="tab ${activeTab === "users" ? "active" : ""}" data-tab="users">ðŸ‘¤ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙˆÙ†</button>` : ""}
      ${canManageSettings ? `<button class="tab ${activeTab === "status" ? "active" : ""}" data-tab="status">ðŸ©º Ø­Ø§Ù„Ø© Ø§Ù„Ù†Ø¸Ø§Ù…</button>` : ""}
      ${canViewDevices ? `<button class="tab ${activeTab === "devices" ? "active" : ""}" data-tab="devices">ðŸ’» Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø´Ø¨ÙƒØ©</button>` : ""}
      ${canManageSettings ? `<button class="tab ${activeTab === "menu" ? "active" : ""}" data-tab="menu">ðŸŽ¨ ØªØ®ØµÙŠØµ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©</button>` : ""}
      ${isAdmin ? `<button class="tab ${activeTab === "backups" ? "active" : ""}" data-tab="backups">ðŸ’¾ Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ</button>` : ""}
    </div>

    <!-- General Settings -->
    <div class="tab-panel ${activeTab === "general" ? "active" : ""}" data-panel="general">
      <div class="card">
        <div class="card-header"><div class="card-title">Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù…ØªØ¬Ø±</div></div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ø§Ø³Ù… Ø§Ù„Ù…ØªØ¬Ø± (EN)</label>
            <input class="form-control" data-setting="shop.name">
          </div>
          <div class="form-group">
            <label class="form-label">Ø§Ø³Ù… Ø§Ù„Ù…ØªØ¬Ø± (AR)</label>
            <input class="form-control" data-setting="shop.name_ar">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Ø§Ù„Ø¹Ù†ÙˆØ§Ù†</label>
          <input class="form-control" data-setting="shop.address">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ø§Ù„Ù‡Ø§ØªÙ</label>
            <input class="form-control" data-setting="shop.phone">
          </div>
          <div class="form-group">
            <label class="form-label">Ø§Ù„Ø¨Ø±ÙŠØ¯</label>
            <input class="form-control" data-setting="shop.email" type="email">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">NIF</label>
            <input class="form-control" data-setting="shop.nif">
          </div>
          <div class="form-group">
            <label class="form-label">RC</label>
            <input class="form-control" data-setting="shop.rc">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Ø±Ø§Ø¨Ø· Ø§Ù„Ø´Ø¹Ø§Ø± (Logo URL)</label>
          <input class="form-control" data-setting="shop.logo_url" placeholder="https://...">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ø­Ø¯ Ø§Ù„ØªÙ†Ø¨ÙŠÙ‡ Ù„Ù„Ù…Ø®Ø²ÙˆÙ†</label>
            <input class="form-control" data-setting="pos.low_stock_threshold" type="number" min="0">
          </div>
          <div class="form-group">
            <label class="form-label">Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ© (%)</label>
            <input class="form-control" data-setting="pos.default_tax" type="number" step="0.01" min="0">
          </div>
        </div>
        <button class="btn btn-primary" onclick="saveSettings()">Ø­ÙØ¸</button>
      </div>
    </div>



    <!-- 2. Invoice Templates & Visual Designer Panel -->
    <div class="tab-panel" data-panel="commercial-docs">
      <!-- Section A: Templates Manager -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title" style="font-size:18px;">ðŸ“„ Ù‚ÙˆØ§Ù„Ø¨ ÙˆØªØµØ§Ù…ÙŠÙ… Ø§Ù„ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø© (Invoice Templates)</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">
              Ø¥Ø¯Ø§Ø±Ø© ÙˆØªØ®ØµÙŠØµ Ù‚ÙˆØ§Ù„Ø¨ Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© (Ø­Ø±Ø§Ø±ÙŠ 80mm Ùˆ 58mmØŒ ÙˆØµÙØ­Ø© Ø±Ø³Ù…ÙŠØ© A4). ÙŠØ¯Ø¹Ù… Ø§Ù„Ù†Ø¸Ø§Ù… ØªØ±Ø§ØªØ¨ÙŠØ© Ø§Ù„ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ ÙˆÙ†ÙˆØ¹ Ø§Ù„Ù…Ø³ØªÙ†Ø¯.
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="openImportTemplateModal()">ðŸ“¥ Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ù‚Ø§Ù„Ø¨ (JSON)</button>
            <button type="button" class="btn btn-primary" onclick="createNewInvoiceTemplate()">âž• Ù‚Ø§Ù„Ø¨ Ø¬Ø¯ÙŠØ¯</button>
          </div>
        </div>

        <div id="invoiceTemplatesListArea" style="margin-top:16px;"></div>
      </div>

      <!-- Section B: Live Visual Template Customizer (Â«ØªØ®ØµÙŠØµ ÙˆØªØµÙ…ÙŠÙ… Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø¨Ù†Ù…Ø· Word Ø§Ù„Ø§Ø­ØªØ±Ø§ÙÙŠÂ») -->
      <div id="visualCustomizerMountArea" style="margin-top: 16px;">
        <!-- InvoiceVisualEditor mounts here -->
      </div>
    </div>

    <!-- Bookstore Multiservices Settings -->
    <div class="tab-panel" data-panel="services">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title" style="font-size:18px;">ðŸ“‘ Ø®Ø¯Ù…Ø§Øª Ø§Ù„Ù†Ø³Ø®ØŒ Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©ØŒ ÙˆØ§Ù„Ø¨Ø­ÙˆØ« Ø§Ù„Ø¹Ù„Ù…ÙŠØ©</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">
              Ø¹Ø¯Ù‘Ù„ Ø£Ø³Ø¹Ø§Ø± Ø§Ù„ÙÙˆØªÙˆÙƒÙˆØ¨ÙŠ ÙˆØ§Ù„Ø·Ø¨Ø§Ø¹Ø© ÙˆÙ…Ø®ØªÙ„Ù Ø§Ù„Ø®Ø¯Ù…Ø§Øª Ù…Ø¨Ø§Ø´Ø±Ø© Ù‡Ù†Ø§ØŒ Ø£Ùˆ Ø£Ø¶Ù Ø®Ø¯Ù…Ø§Øª Ø¬Ø¯ÙŠØ¯Ø© Ù„ØªØ¸Ù‡Ø± ÙÙŠ Ù„ÙˆØ­Ø© Ø§Ù„Ø¨ÙŠØ¹ (POS).
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" onclick="loadPosServices()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
            <button class="btn btn-success" onclick="saveQuickPrices()">ðŸ’¾ Ø­ÙØ¸ Ø§Ù„Ø£Ø³Ø¹Ø§Ø± Ø§Ù„Ù…Ø¹Ø¯Ù‘Ù„Ø©</button>
            <button class="btn btn-primary" onclick="openServiceModal()">+ Ø¥Ø¶Ø§ÙØ© Ø®Ø¯Ù…Ø© Ø¬Ø¯ÙŠØ¯Ø©</button>
          </div>
        </div>
        <div id="posServicesArea" style="margin-top:16px;"></div>
      </div>
    </div>

    <!-- Service Add/Edit Modal -->
    <div id="serviceModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:580px;">
        <div class="modal-header">
          <div class="modal-title" id="serviceModalTitle">Ø¥Ø¶Ø§ÙØ© Ø®Ø¯Ù…Ø© Ø¬Ø¯ÙŠØ¯Ø©</div>
          <button class="modal-close" onclick="closeServiceModal()">Ã—</button>
        </div>
        <form id="serviceForm" onsubmit="submitService(event)">
          <input type="hidden" id="formServiceId">
          <input type="hidden" id="formServiceCode">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ø³Ù… Ø§Ù„Ø®Ø¯Ù…Ø© (Ø¹Ø±Ø¨ÙŠ) *</label>
                <input class="form-control" id="formServiceName" required placeholder="Ù…Ø«Ø§Ù„: ÙÙˆØªÙˆÙƒÙˆØ¨ÙŠ A4 Ø¹Ø§Ø¯ÙŠ">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ø³Ù… Ø§Ù„Ø®Ø¯Ù…Ø© (ÙØ±Ù†Ø³ÙŠ)</label>
                <input class="form-control" id="formServiceNameFr" placeholder="Ex: Photocopie A4">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">ÙØ¦Ø© Ø§Ù„Ø®Ø¯Ù…Ø©</label>
                <select class="form-control" id="formServiceCategory">
                  <option value="PHOTOCOPY">ðŸ“„ ÙÙˆØªÙˆÙƒÙˆØ¨ÙŠ ÙˆÙ†Ø³Ø®</option>
                  <option value="PRINTING">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ù…Ø³ØªÙ†Ø¯Ø§Øª ÙˆØµÙˆØ±</option>
                  <option value="RESEARCH">ðŸ”¬ Ø¨Ø­ÙˆØ« Ø¹Ù„Ù…ÙŠØ© ÙˆÙ…Ø°ÙƒØ±Ø§Øª</option>
                  <option value="SCAN">ðŸ“· Ù…Ø³Ø­ Ø¶ÙˆØ¦ÙŠ ÙˆØªØµÙˆÙŠØ±</option>
                  <option value="FINISHING">ðŸ“š ØªØ¬Ù„ÙŠØ¯ ÙˆØªØºÙ„ÙŠÙ Ø­Ø±Ø§Ø±ÙŠ</option>
                  <option value="OTHER">ðŸŒ Ø®Ø¯Ù…Ø§Øª Ø¥Ù†ØªØ±Ù†Øª ÙˆØ£Ø®Ø±Ù‰</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ø³Ù… Ø§Ù„ÙˆØ­Ø¯Ø© Ø§Ù„Ù…Ø­Ø³ÙˆØ¨Ø©</label>
                <input class="form-control" id="formServiceUnitName" placeholder="ØµÙØ­Ø©ØŒ ÙˆØ±Ù‚Ø©ØŒ Ù…Ø°ÙƒØ±Ø©ØŒ Ù†Ø³Ø®Ø©...">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹ Ù„Ù„Ø²Ø¨ÙˆÙ† (DA) *</label>
                <input class="form-control" id="formServicePrice" type="number" step="0.5" min="0" required style="font-weight:700; color:var(--primary);">
              </div>
              <div class="form-group">
                <label class="form-label">Ø³Ø¹Ø± Ø§Ù„ØªÙƒÙ„ÙØ© Ø§Ù„ØªÙ‚Ø±ÙŠØ¨ÙŠ (DA)</label>
                <input class="form-control" id="formServiceCostPrice" type="number" step="0.5" min="0">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø£ÙŠÙ‚ÙˆÙ†Ø© ØªÙˆØ¶ÙŠØ­ÙŠØ©</label>
                <div style="display:flex; gap:6px; align-items:center;">
                  <input class="form-control" id="formServiceIcon" style="width:70px; text-align:center; font-size:18px;" maxlength="4" value="ðŸ“„">
                  <div style="display:flex; gap:4px; font-size:18px;">
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ“„'">ðŸ“„</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ–¨ï¸'">ðŸ–¨ï¸</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸŽ¨'">ðŸŽ¨</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ”¬'">ðŸ”¬</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ“‘'">ðŸ“‘</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ“·'">ðŸ“·</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ“š'">ðŸ“š</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸ›¡ï¸'">ðŸ›¡ï¸</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='âŒ¨ï¸'">âŒ¨ï¸</span>
                    <span style="cursor:pointer;" onclick="document.getElementById('formServiceIcon').value='ðŸŒ'">ðŸŒ</span>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Ù„ÙˆÙ† Ø§Ù„Ø²Ø± ÙÙŠ Ù„ÙˆØ­Ø© Ø§Ù„Ø¨ÙŠØ¹</label>
                <div style="display:flex; gap:6px; align-items:center;">
                  <input type="color" id="formServiceColor" style="width:48px; height:38px; border:none; cursor:pointer;" value="#2563eb">
                  <input class="form-control" id="formServiceSortOrder" type="number" min="0" placeholder="Ø§Ù„ØªØ±ØªÙŠØ¨ (0, 1, 2...)" style="width:120px;" title="Ø§Ù„ØªØ±ØªÙŠØ¨">
                </div>
              </div>
            </div>

            <div class="form-group" style="margin-top:8px;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                <input type="checkbox" id="formServiceActive" checked style="width:18px; height:18px;">
                <span style="font-weight:600;">ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø®Ø¯Ù…Ø© ÙˆØ¥Ø¸Ù‡Ø§Ø±Ù‡Ø§ ÙÙˆØ±Ø§Ù‹ ÙÙŠ Ø´Ø§Ø´Ø© Ø§Ù„Ø¨ÙŠØ¹ (POS)</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeServiceModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸ Ø§Ù„Ø®Ø¯Ù…Ø©</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Barcode Scanner Settings & Programming Panel -->
    <div class="tab-panel" data-panel="barcode">
      <!-- 1. Connection Mode & General Behavior Card -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header">
          <div class="card-title">ðŸ·ï¸ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØªÙˆØµÙŠÙ„ Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ (USB / Bluetooth / WiFi)</div>
          <div class="text-muted" style="font-size:13px; margin-top:2px;">
            Ø¨Ø±Ù…Ø¬Ø© ÙˆØ¶Ø¨Ø· Ø·Ø±Ù‚ Ø±Ø¨Ø· Ù‚Ø§Ø±Ø¦Ø§Øª Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„Ø³Ù„ÙƒÙŠØ© ÙˆØ§Ù„Ù„Ø§Ø³Ù„ÙƒÙŠØ© ÙˆØ³Ù„ÙˆÙƒ Ø§Ù„Ù…Ø³Ø­ ÙÙŠ Ù†Ù‚Ø·Ø© Ø§Ù„Ø¨ÙŠØ¹ (POS).
          </div>
        </div>

        <div class="form-row" style="margin-top:16px;">
          <div class="form-group">
            <label class="form-label" style="font-weight:700;">Ù†ÙˆØ¹ Ø§ØªØµØ§Ù„ Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ</label>
            <select class="form-control" data-setting="barcode.connection_type" id="barcodeConnType" onchange="toggleBarcodeConnDetails()">
              <option value="USB">ðŸ”Œ Ø³Ù„ÙƒÙŠ USB (Plug & Play - Ù…Ø­Ø§ÙƒÙŠ Ù„ÙˆØ­Ø© Ø§Ù„Ù…ÙØ§ØªÙŠØ­ HID)</option>
              <option value="BLUETOOTH">ðŸ“¶ Ù„Ø§Ø³Ù„ÙƒÙŠ Ø¹Ø¨Ø± Ø§Ù„Ø¨Ù„ÙˆØªÙˆØ« (Bluetooth Wireless Scanner)</option>
              <option value="WIFI">ðŸŒ Ø¹Ø¨Ø± Ø´Ø¨ÙƒØ© Ø§Ù„ÙˆØ§ÙŠ ÙØ§ÙŠ / Ù‡Ø§ØªÙ Ø°ÙƒÙŠ (WiFi / Mobile Scanner)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Ù…ÙØªØ§Ø­ Ø§Ù„Ù†Ù‡Ø§ÙŠØ© Ø¨Ø¹Ø¯ Ø§Ù„Ù…Ø³Ø­ (Scanner Suffix)</label>
            <select class="form-control" data-setting="barcode.suffix">
              <option value="ENTER">Enter (Ù…ÙØªØ§Ø­ Ø§Ù„Ø¥Ø¯Ø®Ø§Ù„ - Ù…ÙˆØµÙ‰ Ø¨Ù‡ Ù„Ù…Ø¹Ø¸Ù… Ø§Ù„Ø£Ø¬Ù‡Ø²Ø©)</option>
              <option value="TAB">Tab (Ù…ÙØªØ§Ø­ Ø§Ù„Ø§Ù†ØªÙ‚Ø§Ù„)</option>
              <option value="NONE">Ø¨Ø¯ÙˆÙ† Ø£ÙŠ Ù„Ø§Ø­Ù‚Ø© (None)</option>
            </select>
          </div>
        </div>

        <!-- Dynamic Connection Instructions -->
        <div id="usbHelpBox" class="alert alert-info" style="margin: 12px 0; background:#f0f9ff; border:1px solid #bae6fd; color:#0369a1; border-radius:8px; padding:12px;">
          <strong>ðŸ”Œ ÙˆØ¶Ø¹ Ù‚Ø§Ø±Ø¦ USB Ø§Ù„Ø³Ù„ÙƒÙŠ:</strong> ÙŠØªÙ… Ø§Ù„ØªØ¹Ø±Ù Ø¹Ù„ÙŠÙ‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ ÙÙŠ ÙˆÙŠÙ†Ø¯ÙˆØ² ÙƒÙ€ <em>Keyboard Device</em>. Ù„Ø§ ÙŠØ­ØªØ§Ø¬ Ù„ØªØ¹Ø±ÙŠÙØ§Øª. Ø¨Ù…Ø¬Ø±Ø¯ ØªÙ…Ø±ÙŠØ± Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ØŒ ÙŠØªÙ… Ø¥Ø¯Ø®Ø§Ù„ Ø§Ù„Ø£Ø±Ù‚Ø§Ù… Ù…Ø¨Ø§Ø´Ø±Ø© ÙÙŠ Ø­Ù‚Ù„ Ø§Ù„Ø¨Ø­Ø« Ø£Ùˆ Ø§Ù„Ø¨ÙŠØ¹.
        </div>

        <div id="btHelpBox" style="display:none; margin: 12px 0; background:#f5f3ff; border:1px solid #ddd6fe; color:#5b21b6; border-radius:8px; padding:12px;">
          <div style="font-weight:700; margin-bottom:6px;">ðŸ“¶ Ø®Ø·ÙˆØ§Øª Ø¥Ù‚Ø±Ø§Ù† Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ù„ÙˆØªÙˆØ« Ù…Ø¹ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø§Ø³ÙˆØ¨:</div>
          <ol style="margin:0 0 0 20px; padding:0; font-size:13px; line-height:1.7;">
            <li>Ø´ØºÙ‘Ù„ Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙˆØ§Ø¶ØºØ· Ø¨Ø§Ø³ØªÙ…Ø±Ø§Ø± Ø¹Ù„Ù‰ Ø²Ø± Ø§Ù„ØªØ´ØºÙŠÙ„/Ø§Ù„Ù…Ø³Ø­ Ø­ØªÙ‰ ÙŠÙˆÙ…Ø¶ Ù…Ø¤Ø´Ø± Ø§Ù„Ø¨Ù„ÙˆØªÙˆØ« Ø§Ù„Ø£Ø²Ø±Ù‚ (ÙˆØ¶Ø¹ Ø§Ù„Ø§Ù‚ØªØ±Ø§Ù† Pairing Mode).</li>
            <li>ÙÙŠ ÙˆÙŠÙ†Ø¯ÙˆØ²ØŒ Ø§ÙØªØ­ <strong>Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª (Settings) &larr; Bluetooth & devices &larr; Add device</strong>.</li>
            <li>Ø§Ø®ØªØ± Ø§Ù„Ù‚Ø§Ø±Ø¦ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© (ÙŠØ¸Ù‡Ø± Ø¹Ø§Ø¯Ø© Ø¨Ø§Ø³Ù… <em>Barcode Scanner HID</em> Ø£Ùˆ Ø§Ø³Ù… Ø§Ù„Ø´Ø±ÙƒØ© Ø§Ù„Ù…ØµÙ†Ø¹Ø©) ÙˆØ§Ø¶ØºØ· <strong>Connect</strong>.</li>
            <li>Ø¨Ù…Ø¬Ø±Ø¯ Ø§ÙƒØªÙ…Ø§Ù„ Ø§Ù„Ø§Ù‚ØªØ±Ø§Ù†ØŒ ÙŠØµØ¨Ø­ Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø¬Ø§Ù‡Ø²Ø§Ù‹ Ù„Ù„Ù…Ø³Ø­ Ø§Ù„Ù„Ø§Ø³Ù„ÙƒÙŠ Ù…Ø¨Ø§Ø´Ø±Ø© ÙÙŠ Ø£ÙŠ Ø´Ø§Ø´Ø©.</li>
          </ol>
        </div>

        <div id="wifiHelpBox" style="display:none; margin: 12px 0; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; border-radius:8px; padding:12px;">
          <div style="font-weight:700; margin-bottom:6px;">ðŸŒ Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ø°ÙƒÙŠ ÙƒÙ‚Ø§Ø±Ø¦ Ø¨Ø§Ø±ÙƒÙˆØ¯ Ù„Ø§Ø³Ù„ÙƒÙŠ Ø¹Ø¨Ø± Ø§Ù„ÙˆØ§ÙŠ ÙØ§ÙŠ:</div>
          <div style="font-size:13px; line-height:1.7;">
            ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ø³ØªØ®Ø¯Ø§Ù… ÙƒØ§Ù…ÙŠØ±Ø§ Ù‡Ø§ØªÙÙƒ Ù„Ù…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯Ø§Øª ÙˆØ¥Ø±Ø³Ø§Ù„Ù‡Ø§ Ù…Ø¨Ø§Ø´Ø±Ø© Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø¨ÙŠØ¹ Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø§Ø³ÙˆØ¨ Ø¯ÙˆÙ† Ø´Ø±Ø§Ø¡ Ù‚Ø§Ø±Ø¦ Ù…Ù†ÙØµÙ„:
            <div style="margin-top:6px; background:#fff; padding:10px; border-radius:6px; border:1px solid #d1fae5; font-family:'Almarai'; direction:ltr; text-align:left;">
              <span id="wifiLocalIpDisplay">Ø¬Ø§Ø±ÙŠ Ø¬Ù„Ø¨ Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø´Ø¨ÙƒØ©...</span>
            </div>
            ØªØ£ÙƒØ¯ Ø£Ù† Ø§Ù„Ù‡Ø§ØªÙ ÙˆØ§Ù„Ø­Ø§Ø³ÙˆØ¨ Ù…ØªØµÙ„Ø§Ù† Ø¨Ù†ÙØ³ Ø´Ø¨ÙƒØ© Ø§Ù„ÙˆØ§ÙŠ ÙØ§ÙŠ (Ù…ÙˆØ¯Ø§Ù… Ø§Ù„Ù…Ø­Ù„).
          </div>
        </div>

        <div class="form-row" style="margin-top:8px;">
          <div class="form-group">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" data-setting="barcode.auto_add_cart" checked style="width:18px; height:18px; accent-color:var(--primary);">
              <span style="font-weight:600;">Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ù…Ù†ØªØ¬ ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§ Ø¥Ù„Ù‰ Ø§Ù„ÙØ§ØªÙˆØ±Ø© Ø¹Ù†Ø¯ Ù…Ø³Ø­ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ ÙÙŠ Ø´Ø§Ø´Ø© Ø§Ù„Ø¨ÙŠØ¹ (POS)</span>
            </label>
          </div>
          <div class="form-group">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input type="checkbox" data-setting="barcode.beep_sound" id="barcodeSoundCheck" checked style="width:18px; height:18px; accent-color:var(--primary);">
              <span style="font-weight:600;">ØªØ´ØºÙŠÙ„ Ù†ØºÙ…Ø© ØªÙ†Ø¨ÙŠÙ‡ ØµÙˆØªÙŠØ© (Beep) Ø¹Ù†Ø¯ ÙƒÙ„ Ù…Ø³Ø­ Ù†Ø§Ø¬Ø­</span>
            </label>
          </div>
        </div>

        <button class="btn btn-primary" onclick="saveSettings()" style="margin-top:10px;">ðŸ’¾ Ø­ÙØ¸ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù‚Ø§Ø±Ø¦</button>
      </div>

      <!-- 2. Live Scanner Testing and Diagnostic Area -->
      <div class="card" style="margin-bottom: 20px; border-top: 4px solid var(--primary);">
        <div class="card-header">
          <div class="card-title">ðŸ§ª ØªØ¬Ø±Ø¨Ø© ÙˆØ§Ø®ØªØ¨Ø§Ø± Ù‚Ø§Ø±Ø¦ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯ Ù…Ø¨Ø§Ø´Ø±Ø© (Live Scanner Diagnostic)</div>
          <div class="text-muted" style="font-size:13px; margin-top:2px;">
            Ø§Ø®ØªØ¨Ø± Ø§Ø³ØªØ¬Ø§Ø¨Ø© Ù‚Ø§Ø±Ø¦ÙƒØŒ Ø¯Ù‚Ø© Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©ØŒ ÙˆØ§Ù„ØªØ¹Ø±Ù Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¹Ù„Ù‰ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª Ø§Ù„Ù…Ø®Ø²Ù†Ø© ÙÙŠ Ø§Ù„Ù†Ø¸Ø§Ù….
          </div>
        </div>

        <div style="margin-top:16px;">
          <div class="form-group">
            <label class="form-label" style="font-weight:700;">Ø­Ù‚Ù„ Ø§Ù„Ø§Ø®ØªØ¨Ø§Ø± Ø§Ù„Ù…Ø¨Ø§Ø´Ø± (ÙˆØ¬Ù‘Ù‡ Ø§Ù„Ù‚Ø§Ø±Ø¦ ÙˆØ§Ù…Ø³Ø­ Ø§Ù„Ø¢Ù†):</label>
            <div style="display:flex; gap:10px;">
              <input class="form-control" id="barcodeTestInput"
                     placeholder="Ø§Ù…Ø³Ø­ Ø£ÙŠ ÙƒÙˆØ¯ Ø¨Ø§Ø±ÙƒÙˆØ¯ Ù‡Ù†Ø§ Ù„ØªØ¬Ø±Ø¨ØªÙ‡..."
                     style="font-size:18px; font-family:'Almarai'; font-weight:700; color:var(--primary); padding:14px; background:#f8fafc; border:2px dashed var(--primary); text-align:center;">
              <button class="btn btn-outline" type="button" onclick="clearBarcodeTest()">Ù…Ø³Ø­ Ø§Ù„Ø­Ù‚Ù„ ðŸ—‘ï¸</button>
            </div>
          </div>

          <div id="barcodeTestResult" style="display:none; margin-top:14px; padding:16px; border-radius:8px; background:#f8fafc; border:1px solid var(--border);">
            <!-- Dynamic Result -->
          </div>
        </div>
      </div>

      <!-- 3. Standard Programming Barcodes for Scanners -->
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div class="card-title">ðŸ“‹ Ø¨Ø§Ø±ÙƒÙˆØ¯Ø§Øª Ø¨Ø±Ù…Ø¬Ø© ÙˆØªÙƒÙˆÙŠÙ† Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø§Ù„Ù…Ø¹ÙŠØ§Ø±ÙŠØ© (Programming Barcodes)</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">
              Ø§Ù…Ø³Ø­ Ù‡Ø°Ù‡ Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯Ø§Øª Ø§Ù„Ù…Ø¹ÙŠØ§Ø±ÙŠØ© Ù…Ø¨Ø§Ø´Ø±Ø© Ù…Ù† Ø§Ù„Ø´Ø§Ø´Ø© Ù„Ø¨Ø±Ù…Ø¬Ø© Ø§Ù„Ù‚Ø§Ø±Ø¦ ÙˆØ¶Ø¨Ø·Ù‡ Ù„Ù„Ø¹Ù…Ù„ Ø§Ù„Ù…Ø«Ø§Ù„ÙŠ Ù…Ø¹ Ø§Ù„Ù…Ù†Ø¸ÙˆÙ…Ø©.
            </div>
          </div>
          <button class="btn btn-outline" type="button" onclick="window.print()">ðŸ–¨ï¸ Ø·Ø¨Ø§Ø¹Ø© Ø¨Ø·Ø§Ù‚Ø© Ø§Ù„Ø¨Ø±Ù…Ø¬Ø©</button>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap:16px; margin-top:16px;">
          <!-- Barcode 1: Enter Suffix -->
          <div style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:16px; text-align:center;">
            <div style="font-weight:700; color:#0f172a; margin-bottom:4px;">1. Ø¥Ø¶Ø§ÙØ© Ù…ÙØªØ§Ø­ Enter ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹</div>
            <div class="text-muted" style="font-size:12px; margin-bottom:10px;">Ø¨Ø±Ù…Ø¬Ø© Ø§Ù„Ù‚Ø§Ø±Ø¦ Ù„ÙŠØ¶ØºØ· Enter Ø¨Ø¹Ø¯ ÙƒÙ„ Ù…Ø³Ø­</div>
            <svg id="cfgBarcodeEnter"></svg>
            <div style="font-size:11px; color:#64748b; font-family:'Almarai'; margin-top:4px;">%ENTER_SUFFIX%</div>
          </div>

          <!-- Barcode 2: Factory Reset -->
          <div style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:16px; text-align:center;">
            <div style="font-weight:700; color:#dc2626; margin-bottom:4px;">2. Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø¶Ø¨Ø· Ø§Ù„Ù…ØµÙ†Ø¹</div>
            <div class="text-muted" style="font-size:12px; margin-bottom:10px;">Ø¥Ø¹Ø§Ø¯Ø© ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ù‚Ø§Ø±Ø¦ Ù„Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©</div>
            <svg id="cfgBarcodeReset"></svg>
            <div style="font-size:11px; color:#64748b; font-family:'Almarai'; margin-top:4px;">%FACTORY_RESET%</div>
          </div>

          <!-- Barcode 3: Beeper Sound ON -->
          <div style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:16px; text-align:center;">
            <div style="font-weight:700; color:#0284c7; margin-bottom:4px;">3. ØªÙØ¹ÙŠÙ„ ØµÙˆØª Ø§Ù„ØªÙ†Ø¨ÙŠÙ‡ (Beeper)</div>
            <div class="text-muted" style="font-size:12px; margin-bottom:10px;">ØªØ´ØºÙŠÙ„ ØµØ§ÙØ±Ø© Ø§Ù„Ù‚Ø§Ø±Ø¦ Ø¹Ù†Ø¯ Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©</div>
            <svg id="cfgBarcodeBeep"></svg>
            <div style="font-size:11px; color:#64748b; font-family:'Almarai'; margin-top:4px;">%BEEPER_ON%</div>
          </div>

          <!-- Barcode 4: Bluetooth HID Pairing -->
          <div style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:16px; text-align:center;">
            <div style="font-weight:700; color:#7c3aed; margin-bottom:4px;">4. Ù†Ù…Ø· Ø§Ù‚ØªØ±Ø§Ù† Ø§Ù„Ø¨Ù„ÙˆØªÙˆØ« (HID)</div>
            <div class="text-muted" style="font-size:12px; margin-bottom:10px;">Ø¶Ø¨Ø· Ù†Ù…Ø· Ù„ÙˆØ­Ø© Ø§Ù„Ù…ÙØ§ØªÙŠØ­ Ø§Ù„Ù„Ø§Ø³Ù„ÙƒÙŠØ©</div>
            <svg id="cfgBarcodeBt"></svg>
            <div style="font-size:11px; color:#64748b; font-family:'Almarai'; margin-top:4px;">%BT_HID_MODE%</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Categories Tab -->
    <div class="tab-panel" data-panel="categories">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ“‚ Ø¥Ø¯Ø§Ø±Ø© ÙØ¦Ø§Øª Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">ØªÙ†Ø¸ÙŠÙ… Ø§Ù„ÙƒØªØ¨ ÙˆØ§Ù„Ù„ÙˆØ§Ø²Ù… Ø§Ù„Ù…Ø¯Ø±Ø³ÙŠØ© ÙÙŠ ÙØ¦Ø§Øª Ù‡Ø±Ù…ÙŠØ©</div>
          </div>
          <div style="display:flex; gap:8px;">
            <input class="form-control" id="catSearchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ø±Ù…Ø²..." style="min-width:220px;" oninput="filterCategoriesTable(this.value)">
            <button type="button" class="btn btn-outline" onclick="loadCategories()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
            <button type="button" class="btn btn-primary" onclick="openCreateCategoryModal()">+ ÙØ¦Ø© Ø¬Ø¯ÙŠØ¯Ø©</button>
          </div>
        </div>
        <div id="categoriesTableArea" style="margin-top:16px;"></div>
      </div>
    </div>

    <!-- Category Modal -->
    <div id="categoryModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:540px;">
        <div class="modal-header">
          <div class="modal-title" id="catModalTitle">ÙØ¦Ø© Ø¬Ø¯ÙŠØ¯Ø©</div>
          <button type="button" class="modal-close" onclick="closeCategoryModal()">Ã—</button>
        </div>
        <form onsubmit="submitCategoryForm(event)">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (EN) *</label>
                <input class="form-control" id="catFormName" required maxlength="100">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (AR)</label>
                <input class="form-control" id="catFormNameAr" maxlength="100">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø±Ù…Ø²</label>
                <input class="form-control" id="catFormCode" maxlength="30" placeholder="Ù…Ø«Ø§Ù„: BOOKS">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„ØªØ±ØªÙŠØ¨</label>
                <input class="form-control" id="catFormSort" type="number" value="0">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Ø§Ù„ÙØ¦Ø© Ø§Ù„Ø£Ø¨</label>
              <select class="form-control" id="catFormParent"></select>
            </div>
            <div class="form-group">
              <label class="form-label">Ø§Ù„ÙˆØµÙ</label>
              <textarea class="form-control" id="catFormDesc" rows="2" maxlength="500"></textarea>
            </div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="catFormActive" checked>
                <span>ÙØ¦Ø© Ù†Ø´Ø·Ø©</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeCategoryModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸ Ø§Ù„ÙØ¦Ø©</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Units Tab -->
    <div class="tab-panel" data-panel="units">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ“ ÙˆØ­Ø¯Ø§Øª Ø§Ù„Ù‚ÙŠØ§Ø³</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">ØªØ­Ø¯ÙŠØ¯ ÙˆØ­Ø¯Ø§Øª Ø¨ÙŠØ¹ Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª (Ù‚Ø·Ø¹Ø©ØŒ Ø­Ø²Ù…Ø©ØŒ Ø±Ø²Ù…Ø©ØŒ Ø¹Ù„Ø¨Ø©ØŒ ÙƒØº...)</div>
          </div>
          <div style="display:flex; gap:8px;">
            <input class="form-control" id="unitSearchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ø±Ù…Ø²..." style="min-width:220px;" oninput="filterUnitsTable(this.value)">
            <button type="button" class="btn btn-outline" onclick="loadUnits()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
            <button type="button" class="btn btn-primary" onclick="openCreateUnitModal()">+ ÙˆØ­Ø¯Ø© Ø¬Ø¯ÙŠØ¯Ø©</button>
          </div>
        </div>
        <div id="unitsTableArea" style="margin-top:16px;"></div>
      </div>
    </div>

    <!-- Unit Modal -->
    <div id="unitModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:540px;">
        <div class="modal-header">
          <div class="modal-title" id="unitModalTitle">ÙˆØ­Ø¯Ø© Ø¬Ø¯ÙŠØ¯Ø©</div>
          <button type="button" class="modal-close" onclick="closeUnitModal()">Ã—</button>
        </div>
        <form onsubmit="submitUnitForm(event)">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (EN) *</label>
                <input class="form-control" id="unitFormName" required maxlength="50">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (AR)</label>
                <input class="form-control" id="unitFormNameAr" maxlength="50">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø±Ù…Ø² Ø§Ù„ÙƒÙˆØ¯ÙŠ *</label>
                <input class="form-control" id="unitFormCode" required maxlength="20" placeholder="PCS, PACK, BOX...">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø±Ù…Ø² Ø§Ù„Ù…Ø®ØªØµØ±</label>
                <input class="form-control" id="unitFormSymbol" maxlength="10" placeholder="pc, pk, bx...">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ù†ÙˆØ¹ Ø§Ù„ÙˆØ­Ø¯Ø© *</label>
                <select class="form-control" id="unitFormType" required></select>
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„ØªØ±ØªÙŠØ¨</label>
                <input class="form-control" id="unitFormSort" type="number" value="0">
              </div>
            </div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="unitFormDecimals">
                <span>Ø§Ù„Ø³Ù…Ø§Ø­ Ø¨Ø¨ÙŠØ¹ Ø§Ù„ÙƒØ³ÙˆØ± Ø§Ù„Ø¹Ø´Ø±ÙŠØ© (Ù…Ø«Ù„ 1.5 ÙƒØº)</span>
              </label>
            </div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="unitFormActive" checked>
                <span>ÙˆØ­Ø¯Ø© Ù†Ø´Ø·Ø©</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeUnitModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸ Ø§Ù„ÙˆØ­Ø¯Ø©</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Brands Tab -->
    <div class="tab-panel" data-panel="brands">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ·ï¸ Ø§Ù„Ø¹Ù„Ø§Ù…Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ© ÙˆØ¯ÙˆØ± Ø§Ù„Ù†Ø´Ø±</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">Ø§Ù„Ù…Ø§Ø±ÙƒØ§ØªØŒ Ø§Ù„Ù…ØµØ§Ù†Ø¹ØŒ ÙˆØ¯ÙˆØ± Ø§Ù„Ù†Ø´Ø± Ø§Ù„Ù…ØµÙ†Ø¹Ø© Ù„Ù„ÙƒØªØ¨ ÙˆØ§Ù„Ø£Ø¯ÙˆØ§Øª</div>
          </div>
          <div style="display:flex; gap:8px;">
            <input class="form-control" id="brandSearchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„Ø±Ù…Ø²..." style="min-width:220px;" oninput="filterBrandsTable(this.value)">
            <button type="button" class="btn btn-outline" onclick="loadBrands()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
            <button type="button" class="btn btn-primary" onclick="openCreateBrandModal()">+ Ø¹Ù„Ø§Ù…Ø© Ø¬Ø¯ÙŠØ¯Ø©</button>
          </div>
        </div>
        <div id="brandsTableArea" style="margin-top:16px;"></div>
      </div>
    </div>

    <!-- Brand Modal -->
    <div id="brandModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:540px;">
        <div class="modal-header">
          <div class="modal-title" id="brandModalTitle">Ø¹Ù„Ø§Ù…Ø© ØªØ¬Ø§Ø±ÙŠØ© Ø¬Ø¯ÙŠØ¯Ø©</div>
          <button type="button" class="modal-close" onclick="closeBrandModal()">Ã—</button>
        </div>
        <form onsubmit="submitBrandForm(event)">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (EN) *</label>
                <input class="form-control" id="brandFormName" required maxlength="100">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… (AR)</label>
                <input class="form-control" id="brandFormNameAr" maxlength="100">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø±Ù…Ø²</label>
                <input class="form-control" id="brandFormCode" maxlength="30" placeholder="Ù…Ø«Ø§Ù„: MAPED">
              </div>
              <div class="form-group">
                <label class="form-label">Ø¨Ù„Ø¯ Ø§Ù„Ù…Ù†Ø´Ø£</label>
                <input class="form-control" id="brandFormCountry" maxlength="50" placeholder="Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ØŒ ÙØ±Ù†Ø³Ø§...">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Ø§Ù„ÙˆØµÙ</label>
              <textarea class="form-control" id="brandFormDesc" rows="2" maxlength="500"></textarea>
            </div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="brandFormActive" checked>
                <span>Ø¹Ù„Ø§Ù…Ø© Ù†Ø´Ø·Ø©</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeBrandModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸ Ø§Ù„Ø¹Ù„Ø§Ù…Ø©</button>
          </div>
        </form>
      </div>
    </div>

    ${isAdmin ? `
    <!-- Users Tab -->
    <div class="tab-panel" data-panel="users">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ‘¤ Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ† ÙˆØ§Ù„Ø­Ø³Ø§Ø¨Ø§Øª</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">Ø¥Ø¯Ø§Ø±Ø© Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ù…ÙˆØ¸ÙÙŠÙ†ØŒ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§ØªØŒ ÙˆÙƒÙ„Ù…Ø§Øª Ø§Ù„Ù…Ø±ÙˆØ±</div>
          </div>
          <div style="display:flex; gap:8px;">
            <input class="form-control" id="userSearchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø£Ùˆ Ø§Ù„Ø§Ø³Ù…..." style="min-width:200px;" oninput="loadUsers()">
            <button type="button" class="btn btn-outline" onclick="loadUsers()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
            <button type="button" class="btn btn-primary" onclick="openCreateUserModal()">+ Ù…Ø³ØªØ®Ø¯Ù… Ø¬Ø¯ÙŠØ¯</button>
          </div>
        </div>
        <div id="usersTableArea" style="margin-top:16px;"></div>
      </div>
    </div>

    <!-- User Modal -->
    <div id="userModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:680px;">
        <div class="modal-header">
          <div class="modal-title" id="userModalTitle">Ø¥Ø¶Ø§ÙØ© Ù…Ø³ØªØ®Ø¯Ù… Ø¬Ø¯ÙŠØ¯</div>
          <button type="button" class="modal-close" onclick="closeUserModal()">Ã—</button>
        </div>
        <form onsubmit="submitUserForm(event)">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… *</label>
                <input class="form-control" id="userFormUsername" required maxlength="50">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„ *</label>
                <input class="form-control" id="userFormFullName" required maxlength="100">
              </div>
            </div>
            <div class="form-row" id="userFormPasswordRow">
              <div class="form-group">
                <label class="form-label">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± *</label>
                <input class="form-control" id="userFormPassword" type="password" minlength="6">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ</label>
                <input class="form-control" id="userFormEmail" type="email">
              </div>
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ</label>
                <input class="form-control" id="userFormPhone">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Ø§Ù„Ø¯ÙˆØ± / Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ© *</label>
              <select class="form-control" id="userFormRole" required onchange="onUserRoleSelectChanged()"></select>
            </div>
            <div class="form-group" style="margin-top:14px;">
              <label class="form-label" style="display:flex; justify-content:space-between; align-items:center;">
                <span><strong>Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ù…Ù…Ù†ÙˆØ­Ø© Ù„Ù„Ù…Ø³ØªØ®Ø¯Ù…:</strong></span>
                <span style="font-size:11px; color:var(--text-muted);">ØµÙ„Ø§Ø­ÙŠØ§Øª Ù…ÙØµÙ‘Ù„Ø© Ø­Ø³Ø¨ Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹Ø§Øª Ø§Ù„Ø®Ù…Ø³</span>
              </label>
              <div id="userPermissionsArea" style="max-height:280px; overflow-y:auto; border:1px solid var(--border); border-radius:8px; padding:12px; background:#f8fafc;">
              </div>
            </div>
            <div class="form-group">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
                <input type="checkbox" id="userFormActive" checked>
                <span>Ø­Ø³Ø§Ø¨ Ù†Ø´Ø·</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeUserModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø­ÙØ¸ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…</button>
          </div>
        </form>
      </div>
    </div>

    <!-- User Password Modal -->
    <div id="userPasswordModal" class="modal-backdrop hidden">
      <div class="modal" style="max-width:440px;">
        <div class="modal-header">
          <div class="modal-title">ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ù„Ù„Ù…Ø³ØªØ®Ø¯Ù… @<span id="resetPassUsername"></span></div>
          <button type="button" class="modal-close" onclick="closeResetPasswordModal()">Ã—</button>
        </div>
        <form onsubmit="submitResetPassword(event)">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (6 Ø£Ø­Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„) *</label>
              <input class="form-control" id="resetPassNew" type="password" required minlength="6">
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeResetPasswordModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">ØªØ­Ø¯ÙŠØ« ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</button>
          </div>
        </form>
      </div>
    </div>
    ` : ""}

    <!-- System Status Tab -->
    <div class="tab-panel" data-panel="status">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ©º Ø­Ø§Ù„Ø© ÙˆÙ…ÙˆØ§Ø±Ø¯ Ø§Ù„Ù†Ø¸Ø§Ù…</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">ÙØ­Øµ Ø³Ù„Ø§Ù…Ø© Ø§Ù„Ø®Ø§Ø¯Ù…ØŒ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§ØªØŒ ÙˆØ§Ù„Ø´Ø¨ÙƒØ©</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" onclick="loadStatus()">ðŸ”„ ØªØ­Ø¯ÙŠØ« Ø§Ù„ÙØ­Øµ</button>
            <button type="button" class="btn btn-outline" onclick="handshakeStatus()">ðŸ“¡ Ù…ØµØ§ÙØ­Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ</button>
          </div>
        </div>
        <div id="statusArea" style="margin-top:16px;">Ø¬Ø§Ø±Ù Ø§Ù„ÙØ­Øµ...</div>
      </div>
    </div>

    ${canViewDevices ? `
    <!-- Devices Tab -->
    <div class="tab-panel ${activeTab === "devices" ? "active" : ""}" data-panel="devices">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸ’» Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø§ØªØµØ§Ù„ Ø§Ù„Ù…Ø­Ù„ÙŠ</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²ØŒ Ø¹Ù†Ø§ÙˆÙŠÙ† IPØŒ ÙˆØ¹Ù†ÙˆØ§Ù† Ù…Ø´Ø§Ø±ÙƒØ© Ù†Ù‚Ø§Ø· Ø§Ù„Ø¨ÙŠØ¹ Ø¹Ø¨Ø± Ø§Ù„Ø´Ø¨ÙƒØ©</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" onclick="loadDeviceInfo()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
          </div>
        </div>
        <div id="deviceArea" style="margin-top:16px;">Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„...</div>
      </div>
    </div>
    ` : ""}

    <!-- Menu Customization Tab -->
    <div class="tab-panel" data-panel="menu">
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div class="card-title">ðŸŽ¨ ØªØ®ØµÙŠØµ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¬Ø§Ù†Ø¨ÙŠØ©</div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">ØªØ±ØªÙŠØ¨ ÙˆØ¥Ø¸Ù‡Ø§Ø± Ø£Ùˆ Ø¥Ø®ÙØ§Ø¡ Ø¹Ù†Ø§ØµØ± Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¬Ø§Ù†Ø¨ÙŠØ© Ù„ØªØ®ØµÙŠØµ Ø¨ÙŠØ¦Ø© Ø§Ù„Ø¹Ù…Ù„</div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" onclick="resetMenuToDefaults()">ðŸ”„ Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ</button>
            <button type="button" class="btn btn-primary" onclick="saveMenuCustomization()">ðŸ’¾ Ø­ÙØ¸ Ø§Ù„ØªØ±ØªÙŠØ¨</button>
          </div>
        </div>
        <div id="menuArea" style="margin-top:16px;"></div>
      </div>
    </div>

    ${isAdmin ? `
    <!-- Backups Panel -->
    <div class="tab-panel" data-panel="backups">
      <!-- Google Drive Cloud Card -->
      <div class="card" style="margin-bottom: 20px; border-top: 4px solid #4285F4;">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div class="card-title" style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:22px;">â˜ï¸</span> Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© ÙˆØ§Ù„Ø±ÙØ¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¥Ù„Ù‰ Google Drive
            </div>
            <div class="text-muted" style="font-size:13px; margin-top:2px;">
              Ø­Ù…Ø§ÙŠØ© Ø¨ÙŠØ§Ù†Ø§Øª Ù…ØªØ¬Ø±Ùƒ ÙˆØ³Ø¬Ù„Ø§Øª Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª Ù…Ù† Ø§Ù„Ø¶ÙŠØ§Ø¹ Ø¹Ø¨Ø± Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠØ© Ø§Ù„Ø¢Ù…Ù†Ø© ÙÙŠ Google Drive.
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" id="testGDriveBtn" onclick="testGDrive()">ðŸ§ª ÙØ­Øµ Ø§ØªØµØ§Ù„ Google Drive</button>
            <button type="button" class="btn btn-primary" onclick="saveSettings()">ðŸ’¾ Ø­ÙØ¸ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø³Ø­Ø§Ø¨Ø©</button>
          </div>
        </div>

        <div style="padding: 12px 0 4px 0;">
          <div class="form-group" style="background:var(--bg); padding:12px 16px; border-radius:8px; border:1px solid var(--border);">
            <label style="display:flex; align-items:center; gap:10px; cursor:pointer; margin:0; font-weight:600;">
              <input type="checkbox" data-setting="backup.gdrive_enabled" onchange="toggleGDriveFields()" style="width:20px; height:20px; accent-color:#4285F4;">
              <span>ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø±ÙØ¹ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¥Ù„Ù‰ Google Drive Ø¹Ù†Ø¯ ÙƒÙ„ Ø¹Ù…Ù„ÙŠØ© Ù†Ø³Ø® Ø§Ø­ØªÙŠØ§Ø·ÙŠ</span>
            </label>
          </div>

          <div id="gdriveConfigBox" style="display:none; margin-top:16px;">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" style="font-weight:600;">Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ù…Ø¹ Google Drive</label>
                <select class="form-control" data-setting="backup.gdrive_mode" onchange="toggleGDriveFields()">
                  <option value="WEBHOOK">ðŸŒ Ø¹Ø¨Ø± Ø±Ø§Ø¨Ø· Webhook Ø³Ø­Ø§Ø¨ÙŠ Ù…Ø¨Ø§Ø´Ø± (Google Apps Script - Ù„Ø§ ÙŠØªØ·Ù„Ø¨ Ø¨Ø±Ø§Ù…Ø¬ Ø¥Ø¶Ø§ÙÙŠØ©)</option>
                  <option value="FOLDER">ðŸ“ Ø¹Ø¨Ø± ØªØ·Ø¨ÙŠÙ‚ Google Drive Ù„Ù„ÙƒÙ…Ø¨ÙŠÙˆØªØ± (Ù…Ø¬Ù„Ø¯ Ø§Ù„Ù…Ø²Ø§Ù…Ù†Ø© Ø§Ù„Ù…Ø­Ù„ÙŠ G:\Drive)</option>
                </select>
              </div>
            </div>

            <!-- Webhook Mode Fields -->
            <div id="gdriveWebhookFields">
              <div class="form-group">
                <label class="form-label">Ø±Ø§Ø¨Ø· Webhook Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ (Google Apps Script Web App URL) *</label>
                <input class="form-control" data-setting="backup.gdrive_webhook_url" placeholder="https://script.google.com/macros/s/AKfycbx.../exec" style="direction:ltr; font-family:'Almarai';">
                <div class="text-muted" style="font-size:12px; margin-top:6px;">
                  Ø±Ø§Ø¨Ø· Ø¨Ø±Ù…Ø¬ÙŠ Ø¢Ù…Ù† ÙŠÙ†Ø´Ø¦ Ù…Ø¬Ù„Ø¯ <code>LibrairiePro_Backups</code> ÙÙŠ Ø­Ø³Ø§Ø¨ Google Drive ÙˆÙŠØ±ÙØ¹ Ø§Ù„Ù…Ù„ÙØ§Øª ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§.
                  <a href="#" onclick="toggleGDriveHelp(event)" style="color:var(--primary); font-weight:700; text-decoration:underline; margin-right:8px;">
                    ðŸ“– Ø§Ø¶ØºØ· Ù‡Ù†Ø§ Ù„Ø¹Ø±Ø¶ Ø®Ø·ÙˆØ§Øª Ø¥Ø¹Ø¯Ø§Ø¯ Ø§Ù„Ø±Ø§Ø¨Ø· ÙˆÙƒÙˆØ¯ Ø§Ù„Ø³ÙƒØ±Ø¨Øª Ø§Ù„Ø¬Ø§Ù‡Ø² (ÙÙŠ Ø¯Ù‚ÙŠÙ‚Ø© ÙˆØ§Ø­Ø¯Ø©)
                  </a>
                </div>
              </div>

              <!-- Collapsible Guide & Code -->
              <div id="gdriveScriptGuide" style="display:none; background:#0f172a; color:#e2e8f0; padding:16px; border-radius:8px; margin-top:10px; font-size:13px; line-height:1.7;">
                <div style="font-weight:700; color:#38bdf8; margin-bottom:8px; font-size:14px;">
                  ðŸš€ Ø®Ø·ÙˆØ§Øª Ø§Ù„Ø­ØµÙˆÙ„ Ø¹Ù„Ù‰ Ø±Ø§Ø¨Ø· Webhook Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ Ù…Ø¬Ø§Ù†Ø§Ù‹ ÙˆØ¨Ø³Ù‡ÙˆÙ„Ø©:
                </div>
                <ol style="margin:0 0 12px 20px; padding:0;">
                  <li>Ø§ÙØªØ­ Ù…ØªØµÙØ­Ùƒ ÙˆØªÙˆØ¬Ù‡ Ø¥Ù„Ù‰: <a href="https://script.google.com" target="_blank" style="color:#60a5fa; text-decoration:underline;">script.google.com</a> (Ù…Ø³Ø¬Ù„Ø§Ù‹ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¨Ø­Ø³Ø§Ø¨ Google Ø§Ù„Ø®Ø§Øµ Ø¨Ùƒ).</li>
                  <li>Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ <strong>Ù…Ø´Ø±ÙˆØ¹ Ø¬Ø¯ÙŠØ¯ (New Project)</strong>.</li>
                  <li>Ø§Ø­Ø°Ù Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù…ÙƒØªÙˆØ¨ Ù…Ø³Ø¨Ù‚Ø§Ù‹ØŒ ÙˆØ§Ù„ØµÙ‚ Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„ØªØ§Ù„ÙŠ ÙƒÙ…Ø§ Ù‡Ùˆ:</li>
                </ol>
                <pre style="background:#1e293b; color:#10b981; padding:12px; border-radius:6px; font-family:'Almarai'; font-size:12px; overflow-x:auto; direction:ltr; text-align:left;">function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.action === "ping") {
      return ContentService.createTextOutput(JSON.stringify({success:true, message:"Connected"}))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var folderName = data.folderName || "LibrairiePro_Backups";
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(folderName);
    var decoded = Utilities.base64Decode(data.fileContentBase64);
    var blob = Utilities.newBlob(decoded, "application/sql", data.fileName);
    var file = folder.createFile(blob);
    return ContentService.createTextOutput(JSON.stringify({success:true, fileId:file.getId()}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({success:false, error:err.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}</pre>
                <ol start="4" style="margin:8px 0 0 20px; padding:0;">
                  <li>Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø²Ø± <strong>Deploy (Ù†Ø´Ø±)</strong> ÙÙŠ Ø§Ù„Ø£Ø¹Ù„Ù‰ Ø«Ù… Ø§Ø®ØªØ± <strong>New deployment (Ù†Ø´Ø± Ø¬Ø¯ÙŠØ¯)</strong>.</li>
                  <li>Ø§Ø®ØªØ± Ù†ÙˆØ¹ Ø§Ù„Ù†Ø´Ø± Ø¨Ø§Ù„Ø¶ØºØ· Ø¹Ù„Ù‰ Ø£ÙŠÙ‚ÙˆÙ†Ø© Ø§Ù„ØªØ±Ø³: <strong>Web app</strong>.</li>
                  <li>ÙÙŠ Ø®Ø§Ù†Ø© <strong>Who has access (Ù…Ù† ÙŠÙ…ÙƒÙ†Ù‡ Ø§Ù„ÙˆØµÙˆÙ„)</strong> Ø§Ø®ØªØ±: <strong>Anyone (Ø£ÙŠ Ø´Ø®Øµ)</strong> Ø«Ù… Ø§Ø¶ØºØ· <strong>Deploy</strong>.</li>
                  <li>Ø§Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· Ø§Ù„Ù…Ø¹Ø·Ù‰ (Web app URL) ÙˆØ§Ù„ØµÙ‚Ù‡ ÙÙŠ Ø®Ø§Ù†Ø© Ø§Ù„Ø±Ø§Ø¨Ø· Ø£Ø¹Ù„Ø§Ù‡ØŒ Ø«Ù… Ø§Ø¶ØºØ· <strong>Ø­ÙØ¸ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø³Ø­Ø§Ø¨Ø©</strong> Ø«Ù… <strong>ÙØ­Øµ Ø§ØªØµØ§Ù„</strong>.</li>
                </ol>
              </div>
            </div>

            <!-- Local Folder Mode Fields -->
            <div id="gdriveFolderFields" style="display:none;">
              <div class="form-group">
                <label class="form-label">Ù…Ø³Ø§Ø± Ù…Ø¬Ù„Ø¯ Google Drive Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø² *</label>
                <input class="form-control" data-setting="backup.gdrive_folder_path" placeholder="Ù…Ø«Ø§Ù„: G:\\My Drive\\LibrairiePro_Backups" style="direction:ltr; font-family:'Almarai';">
                <div class="text-muted" style="font-size:12px; margin-top:4px;">
                  Ø¥Ø°Ø§ ÙƒØ§Ù† Ø¨Ø±Ù†Ø§Ù…Ø¬ <strong>Google Drive for Desktop</strong> Ù…Ø«Ø¨ØªÙ‹Ø§ Ø¹Ù„Ù‰ Ù‡Ø°Ø§ Ø§Ù„Ø­Ø§Ø³ÙˆØ¨ØŒ Ø£Ø¯Ø®Ù„ Ù…Ø³Ø§Ø± Ø§Ù„Ù…Ø¬Ù„Ø¯ Ù„ÙŠØªÙ… Ù†Ø³Ø® Ø§Ù„Ù…Ù„ÙØ§Øª Ø¥Ù„ÙŠÙ‡ ØªÙ„Ù‚Ø§Ø¦ÙŠØ§Ù‹ Ø­ÙŠØ« ÙŠØªÙƒÙÙ„ Ø¯Ø±Ø§ÙŠÙ Ø¨Ù…Ø²Ø§Ù…Ù†ØªÙ‡Ø§.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Backup History Card -->
      <div class="card">
        <div class="card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div class="card-title">Ø³Ø¬Ù„ Ø§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠØ©</div>
            <div class="text-muted" style="font-size:13px;">ØªØ®Ø²ÙŠÙ† Ù…Ø­Ù„ÙŠ ÙÙŠ Ù…Ø¬Ù„Ø¯ <code>backups/</code> Ø¨ØµÙŠØºØ© <code>.sql</code> Ù…Ø¹ Ø¥Ù…ÙƒØ§Ù†ÙŠØ© Ø§Ù„Ø±ÙØ¹ Ø§Ù„Ø³Ø­Ø§Ø¨ÙŠ.</div>
          </div>
          <button class="btn btn-primary" id="createBackupBtn">+ Ø¥Ù†Ø´Ø§Ø¡ Ù†Ø³Ø®Ø© Ø§Ø­ØªÙŠØ§Ø·ÙŠØ© Ø§Ù„Ø¢Ù†</button>
        </div>
        <div id="backupsArea" style="margin-top:16px;"></div>
      </div>
    </div>
    ` : ""}

    <!-- Licenses Panel removed from settings UI -->

    <div id="licenseModal" class="modal-backdrop hidden">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">ØªØ±Ø®ÙŠØµ Ø¬Ø¯ÙŠØ¯</div>
          <button class="modal-close" onclick="closeLicenseModal()">Ã—</button>
        </div>
        <form id="licenseForm" onsubmit="submitLicense(event)">
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group"><label class="form-label">Ø§Ø³Ù… Ø§Ù„Ø¹Ù…ÙŠÙ„</label><input class="form-control" id="formCustomerName"></div>
              <div class="form-group"><label class="form-label">Ø§Ù„Ø´Ø±ÙƒØ©</label><input class="form-control" id="formCompanyName"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Ø§Ù„Ù‡Ø§ØªÙ</label><input class="form-control" id="formCustomerPhone"></div>
              <div class="form-group"><label class="form-label">Ø§Ù„Ø¨Ø±ÙŠØ¯</label><input class="form-control" id="formCustomerEmail" type="email"></div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø¨Ø§Ù‚Ø©</label>
                <select class="form-control" id="formPlan">
                  <option value="BASIC">BASIC</option>
                  <option value="PRO">PRO</option>
                  <option value="PREMIUM">PREMIUM</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">Ø¹Ø¯Ø¯ Ø§Ù„Ø£Ø¬Ù‡Ø²Ø©</label><input class="form-control" id="formMaxDevices" type="number" value="1"></div>
            </div>
            <div class="form-group"><label class="form-label">Ù…Ù„Ø§Ø­Ø¸Ø§Øª</label><textarea class="form-control" id="formNotes" rows="2"></textarea></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closeLicenseModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary">Ø¥Ù†Ø´Ø§Ø¡</button>
          </div>
        </form>
      </div>
    </div>

    <div id="keyModal" class="modal-backdrop hidden">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Ù…ÙØªØ§Ø­ Ø§Ù„ØªØ±Ø®ÙŠØµ</div>
          <button class="modal-close" onclick="closeKeyModal()">Ã—</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-success"><strong>Ø§Ø­ÙØ¸ Ù‡Ø°Ø§ Ø§Ù„Ù…ÙØªØ§Ø­!</strong></div>
          <div style="background:#0f172a; color:#10b981; padding:16px; border-radius:8px; font-family:'Almarai'; font-size:16px; text-align:center; word-break:break-all;" id="keyValue"></div>
        </div>
    <!-- Commercial Register Edit/Create Modal -->
    <div id="commercialRegisterModal" class="modal-backdrop hidden" style="z-index: 10000;">
      <div class="modal" style="max-width: 680px;">
        <div class="modal-header">
          <div class="modal-title" id="regModalTitle">ØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</div>
          <button class="modal-close" onclick="closeRegisterModal()">Ã—</button>
        </div>
        <form id="commercialRegisterForm" onsubmit="submitRegisterModal(event)">
          <input type="hidden" id="regFormId">
          <div class="modal-body" style="padding: 16px 20px; max-height: 75vh; overflow-y: auto;">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø±Ù…Ø² Ø§Ù„Ø³Ø¬Ù„ (Code) *</label>
                <input class="form-control font-mono" id="regFormCode" placeholder="CR-01" required>
              </div>
              <div class="form-group">
                <label class="form-label">Ø¨Ø§Ø¯Ø¦Ø© Ø§Ù„ÙÙˆØ§ØªÙŠØ± (Invoice Prefix) *</label>
                <input class="form-control font-mono" id="regFormPrefix" placeholder="R1" required maxlength="10">
                <small class="text-muted">Ù…Ø«Ø§Ù„: R1 Ù„ÙŠØµØ¨Ø­ Ø±Ù‚Ù… Ø§Ù„ÙØ§ØªÙˆØ±Ø©: R1-FV-2026-0001</small>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ø±Ø³Ù…ÙŠ (FR) *</label>
                <input class="form-control" id="regFormTradeName" required placeholder="Ex: Librairie Papeterie Centrale">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø§Ø³Ù… Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© (AR)</label>
                <input class="form-control" id="regFormTradeNameAr" placeholder="Ù…Ø«Ø§Ù„: Ù…ÙƒØªØ¨Ø© Ø§Ù„Ù†ÙˆØ± Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© ÙˆØ§Ù„Ù†Ø´Ø±">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ (RC) *</label>
                <input class="form-control font-mono" id="regFormRc" required placeholder="00/00-0000000A00">
              </div>
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ (NIF) *</label>
                <input class="form-control font-mono" id="regFormNif" required placeholder="000000000000000">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø¥Ø­ØµØ§Ø¦ÙŠ (NIS)</label>
                <input class="form-control font-mono" id="regFormNis" placeholder="000000000000000">
              </div>
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„Ù…Ø§Ø¯Ø© Ø§Ù„Ø¶Ø±ÙŠØ¨ÙŠØ© (AI)</label>
                <input class="form-control font-mono" id="regFormAi" placeholder="00000000000">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø¬Ø¨Ø§Ø¦ÙŠ (Tax Regime)</label>
                <select class="form-control" id="regFormTaxRegime">
                  <option value="IFU">IFU - Ø§Ù„Ø¶Ø±ÙŠØ¨Ø© Ø§Ù„Ø¬Ø²Ø§ÙÙŠØ© Ø§Ù„ÙˆØ­ÙŠØ¯Ø©</option>
                  <option value="REEL">RÃ‰EL - Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø­Ù‚ÙŠÙ‚ÙŠ</option>
                  <option value="SIMPLIFIE">SIMPLIFIÃ‰ - Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ù…Ø¨Ø³Ø·</option>
                  <option value="AUTO_ENTREPRENEUR">Ù…Ù‚Ø§ÙˆÙ„ Ø°Ø§ØªÙŠ</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Ù†Ø³Ø¨Ø© Ø§Ù„Ø±Ø³Ù… (TVA %) Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©</label>
                <input type="number" step="0.5" min="0" max="100" class="form-control" id="regFormDefaultTva" value="19.0">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø¬ØºØ±Ø§ÙÙŠ Ø§Ù„ÙƒØ§Ù…Ù„</label>
              <input class="form-control" id="regFormAddress" placeholder="Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©ØŒ Ø§Ù„Ø´Ø§Ø±Ø¹ØŒ Ø§Ù„ÙˆÙ„Ø§ÙŠØ©">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø±Ù‚Ù… Ø§Ù„Ù‡Ø§ØªÙ</label>
                <input class="form-control" id="regFormPhone" placeholder="00213...">
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ</label>
                <input class="form-control" id="regFormEmail" type="email" placeholder="contact@...">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ù‚Ø§Ù„Ø¨ Ø§Ù„ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ù…Ø®ØµØµ Ù„Ù‡Ø°Ø§ Ø§Ù„Ø³Ø¬Ù„</label>
                <select class="form-control" id="regFormDefaultTemplateId">
                  <option value="">â€” Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¹Ø§Ù… Ù„Ù„Ù†Ø¸Ø§Ù… â€”</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ø¨Ù†ÙƒÙŠ / Ø§Ù„Ø¨Ø±ÙŠØ¯ÙŠ (RIB / CCP)</label>
                <input class="form-control font-mono" id="regFormBankDetails" placeholder="CCP: 000000 ClÃ© 00 / BNA: ...">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø·Ø§Ø¨Ø¹Ø© Ø§Ù„Ø¥ÙŠØµØ§Ù„Ø§Øª Ø§Ù„Ø­Ø±Ø§Ø±ÙŠØ© Ø§Ù„Ù…Ø¹ÙŠÙ†Ø©</label>
                <input class="form-control" id="regFormThermalPrinter" placeholder="Ù…Ø«Ø§Ù„: POS-80C Ø£Ùˆ Default">
              </div>
              <div class="form-group">
                <label class="form-label">Ø·Ø§Ø¨Ø¹Ø© Ø§Ù„Ù…Ø³ØªÙ†Ø¯Ø§Øª Ø§Ù„Ø±Ø³Ù…ÙŠØ© A4 Ø§Ù„Ù…Ø¹ÙŠÙ†Ø©</label>
                <input class="form-control" id="regFormA4Printer" placeholder="Ù…Ø«Ø§Ù„: HP LaserJet Pro Ø£Ùˆ Default">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Ø±Ø§Ø¨Ø· Ø´Ø¹Ø§Ø± Ø§Ù„Ù…Ø¤Ø³Ø³Ø© (PNG Ø´ÙØ§Ù)</label>
                <input class="form-control" id="regFormLogoUrl" placeholder="/assets/img/logo-transparent.png">
              </div>
              <div class="form-group">
                <label class="form-label">Ø±Ø§Ø¨Ø· Ø®ØªÙ… ÙˆØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ù…Ø¤Ø³Ø³Ø© (PNG Ø´ÙØ§Ù)</label>
                <input class="form-control" id="regFormStampUrl" placeholder="/assets/img/cachet.png">
              </div>
            </div>

            <div class="form-group" style="background:#f1f5f9; padding:10px 14px; border-radius:6px; margin-top:8px;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0;">
                <input type="checkbox" id="regFormIsActive" checked style="width:18px; height:18px;">
                <span style="font-weight:700;">Ø³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ù†Ø´Ø· ÙˆØ¬Ø§Ù‡Ø² Ù„Ù„Ø¹Ù…Ù„ÙŠØ§Øª ÙˆØ§Ù„ÙÙˆØ§ØªÙŠØ±</span>
              </label>
            </div>
          </div>
          <div class="modal-footer" style="display:flex; justify-content:space-between;">
            <button type="button" class="btn btn-outline" onclick="closeRegisterModal()">Ø¥Ù„ØºØ§Ø¡</button>
            <button type="submit" class="btn btn-primary" id="regFormSubmitBtn">ðŸ’¾ Ø­ÙØ¸ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Template JSON Import Modal -->
    <div id="templateImportModal" class="modal-backdrop hidden" style="z-index: 10000;">
      <div class="modal" style="max-width: 540px;">
        <div class="modal-header">
          <div class="modal-title">ðŸ“¥ Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ù‚Ø§Ù„Ø¨ ÙÙˆØ§ØªÙŠØ± Ø¨ØµÙŠØºØ© JSON</div>
          <button class="modal-close" onclick="closeImportTemplateModal()">Ã—</button>
        </div>
        <div class="modal-body" style="padding: 16px 20px;">
          <p style="font-size:13px; color:var(--text-muted); line-height:1.6; margin-bottom:12px;">
            Ø§Ù„ØµÙ‚ ÙƒÙˆØ¯ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø¨ØªÙ†Ø³ÙŠÙ‚ JSONØŒ Ø£Ùˆ Ø§Ø®ØªØ± Ù…Ù„Ù <code>.json</code> Ù…Ø­ÙÙˆØ¸ Ù…Ø³Ø¨Ù‚Ø§Ù‹ Ù„Ø§Ø³ØªÙŠØ±Ø§Ø¯Ù‡ ÙˆØªÙØ¹ÙŠÙ„Ù‡ ÙÙˆØ±ÙŠØ§Ù‹.
          </p>
          <div class="form-group">
            <label class="form-label">Ø§Ø®ØªÙŠØ§Ø± Ù…Ù„Ù JSON Ù…Ù† Ø¬Ù‡Ø§Ø²Ùƒ:</label>
            <input type="file" id="templateImportFileInput" accept=".json" class="form-control" onchange="handleTemplateFileSelect(event)">
          </div>
          <div class="form-group">
            <label class="form-label">Ø£Ùˆ Ø§Ù„ØµÙ‚ Ù…Ø­ØªÙˆÙ‰ JSON Ù‡Ù†Ø§ Ù…Ø¨Ø§Ø´Ø±Ø©:</label>
            <textarea class="form-control font-mono" id="templateImportJsonText" rows="9" placeholder='{"name":"Ù‚Ø§Ù„Ø¨ Ù…Ø®ØµØµ","paperSize":"A4",...}'></textarea>
          </div>
        </div>
        <div class="modal-footer" style="display:flex; justify-content:space-between; gap:8px;">
          <button type="button" class="btn btn-outline" onclick="closeImportTemplateModal()">Ø¥Ù„ØºØ§Ø¡</button>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" onclick="applyJsonToCurrentCustomizer()" title="ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù€ JSON Ù…Ø¨Ø§Ø´Ø±Ø© Ø¹Ù„Ù‰ Ø§Ù„Ù…ØµÙ…Ù… Ø§Ù„Ø­Ø§Ù„ÙŠ ÙˆØ§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø© Ø§Ù„Ø­ÙŠØ©">âš¡ ØªØ·Ø¨ÙŠÙ‚ ÙÙˆØ±ÙŠ ÙÙŠ Ø§Ù„Ù…ØµÙ…Ù…</button>
            <button type="button" class="btn btn-primary" onclick="submitImportTemplateJson()">âœ“ Ø§Ø³ØªÙŠØ±Ø§Ø¯ ÙˆØ­ÙØ¸ Ø§Ù„Ù‚Ø§Ù„Ø¨</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll(".tab").forEach(t =>
    t.addEventListener("click", () => switchTab(t.dataset.tab)));

  const createBtn = document.getElementById("createBackupBtn");
  if (createBtn) createBtn.addEventListener("click", createBackup);

  if (canManageSettings) {
    await loadSettings();
  }
  switchTab(activeTab);

  window.addEventListener("hashchange", () => {
    const h = (window.location.hash || "").replace("#", "");
    if (h) switchTab(h);
  });
});

// ===== Barcode Scanner Functions =====

function toggleBarcodeConnDetails() {
  const type = document.getElementById("barcodeConnType") ? document.getElementById("barcodeConnType").value : "USB";
  const usb = document.getElementById("usbHelpBox");
  const bt = document.getElementById("btHelpBox");
  const wifi = document.getElementById("wifiHelpBox");
  if (usb) usb.style.display = (type === "USB") ? "block" : "none";
  if (bt) bt.style.display = (type === "BLUETOOTH") ? "block" : "none";
  if (wifi) wifi.style.display = (type === "WIFI") ? "block" : "none";
}

function initBarcodeTab() {
  toggleBarcodeConnDetails();

  // Show host LAN URL for WiFi scanning
  const wifiIp = document.getElementById("wifiLocalIpDisplay");
  if (wifiIp) {
    const loc = window.location;
    wifiIp.textContent = `${loc.protocol}//${loc.hostname}:${loc.port || '8081'}/pos.html`;
  }

  // Render programming barcodes via JsBarcode
  try {
    if (typeof JsBarcode === "function") {
      JsBarcode("#cfgBarcodeEnter", "SET_SUFFIX_CR", { format: "CODE128", width: 2, height: 60, displayValue: false });
      JsBarcode("#cfgBarcodeReset", "FACTORY_RESET", { format: "CODE128", width: 2, height: 60, displayValue: false });
      JsBarcode("#cfgBarcodeBeep", "BEEPER_ON", { format: "CODE128", width: 2, height: 60, displayValue: false });
      JsBarcode("#cfgBarcodeBt", "BT_HID_PAIR", { format: "CODE128", width: 2, height: 60, displayValue: false });
    }
  } catch (err) {
    console.warn("JsBarcode init error:", err);
  }

  // Setup live diagnostic test input
  const testInput = document.getElementById("barcodeTestInput");
  if (testInput && !testInput.dataset.bound) {
    testInput.dataset.bound = "true";
    let lastKeyTime = Date.now();
    let charTimes = [];

    testInput.addEventListener("keydown", (e) => {
      const now = Date.now();
      charTimes.push(now - lastKeyTime);
      lastKeyTime = now;

      if (e.key === "Enter") {
        e.preventDefault();
        const code = testInput.value.trim();
        if (code) {
          handleBarcodeTestScan(code, true, charTimes);
        }
        charTimes = [];
      }
    });

    testInput.addEventListener("change", () => {
      const code = testInput.value.trim();
      if (code) {
        handleBarcodeTestScan(code, false, charTimes);
      }
      charTimes = [];
    });
  }
}

function playScannerBeep() {
  const soundEnabled = document.getElementById("barcodeSoundCheck") ? document.getElementById("barcodeSoundCheck").checked : true;
  if (!soundEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1760, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (ignored) {}
}

async function handleBarcodeTestScan(code, hasEnter, times) {
  playScannerBeep();
  const box = document.getElementById("barcodeTestResult");
  if (!box) return;

  const avgSpeed = times.length > 1 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const isHardwareScanner = avgSpeed < 50;

  box.style.display = "block";
  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <div style="font-size:12px; color:var(--text-muted);">Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù…Ù‚Ø±ÙˆØ¡:</div>
        <div style="font-size:22px; font-weight:800; font-family:'Almarai'; color:#0f172a; letter-spacing:1px;">${escapeHtml(code)}</div>
      </div>
      <div style="display:flex; gap:8px;">
        <span class="badge ${isHardwareScanner ? 'badge-success' : 'badge-muted'}" style="font-size:12px;">
          ${isHardwareScanner ? 'âš¡ Ø³Ø±Ø¹Ø© Ù…Ø³Ø­ Ø¶ÙˆØ¦ÙŠ Ø¹Ø§Ù„ÙŠØ© (Hardware Scanner)' : 'âŒ¨ï¸ Ø¥Ø¯Ø®Ø§Ù„ ÙŠØ¯ÙˆÙŠ'}
        </span>
        <span class="badge badge-info" style="font-size:12px;">
          ${hasEnter ? 'â†µ Ù…ÙØªØ§Ø­ Enter Ù…ØªÙˆÙØ±' : 'Ø¨Ø¯ÙˆÙ† Enter'}
        </span>
        <span class="badge badge-muted" style="font-size:12px;">Ø·ÙˆÙ„ Ø§Ù„ÙƒÙˆØ¯: ${code.length} Ø±Ù‚Ù…</span>
      </div>
    </div>
    <div id="barcodeProductLookup" style="margin-top:12px; padding-top:10px; border-top:1px dashed var(--border);">
      <span class="text-muted" style="font-size:12px;">ðŸ” Ø¬Ø§Ø±ÙŠ ÙØ­Øµ Ø§Ù„Ù…Ù†ØªØ¬ ÙÙŠ Ù‚Ø§Ø¹Ø¯Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª...</span>
    </div>
  `;

  // Look up product in catalog
  try {
    const res = await Api.get("/api/products?q=" + encodeURIComponent(code));
    const list = res.content || [];
    const matched = list.find(p => (p.barcode === code || p.sku === code));
    const lookupEl = document.getElementById("barcodeProductLookup");
    if (!lookupEl) return;

    if (matched) {
      lookupEl.innerHTML = `
        <div style="background:#ecfdf5; border:1px solid #10b98140; padding:12px; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:700; color:#065f46; font-size:15px;">âœ… ØªÙ… Ø§Ù„ØªØ¹Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ù…Ù†ØªØ¬: ${escapeHtml(matched.name)} ${matched.nameAr ? '(' + escapeHtml(matched.nameAr) + ')' : ''}</div>
            <div style="font-size:12px; color:#047857; margin-top:2px;">
              SKU: <code>${escapeHtml(matched.sku)}</code> | Ø§Ù„ÙØ¦Ø©: ${escapeHtml(matched.categoryName || 'â€”')} | Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø§Ù„Ø­Ø§Ù„ÙŠ: ${matched.currentStock}
            </div>
          </div>
          <div style="font-size:18px; font-weight:800; color:#059669;">
            ${formatNumber(matched.salePrice)} DA
          </div>
        </div>
      `;
    } else {
      lookupEl.innerHTML = `
        <div style="background:#fffbeb; border:1px solid #f59e0b40; padding:10px; border-radius:6px; font-size:13px; color:#b45309;">
          âš ï¸ Ø§Ù„Ù‚Ø§Ø±Ø¦ ÙŠØ¹Ù…Ù„ Ø¨Ø´ÙƒÙ„ Ø³Ù„ÙŠÙ… ØªÙ…Ø§Ù…Ø§Ù‹! Ø§Ù„ÙƒÙˆØ¯ Ø§Ù„Ù…Ù‚Ø±ÙˆØ¡ (${escapeHtml(code)}) ØºÙŠØ± Ù…Ø³Ø¬Ù„ Ø­Ø§Ù„ÙŠØ§Ù‹ Ù„Ø£ÙŠ Ù…Ù†ØªØ¬. ÙŠÙ…ÙƒÙ†Ùƒ Ø±Ø¨Ø·Ù‡ Ø¨Ø£ÙŠ Ù…Ù†ØªØ¬ ÙÙŠ ØµÙØ­Ø© Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª.
        </div>
      `;
    }
  } catch (err) {
    console.warn("Lookup failed:", err);
  }
}

function clearBarcodeTest() {
  const input = document.getElementById("barcodeTestInput");
  if (input) {
    input.value = "";
    input.focus();
  }
  const box = document.getElementById("barcodeTestResult");
  if (box) box.style.display = "none";
}

// ==========================================
// 1. Categories Management
// ==========================================
let CATEGORIES_DATA = [];
let CATEGORY_EDIT_ID = null;

async function loadCategories() {
  const container = document.getElementById("categoriesTableArea");
  if (!container) return;
  try {
    CATEGORIES_DATA = await Api.get("/api/categories") || [];
    renderCategoriesTable(CATEGORIES_DATA);
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£: ${escapeHtml(err.message)}</div>`;
  }
}

function filterCategoriesTable(query) {
  const q = (query || "").toLowerCase().trim();
  if (!q) {
    renderCategoriesTable(CATEGORIES_DATA);
    return;
  }
  const filtered = CATEGORIES_DATA.filter(c =>
    (c.name && c.name.toLowerCase().includes(q)) ||
    (c.nameAr && c.nameAr.toLowerCase().includes(q)) ||
    (c.code && c.code.toLowerCase().includes(q))
  );
  renderCategoriesTable(filtered);
}

function renderCategoriesTable(list) {
  const container = document.getElementById("categoriesTableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state">
          <h3>Ù„Ø§ ØªÙˆØ¬Ø¯ ÙØ¦Ø§Øª</h3>
          <p>Ø§Ø¨Ø¯Ø£ Ø¨Ø¥Ø¶Ø§ÙØ© ÙØ¦Ø© Ø¬Ø¯ÙŠØ¯Ø©.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(c => `
    <tr>
      <td>${c.id}</td>
      <td><span class="badge badge-muted">${c.code || "â€”"}</span></td>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td>${escapeHtml(c.nameAr || "â€”")}</td>
      <td>${escapeHtml(c.parentName || "â€”")}</td>
      <td>${c.sortOrder ?? 0}</td>
      <td>${c.active
            ? '<span class="badge badge-success">Ù†Ø´Ø·</span>'
            : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
      <td>
        <button class="btn btn-outline" onclick="openEditCategoryModal(${c.id})">ØªØ¹Ø¯ÙŠÙ„</button>
        <button class="btn btn-danger" onclick="deleteCategory(${c.id})">Ø­Ø°Ù</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Ø§Ù„Ø±Ù…Ø²</th>
            <th>Ø§Ù„Ø§Ø³Ù… (EN)</th>
            <th>Ø§Ù„Ø§Ø³Ù… (AR)</th>
            <th>Ø§Ù„ÙØ¦Ø© Ø§Ù„Ø£Ø¨</th>
            <th>Ø§Ù„ØªØ±ØªÙŠØ¨</th>
            <th>Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function fillCatParentDropdown(selectedId, currentCatId) {
  const sel = document.getElementById("catFormParent");
  if (!sel) return;
  sel.innerHTML = `<option value="">â€” Ø¨Ø¯ÙˆÙ† Ø£Ø¨ â€”</option>` +
    CATEGORIES_DATA
      .filter(c => c.id !== currentCatId)
      .map(c => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>
                   ${escapeHtml(c.name || c.nameAr)}
                 </option>`)
      .join("");
}

function openCreateCategoryModal() {
  CATEGORY_EDIT_ID = null;
  document.getElementById("catModalTitle").textContent = "ÙØ¦Ø© Ø¬Ø¯ÙŠØ¯Ø©";
  document.getElementById("catFormName").value = "";
  document.getElementById("catFormNameAr").value = "";
  document.getElementById("catFormCode").value = "";
  document.getElementById("catFormDesc").value = "";
  document.getElementById("catFormSort").value = "0";
  document.getElementById("catFormActive").checked = true;
  fillCatParentDropdown(null, null);
  document.getElementById("categoryModal").classList.remove("hidden");
}

function openEditCategoryModal(id) {
  const c = CATEGORIES_DATA.find(x => x.id === id);
  if (!c) return;
  CATEGORY_EDIT_ID = id;
  document.getElementById("catModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ ÙØ¦Ø© #" + id;
  document.getElementById("catFormName").value = c.name || "";
  document.getElementById("catFormNameAr").value = c.nameAr || "";
  document.getElementById("catFormCode").value = c.code || "";
  document.getElementById("catFormDesc").value = c.description || "";
  document.getElementById("catFormSort").value = c.sortOrder ?? 0;
  document.getElementById("catFormActive").checked = !!c.active;
  fillCatParentDropdown(c.parentId, id);
  document.getElementById("categoryModal").classList.remove("hidden");
}

function closeCategoryModal() {
  document.getElementById("categoryModal").classList.add("hidden");
}

async function submitCategoryForm(e) {
  e.preventDefault();
  const parentVal = document.getElementById("catFormParent").value;
  const payload = {
    name:        document.getElementById("catFormName").value.trim(),
    nameAr:      document.getElementById("catFormNameAr").value.trim() || null,
    code:        document.getElementById("catFormCode").value.trim() || null,
    description: document.getElementById("catFormDesc").value.trim() || null,
    sortOrder:   Number(document.getElementById("catFormSort").value) || 0,
    active:      document.getElementById("catFormActive").checked,
    parentId:    parentVal ? Number(parentVal) : null
  };

  try {
    if (CATEGORY_EDIT_ID) {
      await Api.put("/api/categories/" + CATEGORY_EDIT_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„ÙØ¦Ø©", "success");
    } else {
      await Api.post("/api/categories", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„ÙØ¦Ø©", "success");
    }
    closeCategoryModal();
    await loadCategories();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteCategory(id) {
  const c = CATEGORIES_DATA.find(x => x.id === id);
  if (!c) return;
  if (!confirm(`Ù‡Ù„ ØªØ±ÙŠØ¯ Ø­Ø°Ù Ø§Ù„ÙØ¦Ø© "${c.name}"ØŸ`)) return;
  try {
    await Api.del("/api/categories/" + id);
    toast("ØªÙ… Ø§Ù„Ø­Ø°Ù", "success");
    await loadCategories();
  } catch (err) {
    toast("ØªØ¹Ø°Ù‘Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

// ==========================================
// 2. Units Management
// ==========================================
let UNITS_DATA = [];
let UNIT_EDIT_ID = null;

const UNIT_TYPES_LIST = [
  { value: "COUNT",  label: "Ø¹Ø¯Ø¯" },
  { value: "WEIGHT", label: "ÙˆØ²Ù†" },
  { value: "VOLUME", label: "Ø­Ø¬Ù…" },
  { value: "LENGTH", label: "Ø·ÙˆÙ„" }
];

function unitTypeLabelStr(v) {
  const t = UNIT_TYPES_LIST.find(x => x.value === v);
  return t ? t.label : v;
}

function fillUnitTypeDropdown(selected) {
  const sel = document.getElementById("unitFormType");
  if (!sel) return;
  sel.innerHTML = UNIT_TYPES_LIST.map(t =>
    `<option value="${t.value}" ${t.value === selected ? "selected" : ""}>${t.label}</option>`
  ).join("");
}

async function loadUnits() {
  const container = document.getElementById("unitsTableArea");
  if (!container) return;
  try {
    UNITS_DATA = await Api.get("/api/units") || [];
    renderUnitsTable(UNITS_DATA);
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£: ${escapeHtml(err.message)}</div>`;
  }
}

function filterUnitsTable(query) {
  const q = (query || "").toLowerCase().trim();
  if (!q) {
    renderUnitsTable(UNITS_DATA);
    return;
  }
  const filtered = UNITS_DATA.filter(u =>
    (u.name && u.name.toLowerCase().includes(q)) ||
    (u.nameAr && u.nameAr.toLowerCase().includes(q)) ||
    (u.code && u.code.toLowerCase().includes(q)) ||
    (u.symbol && u.symbol.toLowerCase().includes(q))
  );
  renderUnitsTable(filtered);
}

function renderUnitsTable(list) {
  const container = document.getElementById("unitsTableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ ÙˆØ­Ø¯Ø§Øª</h3></div></div>`;
    return;
  }

  const rows = list.map(u => `
    <tr>
      <td>${u.id}</td>
      <td><span class="badge badge-muted">${u.code}</span></td>
      <td><strong>${escapeHtml(u.name)}</strong></td>
      <td>${escapeHtml(u.nameAr || "â€”")}</td>
      <td>${escapeHtml(u.symbol || "â€”")}</td>
      <td>${unitTypeLabelStr(u.type)}</td>
      <td>${u.allowDecimals ? "Ù†Ø¹Ù…" : "Ù„Ø§"}</td>
      <td>${u.sortOrder ?? 0}</td>
      <td>${u.active
            ? '<span class="badge badge-success">Ù†Ø´Ø·</span>'
            : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
      <td>
        <button class="btn btn-outline" onclick="openEditUnitModal(${u.id})">ØªØ¹Ø¯ÙŠÙ„</button>
        <button class="btn btn-danger" onclick="deleteUnit(${u.id})">Ø­Ø°Ù</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th><th>Ø§Ù„Ø±Ù…Ø²</th><th>Ø§Ù„Ø§Ø³Ù… (EN)</th><th>Ø§Ù„Ø§Ø³Ù… (AR)</th>
            <th>Ø§Ù„Ø±Ù…Ø² Ø§Ù„Ù…Ø®ØªØµØ±</th><th>Ø§Ù„Ù†ÙˆØ¹</th><th>ÙƒØ³ÙˆØ± Ø¹Ø´Ø±ÙŠØ©</th>
            <th>Ø§Ù„ØªØ±ØªÙŠØ¨</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function openCreateUnitModal() {
  UNIT_EDIT_ID = null;
  document.getElementById("unitModalTitle").textContent = "ÙˆØ­Ø¯Ø© Ø¬Ø¯ÙŠØ¯Ø©";
  document.getElementById("unitFormName").value = "";
  document.getElementById("unitFormNameAr").value = "";
  document.getElementById("unitFormCode").value = "";
  document.getElementById("unitFormSymbol").value = "";
  document.getElementById("unitFormSort").value = "0";
  document.getElementById("unitFormDecimals").checked = false;
  document.getElementById("unitFormActive").checked = true;
  fillUnitTypeDropdown("COUNT");
  document.getElementById("unitModal").classList.remove("hidden");
}

function openEditUnitModal(id) {
  const u = UNITS_DATA.find(x => x.id === id);
  if (!u) return;
  UNIT_EDIT_ID = id;
  document.getElementById("unitModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ ÙˆØ­Ø¯Ø© #" + id;
  document.getElementById("unitFormName").value = u.name || "";
  document.getElementById("unitFormNameAr").value = u.nameAr || "";
  document.getElementById("unitFormCode").value = u.code || "";
  document.getElementById("unitFormSymbol").value = u.symbol || "";
  document.getElementById("unitFormSort").value = u.sortOrder ?? 0;
  document.getElementById("unitFormDecimals").checked = !!u.allowDecimals;
  document.getElementById("unitFormActive").checked = !!u.active;
  fillUnitTypeDropdown(u.type || "COUNT");
  document.getElementById("unitModal").classList.remove("hidden");
}

function closeUnitModal() {
  document.getElementById("unitModal").classList.add("hidden");
}

async function submitUnitForm(e) {
  e.preventDefault();
  const payload = {
    name:          document.getElementById("unitFormName").value.trim(),
    nameAr:        document.getElementById("unitFormNameAr").value.trim() || null,
    code:          document.getElementById("unitFormCode").value.trim(),
    symbol:        document.getElementById("unitFormSymbol").value.trim() || null,
    type:          document.getElementById("unitFormType").value,
    allowDecimals: document.getElementById("unitFormDecimals").checked,
    sortOrder:     Number(document.getElementById("unitFormSort").value) || 0,
    active:        document.getElementById("unitFormActive").checked
  };

  try {
    if (UNIT_EDIT_ID) {
      await Api.put("/api/units/" + UNIT_EDIT_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„ÙˆØ­Ø¯Ø©", "success");
    } else {
      await Api.post("/api/units", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„ÙˆØ­Ø¯Ø©", "success");
    }
    closeUnitModal();
    await loadUnits();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteUnit(id) {
  const u = UNITS_DATA.find(x => x.id === id);
  if (!u) return;
  if (!confirm(`Ù‡Ù„ ØªØ±ÙŠØ¯ Ø­Ø°Ù Ø§Ù„ÙˆØ­Ø¯Ø© "${u.name}"ØŸ`)) return;
  try {
    await Api.del("/api/units/" + id);
    toast("ØªÙ… Ø§Ù„Ø­Ø°Ù", "success");
    await loadUnits();
  } catch (err) {
    toast("ØªØ¹Ø°Ù‘Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

// ==========================================
// 3. Brands Management
// ==========================================
let BRANDS_DATA = [];
let BRAND_EDIT_ID = null;

async function loadBrands() {
  const container = document.getElementById("brandsTableArea");
  if (!container) return;
  try {
    BRANDS_DATA = await Api.get("/api/brands") || [];
    renderBrandsTable(BRANDS_DATA);
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£: ${escapeHtml(err.message)}</div>`;
  }
}

function filterBrandsTable(query) {
  const q = (query || "").toLowerCase().trim();
  if (!q) {
    renderBrandsTable(BRANDS_DATA);
    return;
  }
  const filtered = BRANDS_DATA.filter(b =>
    (b.name && b.name.toLowerCase().includes(q)) ||
    (b.nameAr && b.nameAr.toLowerCase().includes(q)) ||
    (b.code && b.code.toLowerCase().includes(q)) ||
    (b.country && b.country.toLowerCase().includes(q))
  );
  renderBrandsTable(filtered);
}

function renderBrandsTable(list) {
  const container = document.getElementById("brandsTableArea");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù„Ø§Ù…Ø§Øª ØªØ¬Ø§Ø±ÙŠØ©</h3></div></div>`;
    return;
  }

  const rows = list.map(b => `
    <tr>
      <td>${b.id}</td>
      <td><span class="badge badge-muted">${b.code || "â€”"}</span></td>
      <td><strong>${escapeHtml(b.name)}</strong></td>
      <td>${escapeHtml(b.nameAr || "â€”")}</td>
      <td>${escapeHtml(b.country || "â€”")}</td>
      <td>${b.active
            ? '<span class="badge badge-success">Ù†Ø´Ø·</span>'
            : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
      <td>
        <button class="btn btn-outline" onclick="openEditBrandModal(${b.id})">ØªØ¹Ø¯ÙŠÙ„</button>
        <button class="btn btn-danger" onclick="deleteBrand(${b.id})">Ø­Ø°Ù</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th><th>Ø§Ù„Ø±Ù…Ø²</th><th>Ø§Ù„Ø§Ø³Ù… (EN)</th><th>Ø§Ù„Ø§Ø³Ù… (AR)</th>
            <th>Ø§Ù„Ø¨Ù„Ø¯</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function openCreateBrandModal() {
  BRAND_EDIT_ID = null;
  document.getElementById("brandModalTitle").textContent = "Ø¹Ù„Ø§Ù…Ø© ØªØ¬Ø§Ø±ÙŠØ© Ø¬Ø¯ÙŠØ¯Ø©";
  document.getElementById("brandFormName").value = "";
  document.getElementById("brandFormNameAr").value = "";
  document.getElementById("brandFormCode").value = "";
  document.getElementById("brandFormCountry").value = "";
  document.getElementById("brandFormDesc").value = "";
  document.getElementById("brandFormActive").checked = true;
  document.getElementById("brandModal").classList.remove("hidden");
}

function openEditBrandModal(id) {
  const b = BRANDS_DATA.find(x => x.id === id);
  if (!b) return;
  BRAND_EDIT_ID = id;
  document.getElementById("brandModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø¹Ù„Ø§Ù…Ø© #" + id;
  document.getElementById("brandFormName").value = b.name || "";
  document.getElementById("brandFormNameAr").value = b.nameAr || "";
  document.getElementById("brandFormCode").value = b.code || "";
  document.getElementById("brandFormCountry").value = b.country || "";
  document.getElementById("brandFormDesc").value = b.description || "";
  document.getElementById("brandFormActive").checked = !!b.active;
  document.getElementById("brandModal").classList.remove("hidden");
}

function closeBrandModal() {
  document.getElementById("brandModal").classList.add("hidden");
}

async function submitBrandForm(e) {
  e.preventDefault();
  const payload = {
    name:        document.getElementById("brandFormName").value.trim(),
    nameAr:      document.getElementById("brandFormNameAr").value.trim() || null,
    code:        document.getElementById("brandFormCode").value.trim() || null,
    country:     document.getElementById("brandFormCountry").value.trim() || null,
    description: document.getElementById("brandFormDesc").value.trim() || null,
    active:      document.getElementById("brandFormActive").checked
  };

  try {
    if (BRAND_EDIT_ID) {
      await Api.put("/api/brands/" + BRAND_EDIT_ID, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ø¹Ù„Ø§Ù…Ø©", "success");
    } else {
      await Api.post("/api/brands", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø¹Ù„Ø§Ù…Ø©", "success");
    }
    closeBrandModal();
    await loadBrands();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteBrand(id) {
  const b = BRANDS_DATA.find(x => x.id === id);
  if (!b) return;
  if (!confirm(`Ù‡Ù„ ØªØ±ÙŠØ¯ Ø­Ø°Ù Ø§Ù„Ø¹Ù„Ø§Ù…Ø© "${b.name}"ØŸ`)) return;
  try {
    await Api.del("/api/brands/" + id);
    toast("ØªÙ… Ø§Ù„Ø­Ø°Ù", "success");
    await loadBrands();
  } catch (err) {
    toast("ØªØ¹Ø°Ù‘Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

// ==========================================
// 4. Users Management
// ==========================================
let USERS_DATA = [];
let USER_ROLES_DATA = [];
let USER_EDIT_ID = null;

const USER_ROLE_MAP = {
  "ROLE_ADMIN":      "Ù…Ø¯ÙŠØ± Ø§Ù„Ù†Ø¸Ø§Ù…",
  "ROLE_MANAGER":    "Ù…Ø¯ÙŠØ±",
  "ROLE_ACCOUNTANT": "Ù…Ø­Ø§Ø³Ø¨",
  "ROLE_CASHIER":    "Ø£Ù…ÙŠÙ† ØµÙ†Ø¯ÙˆÙ‚"
};

const PERMISSION_GROUPS = [
  {
    title: "1. Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙˆÙ†Ù‚Ø§Ø· Ø§Ù„Ø¨ÙŠØ¹ (Sales & POS)",
    items: [
      { key: "SALES_POS_VIEW", label: "ÙØªØ­ ÙˆØ§Ø³ØªØ®Ø¯Ø§Ù… ÙˆØ§Ø¬Ù‡Ø© Ù†Ù‚Ø§Ø· Ø§Ù„Ø¨ÙŠØ¹ (POS)" },
      { key: "SALES_CUSTOMER_VIEW", label: "Ø¹Ø±Ø¶ Ø³Ø¬Ù„ Ù…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ§Ù„Ø¨Ø­Ø« ÙÙŠÙ‡Ø§" },
      { key: "SALES_INVOICE_CREATE", label: "Ø¥Ù†Ø´Ø§Ø¡ ÙˆØªØ¹Ø¯ÙŠÙ„ ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª" },
      { key: "SALES_PRINT", label: "Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙÙˆØ§ØªÙŠØ± ÙˆØ§Ù„Ø¥ÙŠØµØ§Ù„Ø§Øª ÙˆØ³Ù†Ø¯Ø§Øª Ø§Ù„Ù‚Ø¨Ø¶" },
      { key: "SALES_CANCEL_RETURN", label: "Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙˆØ¥Ù†Ø´Ø§Ø¡ Ø³Ù†Ø¯Ø§Øª Ø§Ù„Ø¥Ø±Ø¬Ø§Ø¹" }
    ]
  },
  {
    title: "2. Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ù…Ø®Ø²ÙˆÙ† (Products & Stock)",
    items: [
      { key: "PRODUCTS_VIEW", label: "Ø¹Ø±Ø¶ Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ø£Ø³Ø¹Ø§Ø± ÙˆØ§Ù„Ù…Ø®Ø²ÙˆÙ†" },
      { key: "PRODUCTS_MANAGE", label: "Ø¥Ø¶Ø§ÙØ© ÙˆØªØ¹Ø¯ÙŠÙ„ ÙˆØ­Ø°Ù Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª" },
      { key: "PRICES_MANAGE", label: "ØªØ¹Ø¯ÙŠÙ„ Ù…Ø³ØªÙˆÙŠØ§Øª Ø§Ù„Ø£Ø³Ø¹Ø§Ø± ÙˆÙ‡ÙˆØ§Ù…Ø´ Ø§Ù„Ø±Ø¨Ø­" },
      { key: "STOCK_VIEW", label: "Ø§Ù„Ø§Ø·Ù„Ø§Ø¹ Ø¹Ù„Ù‰ Ù…Ø³ØªÙˆÙŠØ§Øª Ø§Ù„Ø¬Ø±Ø¯ ÙˆØªÙ†Ø¨ÙŠÙ‡Ø§Øª Ø§Ù„Ù†ÙˆØ§Ù‚Øµ" },
      { key: "PURCHASES_MANAGE", label: "ØªØ³Ø¬ÙŠÙ„ ÙÙˆØ§ØªÙŠØ± Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª ÙˆØ¥Ø¯Ø§Ø±ØªÙ‡Ø§" },
      { key: "STOCK_ADJUST", label: "Ø¥Ø¬Ø±Ø§Ø¡ ØªØ³ÙˆÙŠØ§Øª Ø§Ù„Ø¬Ø±Ø¯ ÙˆØ­Ø±ÙƒØ§Øª Ø§Ù„Ù…Ø®Ø²ÙˆÙ†" }
    ]
  },
  {
    title: "3. Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ§Ù„Ù…ÙˆØ±Ø¯ÙˆÙ† (Customers & Suppliers)",
    items: [
      { key: "CUSTOMERS_VIEW", label: "Ø¹Ø±Ø¶ Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ¨ÙŠØ§Ù†Ø§ØªÙ‡Ù…" },
      { key: "CUSTOMERS_MANAGE", label: "Ø¥Ø¶Ø§ÙØ© ÙˆØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡" },
      { key: "ACCOUNTS_BALANCES_VIEW", label: "Ø§Ù„Ø§Ø·Ù„Ø§Ø¹ Ø¹Ù„Ù‰ Ø¯ÙŠÙˆÙ† ÙˆØ£Ø±ØµØ¯Ø© Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆØ§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†" },
      { key: "SUPPLIERS_MANAGE", label: "Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ† ÙˆÙÙˆØ§ØªÙŠØ±Ù‡Ù… ÙˆÙ…Ø³ØªØ­Ù‚Ø§ØªÙ‡Ù…" }
    ]
  },
  {
    title: "4. Ø§Ù„Ù…Ø­Ø§Ø³Ø¨Ø© ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ± (Accounting & Reports)",
    items: [
      { key: "REPORTS_FINANCIAL_VIEW", label: "Ø§Ù„Ø§Ø·Ù„Ø§Ø¹ Ø¹Ù„Ù‰ Ø§Ù„ØªÙ‚Ø§Ø±ÙŠØ± Ø§Ù„Ù…Ø§Ù„ÙŠØ© ÙˆØ§Ù„Ø£Ø±Ø¨Ø§Ø­" },
      { key: "DUES_VIEW", label: "ØªÙ‚Ø§Ø±ÙŠØ± Ø¯ÙŠÙˆÙ† Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡ ÙˆÙ…Ø³ØªØ­Ù‚Ø§Øª Ø§Ù„Ù…ÙˆØ±Ø¯ÙŠÙ†" },
      { key: "PAYMENTS_MANAGE", label: "ØªØ³Ø¬ÙŠÙ„ Ø³Ù†Ø¯Ø§Øª Ø§Ù„Ù‚Ø¨Ø¶ ÙˆØ§Ù„Ø¯ÙØ¹ ÙˆØ§Ù„ØµØ±Ù Ø§Ù„Ù†Ù‚Ø¯ÙŠ" },
      { key: "REPORTS_MANAGEMENT_VIEW", label: "ØªÙ‚Ø§Ø±ÙŠØ± Ø­Ø±ÙƒØ© Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙˆØ§Ù„Ù…Ø®Ø²ÙˆÙ† Ø§Ù„Ù…ØªÙ‚Ø¯Ù…Ø©" }
    ]
  },
  {
    title: "5. Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª ÙˆØ§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙˆÙ† (Settings & Users)",
    items: [
      { key: "USERS_MANAGE", label: "Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ† ÙˆØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª" },
      { key: "PERMISSIONS_MANAGE", label: "ØªØ®ØµÙŠØµ ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ÙŠÙ†" },
      { key: "REGISTERS_MANAGE", label: "Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ØµÙ†Ø§Ø¯ÙŠÙ‚ ÙˆØ­Ø±ÙƒØ§Øª Ø§Ù„Ù†Ù‚Ø¯ÙŠØ©" },
      { key: "TEMPLATES_MANAGE", label: "ØªØ¹Ø¯ÙŠÙ„ ÙˆØªØ®ØµÙŠØµ Ù‚ÙˆØ§Ù„Ø¨ Ø§Ù„Ø·Ø¨Ø§Ø¹Ø©" },
      { key: "PRINT_SETTINGS_MANAGE", label: "Ø¶Ø¨Ø· Ø®ÙŠØ§Ø±Ø§Øª ÙˆØ¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø·Ø§Ø¨Ø¹Ø§Øª" },
      { key: "SETTINGS_MANAGE", label: "Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø¹Ø§Ù…Ø© ÙˆØ§Ù„Ù†Ø³Ø® Ø§Ù„Ø§Ø­ØªÙŠØ§Ø·ÙŠ" }
    ]
  }
];

const DEFAULT_ROLE_PERMISSIONS = {
  "ROLE_ADMIN": [
    "SALES_POS_VIEW", "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT", "SALES_CANCEL_RETURN",
    "PRODUCTS_VIEW", "PRODUCTS_MANAGE", "PRICES_MANAGE", "STOCK_VIEW", "PURCHASES_MANAGE", "STOCK_ADJUST",
    "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
    "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
    "USERS_MANAGE", "PERMISSIONS_MANAGE", "REGISTERS_MANAGE", "TEMPLATES_MANAGE", "PRINT_SETTINGS_MANAGE", "SETTINGS_MANAGE"
  ],
  "ROLE_MANAGER": [
    "SALES_POS_VIEW", "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT", "SALES_CANCEL_RETURN",
    "PRODUCTS_VIEW", "PRODUCTS_MANAGE", "PRICES_MANAGE", "STOCK_VIEW", "PURCHASES_MANAGE", "STOCK_ADJUST",
    "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
    "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
    "REGISTERS_MANAGE", "TEMPLATES_MANAGE", "PRINT_SETTINGS_MANAGE", "SETTINGS_MANAGE"
  ],
  "ROLE_ACCOUNTANT": [
    "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
    "PRODUCTS_VIEW", "STOCK_VIEW", "PURCHASES_MANAGE",
    "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
    "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
    "PRINT_SETTINGS_MANAGE"
  ],
  "ROLE_CASHIER": [
    "SALES_POS_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
    "PRODUCTS_VIEW", "STOCK_VIEW"
  ]
};

async function loadUserRoles() {
  try {
    USER_ROLES_DATA = await Api.get("/api/users/roles") || [];
    fillUserRoleDropdown();
  } catch (e) {
    USER_ROLES_DATA = [
      { name: "ROLE_ADMIN" },
      { name: "ROLE_MANAGER" },
      { name: "ROLE_ACCOUNTANT" },
      { name: "ROLE_CASHIER" }
    ];
    fillUserRoleDropdown();
  }
}

function fillUserRoleDropdown(selectedRole) {
  const sel = document.getElementById("userFormRole");
  if (!sel) return;
  sel.innerHTML = USER_ROLES_DATA.map(r =>
    `<option value="${r.name}" ${r.name === selectedRole ? "selected" : ""}>${USER_ROLE_MAP[r.name] || r.name}</option>`
  ).join("");
}

function renderPermissionsUI(selectedPerms = [], isRoleAdmin = false) {
  const container = document.getElementById("userPermissionsArea");
  if (!container) return;

  const currentPerms = new Set(selectedPerms || []);

  const html = PERMISSION_GROUPS.map((grp, gIdx) => {
    const itemsHtml = grp.items.map(item => {
      const isChecked = isRoleAdmin || currentPerms.has(item.key);
      const disabledAttr = isRoleAdmin ? 'disabled' : '';
      return `
        <label style="display:flex; align-items:flex-start; gap:8px; font-size:13px; cursor:${isRoleAdmin ? 'default' : 'pointer'}; margin-bottom:6px; color:#1e293b;">
          <input type="checkbox" class="user-perm-checkbox" data-group="${gIdx}" value="${item.key}" ${isChecked ? 'checked' : ''} ${disabledAttr} style="margin-top:2px;">
          <div>
            <strong style="color:#0f172a;">${escapeHtml(item.key)}</strong>: 
            <span style="color:#475569;">${escapeHtml(item.label)}</span>
          </div>
        </label>`;
    }).join("");

    return `
      <div style="margin-bottom:12px; border:1px solid #e2e8f0; border-radius:6px; background:#ffffff; overflow:hidden;">
        <div style="background:#f1f5f9; padding:8px 12px; font-weight:600; font-size:13px; display:flex; justify-content:space-between; align-items:center;">
          <span>${escapeHtml(grp.title)}</span>
          ${isRoleAdmin ? '<span class="badge badge-primary" style="font-size:10px;">Ø´Ø§Ù…Ù„ ØªÙ„Ù‚Ø§Ø¦ÙŠÙ‹Ø§</span>' : `
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-outline" style="padding:2px 6px; font-size:11px;" onclick="toggleGroupPerms(${gIdx}, true)">ØªØ­Ø¯ÙŠØ¯ Ø§Ù„ÙƒÙ„</button>
              <button type="button" class="btn btn-outline" style="padding:2px 6px; font-size:11px;" onclick="toggleGroupPerms(${gIdx}, false)">Ø¥Ù„ØºØ§Ø¡</button>
            </div>
          `}
        </div>
        <div style="padding:10px 12px;">
          ${itemsHtml}
        </div>
      </div>`;
  }).join("");

  container.innerHTML = html;
}

function toggleGroupPerms(gIdx, check) {
  const cbs = document.querySelectorAll(`#userPermissionsArea input.user-perm-checkbox[data-group="${gIdx}"]`);
  cbs.forEach(cb => {
    if (!cb.disabled) cb.checked = check;
  });
}

function getCheckedUserPermissions() {
  const role = document.getElementById("userFormRole") ? document.getElementById("userFormRole").value : "";
  if (role === "ROLE_ADMIN") {
    return Array.from(new Set(DEFAULT_ROLE_PERMISSIONS["ROLE_ADMIN"]));
  }
  const cbs = document.querySelectorAll("#userPermissionsArea input.user-perm-checkbox:checked");
  return Array.from(cbs).map(cb => cb.value);
}

function onUserRoleSelectChanged() {
  const role = document.getElementById("userFormRole").value;
  const defaults = DEFAULT_ROLE_PERMISSIONS[role] || [];
  renderPermissionsUI(defaults, role === "ROLE_ADMIN");
}

async function loadUsers() {
  const container = document.getElementById("usersTableArea");
  if (!container) return;
  const qEl = document.getElementById("userSearchInput");
  const q = qEl ? qEl.value.trim() : "";
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("size", "500");

  try {
    const result = await Api.get("/api/users?" + params);
    USERS_DATA = result.content || [];
    renderUsersTable(USERS_DATA);
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£: ${escapeHtml(err.message)}</div>`;
  }
}

function renderUsersTable(list) {
  const container = document.getElementById("usersTableArea");
  if (!container) return;
  if (!list.length) {
    container.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ù…Ø³ØªØ®Ø¯Ù…ÙˆÙ†</h3></div></div>`;
    return;
  }

  const rows = list.map(u => `
    <tr>
      <td>${u.id}</td>
      <td><strong>${escapeHtml(u.username)}</strong></td>
      <td>${escapeHtml(u.fullName || "â€”")}</td>
      <td>${escapeHtml(u.email || "â€”")}</td>
      <td>${escapeHtml(u.phone || "â€”")}</td>
      <td>${(u.roles || []).map(r => `<span class="badge badge-muted">${USER_ROLE_MAP[r] || r}</span>`).join(" ")}</td>
      <td>${u.enabled ? '<span class="badge badge-success">Ù†Ø´Ø·</span>' : '<span class="badge badge-danger">Ù…Ø¹Ø·Ù„</span>'}</td>
      <td>
        <button class="btn btn-outline" onclick="openEditUserModal(${u.id})">ØªØ¹Ø¯ÙŠÙ„</button>
        <button class="btn btn-outline" onclick="openResetPasswordModal(${u.id}, '${escapeHtml(u.username)}')">ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±</button>
        <button class="btn btn-danger" onclick="deleteUser(${u.id})">Ø­Ø°Ù</button>
      </td>
    </tr>`).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr><th>#</th><th>Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…</th><th>Ø§Ù„Ø§Ø³Ù… Ø§Ù„ÙƒØ§Ù…Ù„</th><th>Ø§Ù„Ø¨Ø±ÙŠØ¯</th><th>Ø§Ù„Ù‡Ø§ØªÙ</th><th>Ø§Ù„Ø£Ø¯ÙˆØ§Ø±</th><th>Ø§Ù„Ø­Ø§Ù„Ø©</th><th>Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function openCreateUserModal() {
  USER_EDIT_ID = null;
  document.getElementById("userModalTitle").textContent = "Ø¥Ø¶Ø§ÙØ© Ù…Ø³ØªØ®Ø¯Ù… Ø¬Ø¯ÙŠØ¯";
  document.getElementById("userFormUsername").value = "";
  document.getElementById("userFormUsername").disabled = false;
  document.getElementById("userFormFullName").value = "";
  document.getElementById("userFormEmail").value = "";
  document.getElementById("userFormPhone").value = "";
  const pwRow = document.getElementById("userFormPasswordRow");
  if (pwRow) pwRow.style.display = "";
  const pwInput = document.getElementById("userFormPassword");
  if (pwInput) {
    pwInput.value = "";
    pwInput.required = true;
  }
  document.getElementById("userFormActive").checked = true;
  fillUserRoleDropdown("ROLE_CASHIER");
  renderPermissionsUI(DEFAULT_ROLE_PERMISSIONS["ROLE_CASHIER"], false);
  document.getElementById("userModal").classList.remove("hidden");
}

function openEditUserModal(id) {
  const u = USERS_DATA.find(x => x.id === id);
  if (!u) return;
  USER_EDIT_ID = id;
  document.getElementById("userModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ù…Ø³ØªØ®Ø¯Ù… #" + id;
  document.getElementById("userFormUsername").value = u.username;
  document.getElementById("userFormUsername").disabled = true;
  document.getElementById("userFormFullName").value = u.fullName || "";
  document.getElementById("userFormEmail").value = u.email || "";
  document.getElementById("userFormPhone").value = u.phone || "";
  const pwRow = document.getElementById("userFormPasswordRow");
  if (pwRow) pwRow.style.display = "none";
  const pwInput = document.getElementById("userFormPassword");
  if (pwInput) pwInput.required = false;
  document.getElementById("userFormActive").checked = !!u.enabled;
  const currentRole = (u.roles && u.roles[0]) ? u.roles[0] : "ROLE_CASHIER";
  fillUserRoleDropdown(currentRole);
  const perms = (u.permissions && u.permissions.length > 0) ? u.permissions : (DEFAULT_ROLE_PERMISSIONS[currentRole] || []);
  renderPermissionsUI(perms, currentRole === "ROLE_ADMIN");
  document.getElementById("userModal").classList.remove("hidden");
}

function closeUserModal() {
  document.getElementById("userModal").classList.add("hidden");
}

async function submitUserForm(e) {
  e.preventDefault();
  const selectedRole = document.getElementById("userFormRole").value;
  const permissions = getCheckedUserPermissions();
  try {
    if (USER_EDIT_ID) {
      await Api.put("/api/users/" + USER_EDIT_ID, {
        fullName: document.getElementById("userFormFullName").value.trim() || null,
        email:    document.getElementById("userFormEmail").value.trim() || null,
        phone:    document.getElementById("userFormPhone").value.trim() || null,
        roles:    [selectedRole],
        permissions: permissions,
        enabled:  document.getElementById("userFormActive").checked
      });
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… ÙˆØ§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¨Ù†Ø¬Ø§Ø­", "success");
    } else {
      await Api.post("/api/users", {
        username: document.getElementById("userFormUsername").value.trim(),
        password: document.getElementById("userFormPassword").value,
        fullName: document.getElementById("userFormFullName").value.trim() || null,
        email:    document.getElementById("userFormEmail").value.trim() || null,
        phone:    document.getElementById("userFormPhone").value.trim() || null,
        roles:    [selectedRole],
        permissions: permissions,
        enabled:  document.getElementById("userFormActive").checked
      });
      toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… ÙˆØªØ¹ÙŠÙŠÙ† Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    closeUserModal();
    await loadUsers();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

let RESET_PWD_USER_ID = null;
function openResetPasswordModal(id, username) {
  RESET_PWD_USER_ID = id;
  document.getElementById("resetPassUsername").textContent = username;
  document.getElementById("resetPassNew").value = "";
  document.getElementById("userPasswordModal").classList.remove("hidden");
}

function closeResetPasswordModal() {
  document.getElementById("userPasswordModal").classList.add("hidden");
}

async function submitResetPassword(e) {
  e.preventDefault();
  const newPass = document.getElementById("resetPassNew").value;
  if (!newPass || newPass.length < 6) {
    toast("ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± ÙŠØ¬Ø¨ Ø£Ù† ØªÙƒÙˆÙ† 6 Ø£Ø­Ø±Ù Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„", "error");
    return;
  }
  try {
    await Api.post(`/api/users/${RESET_PWD_USER_ID}/reset-password`, { newPassword: newPass });
    toast("ØªÙ… ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ± Ø¨Ù†Ø¬Ø§Ø­", "success");
    closeResetPasswordModal();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteUser(id) {
  const u = USERS_DATA.find(x => x.id === id);
  if (!u) return;
  if (!confirm(`Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… "${u.username}"ØŸ`)) return;
  try {
    await Api.del("/api/users/" + id);
    toast("ØªÙ… Ø§Ù„Ø­Ø°Ù", "success");
    await loadUsers();
  } catch (err) {
    toast("ØªØ¹Ø°Ù‘Ø± Ø§Ù„Ø­Ø°Ù: " + err.message, "error");
  }
}

// ==========================================
// 5. System Status
// ==========================================
async function loadStatus() {
  const area = document.getElementById("statusArea");
  if (!area) return;
  area.innerHTML = "Ø¬Ø§Ø±Ù ÙØ­Øµ Ù…ÙˆØ§Ø±Ø¯ ÙˆØ­Ø§Ù„Ø© Ø§Ù„Ù†Ø¸Ø§Ù…...";
  try {
    const [lic, net, dash] = await Promise.all([
      Api.get("/api/license/status"),
      Api.get("/api/network/info"),
      Api.get("/api/reports/dashboard").catch(() => null)
    ]);
    renderStatusDetails(lic, net, dash);
  } catch (err) {
    area.innerHTML = '<div class="alert alert-error">Ø®Ø·Ø£ ÙÙŠ Ø§Ù„ÙØ­Øµ: ' + escapeHtml(err.message) + '</div>';
  }
}

function renderStatusDetails(lic, net, dash) {
  const area = document.getElementById("statusArea");
  if (!area) return;

  const health = {
    server: { label: "Ø®Ø§Ø¯Ù… Ø§Ù„Ù…ÙƒØªØ¨Ø©", ok: true, detail: "ÙŠØ¹Ù…Ù„ Ø¹Ù„Ù‰ Ø§Ù„Ù…Ù†ÙØ° " + (net.port || 8080) },
    network: { label: "Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©", ok: !!(net.primaryUrl), detail: net.primaryUrl || "ØºÙŠØ± Ù…ØªØ§Ø­" },
    license: { label: "Ø§Ù„ØªØ±Ø®ÙŠØµ", ok: lic.licenseActive, detail: lic.effectivePlan || "â€”" },
    signature: { label: "Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø±Ù‚Ù…ÙŠ", ok: lic.signatureValid, detail: lic.signatureValid ? "Ù…ÙˆØ«Ù‘Ù‚ Ù…Ù† Ø§Ù„Ù…Ø±ÙƒØ²" : "ØºÙŠØ± Ù…ÙˆØ«ÙˆÙ‚" },
    handshake: { label: "Ø¢Ø®Ø± Ù…ØµØ§ÙØ­Ø©", ok: lic.lastHandshakeSuccess, detail: lic.lastHandshakeAt ? formatDate(lic.lastHandshakeAt) : "Ù„Ù… ØªØ­Ø¯Ø« Ø¨Ø¹Ø¯" },
    disabled: { label: "Ø§Ù„Ø­Ø§Ù„Ø© Ø§Ù„Ù…Ø±ÙƒØ²ÙŠØ©", ok: !lic.remoteDisabled, detail: lic.remoteDisabled ? lic.disableReason : "ØºÙŠØ± Ù…Ø¹Ø·Ù‘Ù„" }
  };

  area.innerHTML = `
    <div class="kpi-grid" style="margin-bottom:24px;">
      ${Object.entries(health).map(([k, v]) => `
        <div class="kpi ${v.ok ? "success" : "danger"}">
          <div class="kpi-label">${v.label}</div>
          <div class="kpi-value" style="font-size:16px;">${v.ok ? "âœ… Ø³Ù„ÙŠÙ…" : "âŒ Ù…Ø´ÙƒÙ„Ø©"}</div>
          <div class="kpi-sub">${escapeHtml(v.detail || "")}</div>
        </div>
      `).join("")}
    </div>

    ${lic.daysToExpiry != null ? `
      <div class="card mb-3 ${lic.daysToExpiry < 0 ? "border-danger" : (lic.daysToExpiry < 30 ? "border-warning" : "")}">
        <div class="card-header"><div class="card-title">ðŸ“… Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ</div></div>
        <table>
          <tr><td style="width:200px;"><strong>Ø§Ù„Ø®Ø·Ø©</strong></td><td>${escapeHtml(lic.effectivePlan || "â€”")}</td></tr>
          <tr><td><strong>ÙŠÙ†ØªÙ‡ÙŠ ÙÙŠ</strong></td><td>${lic.expiresAt ? formatDate(lic.expiresAt) : "â€”"}</td></tr>
          <tr><td><strong>Ø§Ù„Ø£ÙŠØ§Ù… Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ©</strong></td><td>${lic.daysToExpiry >= 0 ? lic.daysToExpiry + " ÙŠÙˆÙ…" : "âŒ Ù…Ù†ØªÙ‡ÙŠ"}</td></tr>
          <tr><td><strong>ØµØ§Ù„Ø­ Ø¨Ù„Ø§ Ø¥Ù†ØªØ±Ù†Øª Ø­ØªÙ‰</strong></td><td>${lic.validUntil ? formatDate(lic.validUntil) : "â€”"}</td></tr>
          <tr><td><strong>Ø§Ù„Ø£ÙŠØ§Ù… Ø§Ù„Ù…ØªØ¨Ù‚ÙŠØ© (offline)</strong></td><td>${lic.daysOfflineRemaining >= 0 ? lic.daysOfflineRemaining + " ÙŠÙˆÙ…" : "âŒ Ø§Ù†ØªÙ‡Ù‰"}</td></tr>
        </table>
      </div>
    ` : ""}

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">ðŸŒ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø´Ø¨ÙƒØ© ÙˆÙ…Ø´Ø§Ø±ÙƒØ© Ø§Ù„Ø¨ÙŠØ¹</div></div>
      <div class="alert alert-info">
        <strong>Ù…Ø´Ø§Ø±ÙƒØ© Ù…Ø¹ Ø­ÙˆØ§Ø³ÙŠØ¨ Ø§Ù„Ø¨ÙŠØ¹ (POS Client URL):</strong>
        <code style="background:white; padding:4px 10px; display:inline-block; margin-right:8px;">${escapeHtml(net.primaryUrl || "â€”")}</code>
      </div>
      <table>
        <thead><tr><th>Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©</th><th>Ø§Ù„Ù€ IP</th><th>Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„ÙƒØ§Ù…Ù„</th></tr></thead>
        <tbody>
          ${(net.addresses || []).map(a => `
            <tr>
              <td>${escapeHtml(a.interface)}</td>
              <td><code>${escapeHtml(a.ip)}</code></td>
              <td><code>${escapeHtml(a.url)}</code></td>
            </tr>
          `).join("") || '<tr><td colspan="3" class="text-center">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù†Ø§ÙˆÙŠÙ†</td></tr>'}
        </tbody>
      </table>
    </div>

    ${dash ? `
      <div class="card mb-3">
        <div class="card-header"><div class="card-title">ðŸ“Š Ù†Ø´Ø§Ø· ÙˆÙ…Ø¤Ø´Ø±Ø§Øª Ø§Ù„Ù…ØªØ¬Ø±</div></div>
        <div class="kpi-grid">
          <div class="kpi"><div class="kpi-label">Ù…Ø¨ÙŠØ¹Ø§Øª Ø§Ù„ÙŠÙˆÙ…</div><div class="kpi-value">${formatCurrency(dash.todayRevenue)}</div></div>
          <div class="kpi"><div class="kpi-label">Ø¹Ø¯Ø¯ Ø§Ù„Ø¹Ù…Ù„ÙŠØ§Øª</div><div class="kpi-value">${dash.todaySalesCount}</div></div>
          <div class="kpi"><div class="kpi-label">Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª</div><div class="kpi-value">${dash.totalProducts}</div></div>
          <div class="kpi"><div class="kpi-label">Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡</div><div class="kpi-value">${dash.totalCustomers}</div></div>
        </div>
      </div>
    ` : ""}
  `;
}

async function handshakeStatus() {
  try {
    await Api.post("/api/license/handshake", {});
    toast("ØªÙ…Øª Ø§Ù„Ù…ØµØ§ÙØ­Ø© ÙˆØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadStatus();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// ==========================================
// 6. Devices and Local Network
// ==========================================
async function loadDeviceInfo() {
  const area = document.getElementById("deviceArea");
  if (!area) return;
  area.innerHTML = "Ø¬Ø§Ø±Ù ØªØ­Ù…ÙŠÙ„ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ§Ù„Ø´Ø¨ÙƒØ©...";
  try {
    const [lic, net] = await Promise.all([
      Api.get("/api/license/status"),
      Api.get("/api/network/info")
    ]);
    renderDeviceInfo(lic, net);
  } catch (err) {
    area.innerHTML = '<div class="alert alert-error">Ø®Ø·Ø£: ' + escapeHtml(err.message) + '</div>';
  }
}

function renderDeviceInfo(lic, net) {
  const area = document.getElementById("deviceArea");
  if (!area) return;
  const active = lic.licenseActive;
  const signatureValid = lic.signatureValid;

  area.innerHTML = `
    <div class="kpi-grid" style="margin-bottom:20px;">
      <div class="kpi ${active ? "success" : "danger"}">
        <div class="kpi-label">Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ</div>
        <div class="kpi-value">${lic.effectivePlan || "â€”"}</div>
        <div class="kpi-sub">
          <span class="badge badge-${active ? "success" : "danger"}">${active ? "Ù†Ø´Ø·" : "ØºÙŠØ± Ù†Ø´Ø·"}</span>
        </div>
      </div>
      <div class="kpi ${signatureValid ? "" : "danger"}">
        <div class="kpi-label">Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ Ø§Ù„Ø±Ù‚Ù…ÙŠ</div>
        <div class="kpi-value" style="font-size:20px;">${signatureValid ? "âœ…" : "âŒ"}</div>
        <div class="kpi-sub">${signatureValid ? "Ù…ÙˆÙ‚Ù‘Ø¹ Ù…Ù† Ø§Ù„Ù…Ø±ÙƒØ²" : "ØºÙŠØ± Ù…ÙˆØ«Ù‘Ù‚"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Ø¢Ø®Ø± Ù…ØµØ§ÙØ­Ø©</div>
        <div class="kpi-value" style="font-size:14px;">${lic.lastHandshakeAt ? formatDate(lic.lastHandshakeAt) : "â€”"}</div>
        <div class="kpi-sub">${lic.lastHandshakeSuccess ? "âœ… Ù†Ø§Ø¬Ø­Ø©" : "âŒ ÙØ§Ø´Ù„Ø©"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">ÙŠÙ†ØªÙ‡ÙŠ Ø§Ù„ØªØ±Ø®ÙŠØµ</div>
        <div class="kpi-value" style="font-size:14px;">${lic.expiresAt ? formatDate(lic.expiresAt) : "â€”"}</div>
      </div>
    </div>

    ${lic.remoteDisabled ? `
      <div class="alert alert-error">
        <strong>âš ï¸ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù…Ø¹Ø·Ù‘Ù„ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</strong><br>
        ${escapeHtml(lic.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù…")}
      </div>
    ` : ""}

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">ðŸ’» Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²</div></div>
      <table>
        <tr><td style="width:200px;"><strong>Ø§Ø³Ù… Ø§Ù„Ø¬Ù‡Ø§Ø² / Ø§Ù„Ù…Ù†ØµØ©</strong></td><td>${escapeHtml(navigator.platform)}</td></tr>
        <tr><td><strong>Installation ID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(lic.installationId || "â€”")}</td></tr>
        <tr><td><strong>Hardware GUID</strong></td><td style="font-family:'Almarai'; font-size:12px; word-break:break-all;">${escapeHtml(lic.hardwareGuid || "â€”")}</td></tr>
        <tr><td><strong>Ù…ÙÙØ¹Ù‘Ù„ Ø¨Ù…ÙØªØ§Ø­</strong></td><td>${lic.activated ? "âœ… Ù†Ø¹Ù…" : "â³ Ù„Ø§ (ÙˆØ¶Ø¹ ØªØ¬Ø±ÙŠØ¨ÙŠ)"}</td></tr>
      </table>
    </div>

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">ðŸŒ Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©</div></div>
      <div class="alert alert-info">
        <strong>Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù„Ù…Ø´Ø§Ø±ÙƒØ© Ù†Ù‚Ø§Ø· Ø§Ù„Ø¨ÙŠØ¹:</strong><br>
        <code style="font-size:16px; background:white; padding:6px 12px; display:inline-block; margin-top:6px;">${escapeHtml(net.primaryUrl || "ØºÙŠØ± Ù…ØªØ§Ø­")}</code>
      </div>
      <table>
        <thead><tr><th>Ø§Ù„ÙˆØ§Ø¬Ù‡Ø©</th><th>Ø§Ù„Ù€ IP</th><th>Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„ÙƒØ§Ù…Ù„</th></tr></thead>
        <tbody>
          ${(net.addresses || []).map(a => `
            <tr>
              <td>${escapeHtml(a.interface)}</td>
              <td><code>${escapeHtml(a.ip)}</code></td>
              <td><code>${escapeHtml(a.url)}</code></td>
            </tr>
          `).join("") || '<tr><td colspan="3" class="text-center">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¹Ù†Ø§ÙˆÙŠÙ†</td></tr>'}
        </tbody>
      </table>
    </div>

    ${(Auth.hasRole("ROLE_ADMIN")) ? `
    <div class="card">
      <div class="card-header"><div class="card-title">âš™ï¸ Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø§Ù„Ø¬Ù‡Ø§Ø²</div></div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <button class="btn btn-outline" onclick="refreshDeviceHandshake()">ðŸ”„ ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…ØµØ§ÙØ­Ø©</button>
        ${lic.activated ? `
          <button class="btn btn-danger" onclick="deactivateDeviceLicense()">â›” Ø¥Ù„ØºØ§Ø¡ ØªÙØ¹ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²</button>
        ` : `
          <span class="badge" style="background:#fee2e2;color:#991b1b;padding:8px 12px;font-size:13px;border-radius:6px;display:inline-flex;align-items:center;gap:6px;">âš ï¸ Ø§Ù„Ø¬Ù‡Ø§Ø² ÙÙŠ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠ / ØºÙŠØ± Ù…ÙØ¹Ù‘Ù„</span>
        `}
      </div>
    </div>
    ` : `
    <div class="alert alert-info" style="margin-top:12px;">
      â„¹ï¸ ÙˆØ¶Ø¹ Ø§Ù„Ù‚Ø±Ø§Ø¡Ø© ÙÙ‚Ø·: Ù…ØµØ±Ø­ Ù„Ùƒ Ø¨Ø§Ø³ØªØ¹Ø±Ø§Ø¶ Ø­Ø§Ù„Ø© Ø§Ù„Ø¬Ù‡Ø§Ø² ÙˆØ¨Ø·Ø§Ù‚Ø§Øª Ø§Ù„Ø´Ø¨ÙƒØ©ØŒ Ø¨ÙŠÙ†Ù…Ø§ ØªÙ‚ØªØµØ± Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø§Ù„ØªØ±Ø®ÙŠØµ ÙˆØ¥Ù„ØºØ§Ø¡ Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø¯ÙŠØ± ÙÙ‚Ø·.
    </div>
    `}
  `;
}

async function refreshDeviceHandshake() {
  try {
    const r = await Api.post("/api/license/handshake", {});
    if (r.success) toast("ØªÙ… Ø§Ù„ØªØ­Ø¯ÙŠØ« Ø¨Ù†Ø¬Ø§Ø­", "success");
    else toast("ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²", "error");
    await loadDeviceInfo();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deactivateDeviceLicense() {
  if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ØŸ Ø³ÙŠØ¹ÙˆØ¯ Ø§Ù„Ù†Ø¸Ø§Ù… Ø¥Ù„Ù‰ Ø§Ù„ÙˆØ¶Ø¹ Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØŒ ÙˆØ³ØªØ­ØªØ§Ø¬ Ù…ÙØªØ§Ø­Ù‹Ø§ Ø¬Ø¯ÙŠØ¯Ù‹Ø§ Ù„Ù„ØªÙØ¹ÙŠÙ„.")) return;
  try {
    const r = await Api.post("/api/license/deactivate", {});
    if (r.success) {
      toast("ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„ØªÙØ¹ÙŠÙ„", "success");
      await loadDeviceInfo();
    }
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// ==========================================
// 7. Client License Status & Activation
// ==========================================
async function loadLicenseStatus() {
  const area = document.getElementById("licenseClientStatusArea");
  if (!area) return;
  try {
    const status = await Api.get("/api/license/status");
    renderLicenseClientStatus(status);
  } catch (err) {
    area.innerHTML = '<div class="alert alert-error">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ: ' + escapeHtml(err.message) + '</div>';
  }
}

function renderLicenseClientStatus(s) {
  const area = document.getElementById("licenseClientStatusArea");
  if (!area) return;
  const active = s.licenseActive;
  const color = active ? "success" : "danger";
  const badge = active ? "Ù†Ø´Ø·" : "ØºÙŠØ± Ù†Ø´Ø·";

  let disableBanner = "";
  if (s.remoteDisabled) {
    disableBanner = `
      <div class="alert alert-error" style="background:#fee2e2; border:2px solid #dc2626; padding:16px; margin-bottom:16px;">
        <strong style="color:#991b1b;">â›” ØªÙ… ØªØ¹Ø·ÙŠÙ„ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©:</strong> ${escapeHtml(s.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ")}
      </div>`;
  } else if (s.expired) {
    disableBanner = `
      <div class="alert alert-error" style="padding:16px; margin-bottom:16px;">
        <strong>âš ï¸ Ø§Ù†ØªÙ‡Ù‰ Ø§Ù„ØªØ±Ø®ÙŠØµ</strong> â€” ÙŠØ±Ø¬Ù‰ ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù„Ù„Ø§Ø³ØªÙ…Ø±Ø§Ø± ÙÙŠ Ø§Ø³ØªØ®Ø¯Ø§Ù… ÙƒØ§Ù…Ù„ Ø§Ù„Ù…ÙŠØ²Ø§Øª.
      </div>`;
  } else if (s.daysToExpiry !== undefined && s.daysToExpiry <= 30 && s.daysToExpiry >= 0) {
    disableBanner = `
      <div class="alert alert-info" style="background:#fef3c7; border-right:4px solid #f59e0b; padding:14px; margin-bottom:16px;">
        <strong>â° ØªÙ†Ø¨ÙŠÙ‡</strong> â€” ÙŠÙ†ØªÙ‡ÙŠ Ø§Ù„ØªØ±Ø®ÙŠØµ Ø®Ù„Ø§Ù„ <strong>${s.daysToExpiry} ÙŠÙˆÙ…</strong>.
      </div>`;
  }

  area.innerHTML = disableBanner + `
    <div class="kpi-grid" style="margin-bottom:16px;">
      <div class="kpi ${color}">
        <div class="kpi-label">Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ</div>
        <div class="kpi-value">${s.effectivePlan || "â€”"}</div>
        <div class="kpi-sub"><span class="badge badge-${color}">${badge}</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Ø§Ù„Ù…ØªØ¬Ø±</div>
        <div class="kpi-value" style="font-size:16px;">${escapeHtml(s.shopName || "â€”")}</div>
        <div class="kpi-sub">${escapeHtml(s.ownerName || "")}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">ÙŠÙ†ØªÙ‡ÙŠ Ø§Ù„ØªØ±Ø®ÙŠØµ</div>
        <div class="kpi-value" style="font-size:14px;">${s.expiresAt ? formatDate(s.expiresAt) : "â€”"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">ØµØ§Ù„Ø­ Ø£ÙˆÙÙ„Ø§ÙŠÙ† Ø­ØªÙ‰</div>
        <div class="kpi-value" style="font-size:14px;">${s.validUntil ? formatDate(s.validUntil) : "â€”"}</div>
      </div>
    </div>

    <div class="card mb-3">
      <div class="card-header" style="display:flex; justify-content:space-between; align-items:center;">
        <div class="card-title">Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø±Ø®ØµØ© Ù‡Ø°Ø§ Ø§Ù„Ø­Ø§Ø³ÙˆØ¨</div>
        <button class="btn btn-outline" onclick="triggerLicenseHandshake()">ðŸ”„ Ù…ØµØ§ÙØ­Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ</button>
      </div>
      <table>
        <tr><td style="width:200px;"><strong>Installation ID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.installationId || "â€”")}</td></tr>
        <tr><td><strong>Hardware GUID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.hardwareGuid ? s.hardwareGuid.substring(0, 16) + "..." : "â€”")}</td></tr>
        <tr><td><strong>Ù…ÙÙØ¹Ù‘Ù„ Ø¨Ù…ÙØªØ§Ø­</strong></td><td>${s.activated ? "âœ… Ù†Ø¹Ù…" : "â³ Ù„Ø§ (ÙˆØ¶Ø¹ ØªØ¬Ø±ÙŠØ¨ÙŠ)"}</td></tr>
        <tr><td><strong>Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ Ø³Ù„ÙŠÙ…</strong></td><td>${s.signatureValid ? "âœ… Ù†Ø¹Ù…" : "âŒ Ù„Ø§"}</td></tr>
        <tr><td><strong>Ø¢Ø®Ø± Ù…ØµØ§ÙØ­Ø©</strong></td><td>${s.lastHandshakeAt ? formatDate(s.lastHandshakeAt) : "â€”"}</td></tr>
      </table>
    </div>

    ${!s.activated ? `
      <div class="card mb-3">
        <div class="card-header" style="border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px;">
          <div style="display:flex; gap:12px; align-items:center;">
            <span style="font-size:24px;">ðŸ”‘</span>
            <div>
              <div class="card-title" style="font-size:18px; font-weight:800;">ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ (Ø±Ø®ØµØ© PRO)</div>
              <div style="font-size:13px; color:#64748b;">Ø§Ø®ØªØ± Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ù…Ù†Ø§Ø³Ø¨Ø© Ù„Ùƒ Ù„Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¯Ø§Ø¦Ù…</div>
            </div>
          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:18px; margin-bottom:20px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="badge badge-success" style="font-size:12px; padding:4px 10px;">âš¡ Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© 1 (Ø§Ù„Ù…ÙˆØµÙ‰ Ø¨Ù‡Ø§)</span>
              <strong style="font-size:16px; color:#0f172a;">Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª 100% (Ø£ÙˆÙÙ„Ø§ÙŠÙ†)</strong>
            </div>
          </div>
          
          <div style="background:white; border:1px dashed #94a3b8; border-radius:8px; padding:12px 16px; margin-bottom:14px;">
            <div style="font-size:12px; color:#64748b; margin-bottom:4px;">ÙƒÙˆØ¯ Ø¬Ù‡Ø§Ø²Ùƒ Ø§Ù„Ù…Ø®ØµØµ (Installation Request Code):</div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
              <code id="displayInstCode" style="font-size:16px; font-weight:bold; color:#1e40af; letter-spacing:1px;">${escapeHtml(s.installationId || "Ø¬Ø§Ø±ÙŠ Ø§Ù„Ù‚Ø±Ø§Ø¡Ø©...")}</code>
              <div style="display:flex; gap:8px;">
                <button class="btn btn-outline" style="padding:6px 14px; font-size:13px;" onclick="copyInstallationId()">ðŸ“‹ Ù†Ø³Ø® Ø§Ù„ÙƒÙˆØ¯</button>
                <button class="btn btn-outline" style="padding:6px 14px; font-size:13px; color:#16a34a; border-color:#86efac;" onclick="sendInstallationIdWhatsApp('${escapeHtml(s.installationId || "")}')">ðŸ’¬ Ø¥Ø±Ø³Ø§Ù„ Ù„Ù„Ù…Ø·ÙˆØ± Ø¹Ø¨Ø± WhatsApp</button>
              </div>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label" style="font-weight:700;">Ø£Ù„ØµÙ‚ ÙƒÙˆØ¯ Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„Ù…Ø³ØªÙ„Ù… Ù…Ù† Ø§Ù„Ù…Ø·ÙˆØ± Ù‡Ù†Ø§:</label>
            <textarea class="form-control" id="offlineActivationCode" rows="3" placeholder="ACT1.eyJwcm9kIjoiTElCUkFJ..." style="font-family:'Almarai'; font-size:12px;"></textarea>
          </div>
          <button class="btn btn-primary" style="padding:10px 24px; font-size:15px; font-weight:700;" onclick="activateLicenseOffline()">âš¡ ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ Ø§Ù„Ø¢Ù† Ø£ÙˆÙÙ„Ø§ÙŠÙ†</button>
        </div>

        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:18px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
            <span class="badge" style="background:#e0f2fe; color:#0369a1; font-size:12px; padding:4px 10px;">ðŸŒ Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© 2</span>
            <strong style="font-size:15px; color:#0f172a;">Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„ÙÙˆØ±ÙŠ Ø¹Ø¨Ø± Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª (Ù…ÙØªØ§Ø­ Ù…Ø¨Ø§Ø´Ø±)</strong>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Ù…ÙØªØ§Ø­ Ø§Ù„ØªØ±Ø®ÙŠØµ Ø§Ù„Ù…ØµØ±Ø­ Ø¨Ù‡:</label>
            <input class="form-control" id="activationKey" placeholder="LIB-XXXX-XXXX-XXXX" style="font-family:'Almarai'; letter-spacing:1px;">
          </div>
          <button class="btn btn-outline" style="padding:10px 24px; font-size:14px; font-weight:600;" onclick="activateLicenseOnline()">ðŸŒ ØªÙØ¹ÙŠÙ„ Ø¹Ø¨Ø± Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª</button>
        </div>
      </div>
    ` : ""}
  `;
}

function copyInstallationId() {
  const el = document.getElementById("displayInstCode");
  const code = el ? el.textContent.trim() : "";
  if (!code) return;
  navigator.clipboard.writeText(code).then(() => {
    toast("ØªÙ… Ù†Ø³Ø® ÙƒÙˆØ¯ Ø§Ù„ØªØ«Ø¨ÙŠØª Ø¥Ù„Ù‰ Ø§Ù„Ø­Ø§ÙØ¸Ø© Ø¨Ù†Ø¬Ø§Ø­", "success");
  }).catch(() => {
    toast("ÙƒÙˆØ¯ Ø§Ù„ØªØ«Ø¨ÙŠØª: " + code, "info");
  });
}

function sendInstallationIdWhatsApp(instId) {
  const msg = "Ø§Ù„Ø³Ù„Ø§Ù… Ø¹Ù„ÙŠÙƒÙ…ØŒ\nØ£Ø±ÙŠØ¯ ØªÙØ¹ÙŠÙ„ Ø±Ø®ØµØ© Ø¨Ø±Ù†Ø§Ù…Ø¬ [Ù…ÙƒØªØ¨Ø© Ø¨Ø±Ùˆ - LibrairiePro].\nÙƒÙˆØ¯ Ø§Ù„ØªØ«Ø¨ÙŠØª Ø§Ù„Ø®Ø§Øµ Ø¨Ø¬Ù‡Ø§Ø²ÙŠ Ù‡Ùˆ:\n" + instId;
  const url = "https://wa.me/213542562194?text=" + encodeURIComponent(msg);
  window.open(url, "_blank");
}

async function triggerLicenseHandshake() {
  try {
    await Api.post("/api/license/handshake", {});
    toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„ØªØ±Ø®ÙŠØµ", "success");
    await loadLicenseStatus();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function activateLicenseOffline() {
  const input = document.getElementById("offlineActivationCode");
  const code = input ? input.value.trim() : "";
  if (!code) { toast("ÙŠØ±Ø¬Ù‰ Ù„ØµÙ‚ ÙƒÙˆØ¯ Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„Ù…Ø³ØªÙ„Ù… Ù…Ù† Ø§Ù„Ù…Ø·ÙˆØ±", "error"); return; }

  try {
    const result = await Api.post("/api/license/activate-offline", { activationCode: code });
    if (result.success) {
      toast("âœ… ØªÙ… ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ Ø¨Ù†Ø¬Ø§Ø­! Ù…Ø¨Ø±ÙˆÙƒ Ø±Ø®ØµØ© PRO.", "success");
    } else {
      toast("ÙØ´Ù„: " + (result.message || "ÙƒÙˆØ¯ Ø§Ù„ØªÙØ¹ÙŠÙ„ ØºÙŠØ± ØµØ§Ù„Ø­"), "error");
    }
    await loadLicenseStatus();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function activateLicenseOnline() {
  const input = document.getElementById("activationKey");
  const key = input ? input.value.trim() : "";
  if (!key) { toast("Ø£Ø¯Ø®Ù„ Ù…ÙØªØ§Ø­ Ø§Ù„ØªØ±Ø®ÙŠØµ", "error"); return; }

  try {
    const result = await Api.post("/api/license/activate", { licenseKey: key });
    if (result.success) {
      toast("ØªÙ… Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø¨Ù†Ø¬Ø§Ø­!", "success");
    } else {
      toast("ÙØ´Ù„: " + result.message, "error");
    }
    await loadLicenseStatus();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// ==========================================
// 8. Menu Customization
// ==========================================
let MENU_ITEMS_DATA = [];

async function loadMenu() {
  const area = document.getElementById("menuArea");
  if (!area) return;
  area.innerHTML = "Ø¬Ø§Ø±Ù ØªØ­Ù…ÙŠÙ„ Ø¹Ù†Ø§ØµØ± Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©...";
  try {
    const items = await Api.get("/api/menu/my") || [];
    MENU_ITEMS_DATA = items.sort((a, b) => a.sortOrder - b.sortOrder);
    renderMenuCustomization();
  } catch (err) {
    area.innerHTML = '<div class="alert alert-error">Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©: ' + escapeHtml(err.message) + '</div>';
  }
}

function renderMenuCustomization() {
  const area = document.getElementById("menuArea");
  if (!area) return;

  area.innerHTML = `
    <div class="alert alert-info">
      <strong>ðŸ’¡ ÙƒÙŠÙ ÙŠØ¹Ù…Ù„ Ø§Ù„ØªØ®ØµÙŠØµØŸ</strong><br>
      - Ø§Ø³ØªØ®Ø¯Ù… Ø£Ø²Ø±Ø§Ø± â–² Ùˆ â–¼ Ù„ØªØ±ØªÙŠØ¨ Ø§Ù„Ø¹Ù†Ø§ØµØ± Ø­Ø³Ø¨ Ø±ØºØ¨ØªÙƒ.<br>
      - Ø§Ø³ØªØ®Ø¯Ù… Ø²Ø± Ø§Ù„Ø­Ø§Ù„Ø© Ù„Ø¥Ø¸Ù‡Ø§Ø± Ø£Ùˆ Ø¥Ø®ÙØ§Ø¡ Ø£ÙŠ Ø¹Ù†ØµØ± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø¬Ø§Ù†Ø¨ÙŠØ©.<br>
      - Ø§Ø¶ØºØ· "Ø­ÙØ¸ Ø§Ù„ØªØ±ØªÙŠØ¨" Ù„Ø­ÙØ¸ ØªÙØ¶ÙŠÙ„Ø§ØªÙƒ ÙˆØªØ·Ø¨ÙŠÙ‚Ù‡Ø§ ÙÙˆØ±Ø§Ù‹.
    </div>

    <div class="table-wrapper">
      <table style="width:100%;">
        <thead>
          <tr>
            <th style="width:60px;">Ø§Ù„ØªØ±ØªÙŠØ¨</th>
            <th style="width:50px;">Ø§Ù„Ø£ÙŠÙ‚ÙˆÙ†Ø©</th>
            <th>Ø§Ù„ØµÙØ­Ø©</th>
            <th style="width:110px; text-align:center;">Ø§Ù„Ø­Ø§Ù„Ø©</th>
            <th style="width:140px; text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª Ø§Ù„ØªØ±ØªÙŠØ¨</th>
          </tr>
        </thead>
        <tbody>
          ${MENU_ITEMS_DATA.map((it, i) => `
            <tr style="${it.visible ? "" : "opacity:0.5;"}">
              <td><strong>${i + 1}</strong></td>
              <td style="font-size:20px; text-align:center;">${it.icon || "ðŸ“„"}</td>
              <td>
                <strong>${escapeHtml(it.label)}</strong>
                <div style="font-size:11px; color:var(--text-muted); font-family:'Almarai';">${escapeHtml(it.pageHref)}</div>
              </td>
              <td style="text-align:center;">
                <button class="btn ${it.visible ? "btn-success" : "btn-outline"}"
                        onclick="toggleMenuItem(${i})">
                  ${it.visible ? "âœ… Ø¸Ø§Ù‡Ø±" : "â—»ï¸ Ù…Ø®ÙÙŠ"}
                </button>
              </td>
              <td style="text-align:center; white-space:nowrap;">
                <button class="btn btn-outline" onclick="moveMenuItem(${i}, -1)" ${i === 0 ? "disabled" : ""} title="Ø£Ø¹Ù„Ù‰">â–²</button>
                <button class="btn btn-outline" onclick="moveMenuItem(${i}, 1)" ${i === MENU_ITEMS_DATA.length - 1 ? "disabled" : ""} title="Ø£Ø³ÙÙ„">â–¼</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function moveMenuItem(index, delta) {
  const newIndex = index + delta;
  if (newIndex < 0 || newIndex >= MENU_ITEMS_DATA.length) return;
  [MENU_ITEMS_DATA[index], MENU_ITEMS_DATA[newIndex]] = [MENU_ITEMS_DATA[newIndex], MENU_ITEMS_DATA[index]];
  MENU_ITEMS_DATA.forEach((it, i) => it.sortOrder = (i + 1) * 10);
  renderMenuCustomization();
}

function toggleMenuItem(index) {
  MENU_ITEMS_DATA[index].visible = !MENU_ITEMS_DATA[index].visible;
  renderMenuCustomization();
}

async function saveMenuCustomization() {
  try {
    await Api.put("/api/menu/my", { items: MENU_ITEMS_DATA });
    toast("ØªÙ… Ø­ÙØ¸ ØªØ±ØªÙŠØ¨ ÙˆØªØ®ØµÙŠØµ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø¨Ù†Ø¬Ø§Ø­", "success");
    if (typeof loadDynamicMenu === "function") {
      await loadDynamicMenu();
    }
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function resetMenuToDefaults() {
  if (!confirm("Ù‡Ù„ ØªØ±ÙŠØ¯ Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©ØŸ")) return;
  try {
    await Api.del("/api/menu/my");
    toast("ØªÙ…Øª Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©", "success");
    await loadMenu();
    if (typeof loadDynamicMenu === "function") {
      await loadDynamicMenu();
    }
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// =========================================================================
// 1. Algerian Commercial Registers Management (CR-01 - CR-08) & Safe Numbering
// =========================================================================

let COMMERCIAL_REGISTERS_LIST = [];

async function loadCommercialRegistersTab() {
  const area = document.getElementById("commercialRegistersArea");
  if (!area) return;

  try {
    COMMERCIAL_REGISTERS_LIST = await Api.get("/api/commercial-registers") || [];

    // Populate terminal active register selector
    const termSelect = document.getElementById("terminalActiveRegisterSelect");
    if (termSelect) {
      const activeId = localStorage.getItem("librairiepro_active_register_id");
      termSelect.innerHTML = COMMERCIAL_REGISTERS_LIST.map(r => {
        const isSel = (activeId && String(r.id) === String(activeId)) || (!activeId && r.isDefault);
        return `<option value="${r.id}" ${isSel ? 'selected' : ''}>${r.invoicePrefix || 'R1'} - ${escapeHtml(r.tradeName)} (${r.code})</option>`;
      }).join("");
    }

    if (!COMMERCIAL_REGISTERS_LIST.length) {
      area.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª ØªØ¬Ø§Ø±ÙŠØ© Ù…Ø³Ø¬Ù„Ø©</div>';
      return;
    }

    const rows = COMMERCIAL_REGISTERS_LIST.map(r => {
      const isDef = r.isDefault;
      return `
        <tr style="border-bottom: 1px solid var(--border);">
          <td style="text-align:center;">
            <span class="badge ${r.isActive ? 'badge-primary' : 'badge-muted'}" style="font-family:'Almarai'; font-size:12px; font-weight:700;">
              ${escapeHtml(r.code)}
            </span>
          </td>
          <td style="text-align:center;">
            <span class="badge" style="background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; font-family:'Almarai'; font-size:13px; font-weight:800;">
              ${escapeHtml(r.invoicePrefix || 'â€”')}
            </span>
          </td>
          <td>
            <strong>${escapeHtml(r.tradeName)}</strong>
            ${r.tradeNameAr ? `<br><small class="text-muted">${escapeHtml(r.tradeNameAr)}</small>` : ''}
          </td>
          <td>
            <div style="font-size:11px; font-family:'Almarai'; line-height:1.4;">
              <span>RC: ${escapeHtml(r.rcNumber || 'â€”')}</span><br>
              <span>NIF: ${escapeHtml(r.nifNumber || 'â€”')}</span>
              ${r.nisNumber ? `<br><span>NIS: ${escapeHtml(r.nisNumber)}</span>` : ''}
            </div>
          </td>
          <td>
            <span class="badge badge-muted" style="font-size:11px;">
              ${escapeHtml(r.taxRegime || 'IFU')}
            </span>
            <small class="text-muted" style="display:block;">TVA: ${r.defaultTvaRate != null ? r.defaultTvaRate + '%' : '19%'}</small>
          </td>
          <td>
            <div style="font-size:11px; color:#475569;">
              ${r.defaultThermalPrinter ? `<span>ðŸ–¨ï¸ Ø­Ø±Ø§Ø±ÙŠ: ${escapeHtml(r.defaultThermalPrinter)}</span><br>` : ''}
              ${r.defaultA4Printer ? `<span>ðŸ“„ A4: ${escapeHtml(r.defaultA4Printer)}</span>` : '<span class="text-muted">Ø·Ø§Ø¨Ø¹Ø© Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©</span>'}
            </div>
          </td>
          <td style="text-align:center;">
            ${isDef 
              ? '<span class="badge badge-success" style="font-size:11px;">â­ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ</span>' 
              : `<button class="btn btn-outline" style="padding:2px 6px; font-size:11px;" onclick="setRegisterDefault(${r.id})">ØªØ¹ÙŠÙŠÙ† ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ</button>`}
          </td>
          <td style="text-align:center;">
            <label style="display:inline-flex; align-items:center; cursor:pointer;" title="${r.isActive ? 'Ø³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ù†Ø´Ø·' : 'Ø³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ù…Ø¹Ø·Ù„'}">
              <input type="checkbox" ${r.isActive ? 'checked' : ''} onchange="toggleRegisterActive(${r.id}, this.checked)" style="width:18px; height:18px;">
            </label>
          </td>
          <td style="text-align:center;">
            <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="openRegisterModal(${r.id})">âœï¸ ØªØ¹Ø¯ÙŠÙ„</button>
          </td>
        </tr>
      `;
    }).join("");

    area.innerHTML = `
      <div style="overflow-x: auto;">
        <table class="table" style="width: 100%; border-collapse: collapse; font-size:13px;">
          <thead>
            <tr style="border-bottom: 2px solid var(--border); background:#f8fafc;">
              <th style="width:75px; text-align:center;">Ø§Ù„Ø±Ù…Ø²</th>
              <th style="width:70px; text-align:center;">Ø§Ù„Ø¨Ø§Ø¯Ø¦Ø©</th>
              <th>Ø§Ù„Ø§Ø³Ù… Ø§Ù„ØªØ¬Ø§Ø±ÙŠ</th>
              <th style="width:160px;">RC / NIF / NIS</th>
              <th style="width:100px;">Ø§Ù„Ù†Ø¸Ø§Ù… ÙˆØ§Ù„Ø¶Ø±ÙŠØ¨Ø©</th>
              <th style="width:140px;">Ø§Ù„Ø·Ø§Ø¨Ø¹Ø§Øª Ø§Ù„Ù…Ø¹ÙŠÙ†Ø©</th>
              <th style="width:110px; text-align:center;">Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ</th>
              <th style="width:60px; text-align:center;">Ù†Ø´Ø·</th>
              <th style="width:80px; text-align:center;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  } catch (err) {
    area.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£ ÙÙŠ Ø¬Ù„Ø¨ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©: ${escapeHtml(err.message)}</div>`;
  }
}

function saveTerminalActiveRegister() {
  const sel = document.getElementById("terminalActiveRegisterSelect");
  if (!sel || !sel.value) return;
  try {
    localStorage.setItem("librairiepro_active_register_id", sel.value);
    toast("ØªÙ… ØªØ«Ø¨ÙŠØª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ø¬Ù‡Ø§Ø² Ø§Ù„Ø¨ÙŠØ¹ Ø§Ù„Ø­Ø§Ù„ÙŠ Ø¨Ù†Ø¬Ø§Ø­!", "success");
  } catch (e) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„Ù†Ø´Ø·: " + e.message, "error");
  }
}

async function openRegisterModal(id = null) {
  const form = document.getElementById("commercialRegisterForm");
  if (!form) return;
  form.reset();
  document.getElementById("regFormId").value = id || "";

  // Populate templates dropdown inside modal
  const tplSelect = document.getElementById("regFormDefaultTemplateId");
  if (tplSelect) {
    tplSelect.innerHTML = '<option value="">â€” Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¹Ø§Ù… Ù„Ù„Ù†Ø¸Ø§Ù… â€”</option>' +
      (INVOICE_TEMPLATES_LIST || []).map(t => `<option value="${t.id}">${escapeHtml(t.name)} (${t.paperSize})</option>`).join("");
  }

  if (id) {
    const reg = COMMERCIAL_REGISTERS_LIST.find(x => x.id === id);
    if (!reg) return;
    document.getElementById("regModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ: " + reg.code;
    document.getElementById("regFormCode").value = reg.code || "";
    document.getElementById("regFormCode").readOnly = true;
    document.getElementById("regFormPrefix").value = reg.invoicePrefix || "";
    document.getElementById("regFormTradeName").value = reg.tradeName || "";
    document.getElementById("regFormTradeNameAr").value = reg.tradeNameAr || "";
    document.getElementById("regFormRc").value = reg.rcNumber || "";
    document.getElementById("regFormNif").value = reg.nifNumber || "";
    document.getElementById("regFormNis").value = reg.nisNumber || "";
    document.getElementById("regFormAi").value = reg.aiNumber || "";
    document.getElementById("regFormTaxRegime").value = reg.taxRegime || "IFU";
    document.getElementById("regFormDefaultTva").value = reg.defaultTvaRate != null ? reg.defaultTvaRate : 19.0;
    document.getElementById("regFormAddress").value = reg.address || "";
    document.getElementById("regFormPhone").value = reg.phone || "";
    document.getElementById("regFormEmail").value = reg.email || "";
    document.getElementById("regFormBankDetails").value = reg.bankDetails || "";
    document.getElementById("regFormThermalPrinter").value = reg.defaultThermalPrinter || "";
    document.getElementById("regFormA4Printer").value = reg.defaultA4Printer || "";
    document.getElementById("regFormLogoUrl").value = reg.logoUrl || "";
    document.getElementById("regFormStampUrl").value = reg.stampUrl || "";
    document.getElementById("regFormIsActive").checked = (reg.isActive !== false);
    if (tplSelect && reg.defaultTemplateId) tplSelect.value = reg.defaultTemplateId;
  } else {
    document.getElementById("regModalTitle").textContent = "Ø¥Ø¶Ø§ÙØ© Ø³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ø¬Ø¯ÙŠØ¯";
    document.getElementById("regFormCode").value = "CR-0" + (COMMERCIAL_REGISTERS_LIST.length + 1);
    document.getElementById("regFormCode").readOnly = false;
    document.getElementById("regFormPrefix").value = "R" + (COMMERCIAL_REGISTERS_LIST.length + 1);
    document.getElementById("regFormTaxRegime").value = "IFU";
    document.getElementById("regFormDefaultTva").value = "19.0";
    document.getElementById("regFormIsActive").checked = true;
    document.getElementById("regFormLogoUrl").value = "/assets/img/logo-transparent.png";
  }

  const modal = document.getElementById("commercialRegisterModal");
  if (modal) modal.classList.remove("hidden");
}

function closeRegisterModal() {
  const m = document.getElementById("commercialRegisterModal");
  if (m) m.classList.add("hidden");
}

async function submitRegisterModal(e) {
  e.preventDefault();
  const id = document.getElementById("regFormId").value;
  const tplVal = document.getElementById("regFormDefaultTemplateId")?.value;

  const payload = {
    code: document.getElementById("regFormCode").value.trim().toUpperCase(),
    invoicePrefix: document.getElementById("regFormPrefix").value.trim().toUpperCase(),
    tradeName: document.getElementById("regFormTradeName").value.trim(),
    tradeNameAr: document.getElementById("regFormTradeNameAr").value.trim() || null,
    rcNumber: document.getElementById("regFormRc").value.trim(),
    nifNumber: document.getElementById("regFormNif").value.trim(),
    nisNumber: document.getElementById("regFormNis").value.trim() || null,
    aiNumber: document.getElementById("regFormAi").value.trim() || null,
    taxRegime: document.getElementById("regFormTaxRegime").value,
    defaultTvaRate: parseFloat(document.getElementById("regFormDefaultTva").value) || 0,
    address: document.getElementById("regFormAddress").value.trim() || null,
    phone: document.getElementById("regFormPhone").value.trim() || null,
    email: document.getElementById("regFormEmail").value.trim() || null,
    bankDetails: document.getElementById("regFormBankDetails").value.trim() || null,
    defaultThermalPrinter: document.getElementById("regFormThermalPrinter").value.trim() || null,
    defaultA4Printer: document.getElementById("regFormA4Printer").value.trim() || null,
    logoUrl: document.getElementById("regFormLogoUrl").value.trim() || null,
    stampUrl: document.getElementById("regFormStampUrl").value.trim() || null,
    defaultTemplateId: tplVal ? Number(tplVal) : null,
    isActive: document.getElementById("regFormIsActive").checked
  };

  const btn = document.getElementById("regFormSubmitBtn");
  if (btn) btn.disabled = true;

  try {
    if (id) {
      await Api.put("/api/commercial-registers/" + id, payload);
      toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø¨Ù†Ø¬Ø§Ø­", "success");
    } else {
      await Api.post("/api/commercial-registers", payload);
      toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
    }
    closeRegisterModal();
    await loadCommercialRegistersTab();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ø³Ø¬Ù„: " + err.message, "error");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function toggleRegisterActive(id, isActive) {
  try {
    const reg = COMMERCIAL_REGISTERS_LIST.find(x => x.id === id);
    if (!reg) return;
    await Api.put("/api/commercial-registers/" + id, { ...reg, isActive });
    toast(`ØªÙ… ${isActive ? 'ØªÙØ¹ÙŠÙ„' : 'ØªØ¹Ø·ÙŠÙ„'} Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ ${reg.code}`, "info");
    await loadCommercialRegistersTab();
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ ØªØºÙŠÙŠØ± Ø­Ø§Ù„Ø© Ø§Ù„Ø³Ø¬Ù„: " + err.message, "error");
    await loadCommercialRegistersTab();
  }
}

async function setRegisterDefault(id) {
  try {
    await Api.post(`/api/commercial-registers/${id}/set-default`);
    toast("ØªÙ… ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadCommercialRegistersTab();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

// =========================================================================
// 2. Invoice Templates & Visual Live Designer (Â«ØªØ®ØµÙŠØµ ØªØµÙ…ÙŠÙ… Ø§Ù„ÙØ§ØªÙˆØ±Ø©Â»)
// =========================================================================

let INVOICE_TEMPLATES_LIST = [];
let CURRENT_EDITING_TEMPLATE = null;
let CURRENT_PREVIEW_SOURCE = "SAMPLE";
let RECENT_SALES_CACHE = [];
let PREVIEW_ZOOM = 1.0;

async function initCommercialDocsTab() {
  if (!COMMERCIAL_REGISTERS_LIST || !COMMERCIAL_REGISTERS_LIST.length) {
    try {
      COMMERCIAL_REGISTERS_LIST = await Api.get("/api/commercial-registers") || [];
    } catch (e) { /* ignore */ }
  }
  await loadInvoiceTemplatesList();
  await loadRecentSalesForPreview();
}

async function loadInvoiceTemplatesList() {
  const area = document.getElementById("invoiceTemplatesListArea");
  if (!area) return;

  try {
    INVOICE_TEMPLATES_LIST = await Api.get("/api/invoice-templates") || [];
    if (!INVOICE_TEMPLATES_LIST.length) {
      area.innerHTML = '<div class="empty-state">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù‚ÙˆØ§Ù„Ø¨ ÙÙˆØ§ØªÙŠØ± Ù…Ø³Ø¬Ù„Ø©</div>';
      return;
    }

    const cards = INVOICE_TEMPLATES_LIST.map(t => {
      const isDef = Boolean(t.defaultTemplate ?? t.isDefault);
      const isSys = Boolean(t.systemTemplate ?? t.isSystem);
      const isSelected = CURRENT_EDITING_TEMPLATE && CURRENT_EDITING_TEMPLATE.id === t.id;
      const paperBadgeColor = t.paperSize === "A4" ? "#1e40af" : (t.paperSize === "80mm" ? "#047857" : "#0d9488");
      return `
        <div class="invoice-template-card" data-id="${t.id}" style="background:#ffffff; border:${isSelected ? '2px solid var(--primary)' : '1px solid var(--border)'}; border-radius:8px; padding:12px; box-shadow:${isSelected ? '0 0 0 2px rgba(37,99,235,0.2)' : 'var(--shadow)'}; transition:all 0.2s;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
            <div>
              <strong style="font-size:14px; color:#1e293b;">${escapeHtml(t.name)}</strong>
              <div style="font-size:11px; font-family:'Almarai'; color:#64748b;">${escapeHtml(t.code)}</div>
            </div>
            <div style="display:flex; gap:4px; align-items:center;">
              <span class="badge" style="background:${paperBadgeColor}15; color:${paperBadgeColor}; font-weight:700; font-size:11px;">
                ${escapeHtml(t.paperSize)}
              </span>
              ${isDef ? '<span class="badge badge-success" style="font-size:10px;">â­ Ø§ÙØªØ±Ø§Ø¶ÙŠ</span>' : ''}
            </div>
          </div>

          <div style="font-size:11px; color:#64748b; margin-bottom:12px;">
            <span>Ø§Ù„Ù…Ø³ØªÙ†Ø¯: <strong>${escapeHtml(t.docType || 'ALL')}</strong></span> â€¢ 
            <span>Ø§Ù„Ø¥ØµØ¯Ø§Ø±: v${t.version || 1}</span>
            ${isSys ? ' â€¢ <span style="color:#0284c7; font-weight:700;">Ù‚Ø§Ù„Ø¨ Ù†Ø¸Ø§Ù… Ù…Ø­Ù…ÙŠ</span>' : ''}
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; border-top:1px dashed #e2e8f0; padding-top:8px;">
            <button type="button" class="btn btn-primary" style="padding:4px 8px; font-size:11px;" onclick="loadTemplateIntoCustomizer(${t.id}, true)">
              ðŸŽ¨ ØªØ¹Ø¯ÙŠÙ„ ÙÙŠ Ø§Ù„Ù…ØµÙ…Ù…
            </button>
            ${!isDef ? `
              <button type="button" class="btn btn-outline" style="padding:4px 8px; font-size:11px;" onclick="setInvoiceTemplateDefault(${t.id})">
                â­ ØªØ¹ÙŠÙŠÙ† ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ
              </button>
            ` : ''}
            <button type="button" class="btn btn-outline" style="padding:4px 8px; font-size:11px;" onclick="duplicateInvoiceTemplate(${t.id})" title="Ø§Ø³ØªÙ†Ø³Ø§Ø® Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø§Ù„Ø¨">
              ðŸ“‹ Ø§Ø³ØªÙ†Ø³Ø§Ø®
            </button>
            <button type="button" class="btn btn-outline" style="padding:4px 8px; font-size:11px;" onclick="exportInvoiceTemplateJson(${t.id})" title="ØªØµØ¯ÙŠØ± ÙƒÙ…Ù„Ù JSON">
              ðŸ“¤ ØªØµØ¯ÙŠØ±
            </button>
            ${!isDef ? `
              <button type="button" class="btn btn-danger" style="padding:4px 8px; font-size:11px;" onclick="deleteInvoiceTemplate(${t.id})" title="Ø­Ø°Ù Ø§Ù„Ù‚Ø§Ù„Ø¨">
                ðŸ—‘ï¸ Ø­Ø°Ù
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join("");

    area.innerHTML = `
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap:12px;">
        ${cards}
      </div>
    `;

    // Automatically load active or first template into customizer if none selected
    if (!CURRENT_EDITING_TEMPLATE && INVOICE_TEMPLATES_LIST.length > 0) {
      const def = INVOICE_TEMPLATES_LIST.find(x => x.defaultTemplate || x.isDefault) || INVOICE_TEMPLATES_LIST[0];
      loadTemplateIntoCustomizer(def.id, false);
    }
  } catch (err) {
    area.innerHTML = `<div class="alert alert-danger">Ø®Ø·Ø£ ÙÙŠ ØªØ­Ù…ÙŠÙ„ Ù‚ÙˆØ§Ù„Ø¨ Ø§Ù„ÙÙˆØ§ØªÙŠØ±: ${escapeHtml(err.message)}</div>`;
  }
}

async function loadRecentSalesForPreview() {
  try {
    const res = await Api.get("/api/sales?page=0&size=10");
    RECENT_SALES_CACHE = (res && res.content) || [];
    const sel = document.getElementById("previewActualSaleSelect");
    if (sel && RECENT_SALES_CACHE.length > 0) {
      sel.innerHTML = RECENT_SALES_CACHE.map(s => `
        <option value="${s.id}">${escapeHtml(s.saleNumber)} - ${escapeHtml(s.customerName || 'Ù†Ù‚Ø¯ÙŠ')} (${formatNumber(s.total)} DA)</option>
      `).join("");
    }
  } catch (e) { /* ignore */ }
}

function loadTemplateIntoCustomizer(templateId, shouldScroll = false) {
  const tpl = INVOICE_TEMPLATES_LIST.find(x => x.id === templateId);
  if (!tpl) return;

  CURRENT_EDITING_TEMPLATE = JSON.parse(JSON.stringify(tpl));

  // Update card highlighting in list
  document.querySelectorAll(".invoice-template-card").forEach(card => {
    const isSelected = card.dataset.id === String(templateId);
    card.style.border = isSelected ? "2px solid var(--primary)" : "1px solid var(--border)";
    card.style.boxShadow = isSelected ? "0 0 0 2px rgba(37,99,235,0.2)" : "var(--shadow)";
  });

  // Mount the Office-Grade Word-like Interactive Visual Editor
  if (typeof InvoiceVisualEditor !== "undefined" && typeof InvoiceVisualEditor.init === "function") {
    InvoiceVisualEditor.init("visualCustomizerMountArea", CURRENT_EDITING_TEMPLATE);
  }

  // Scroll to customizer area smoothly if requested
  if (shouldScroll) {
    document.getElementById("visualCustomizerMountArea")?.scrollIntoView({ behavior: 'smooth' });
  }
}

function setCustAccentColor(color) {
  setVal("custAccentColor", color);
  onTemplateCustomizerInputChanged();
}

function onTemplateCustomizerInputChanged() {
  const fs = document.getElementById("custFontSize")?.value;
  if (fs) setHtml("custFontSizeVal", fs);

  const lw = document.getElementById("custLogoWidth")?.value;
  if (lw) setHtml("custLogoWidthVal", lw);

  const op = document.getElementById("custWmOpacity")?.value;
  if (op) setHtml("custWmOpacityVal", op + "%");

  const ws = document.getElementById("custWmSize")?.value;
  if (ws) setHtml("custWmSizeVal", ws);

  renderTemplateCustomizerPreview();
}

function buildConfigFromCustomizerInputs() {
  const wmOpacity = (parseFloat(document.getElementById("custWmOpacity")?.value) || 5) / 100;
  const wmSize = parseInt(document.getElementById("custWmSize")?.value) || 380;
  const existingConfig = (CURRENT_EDITING_TEMPLATE && parseJsonSafe(CURRENT_EDITING_TEMPLATE.configJson, {})) || {};

  return {
    paperSize: document.getElementById("custPaperSize")?.value || existingConfig.paperSize || "A4",
    fontFamily: document.getElementById("custFontFamily")?.value || existingConfig.fontFamily || "Cairo",
    fontSize: parseInt(document.getElementById("custFontSize")?.value) || existingConfig.fontSize || 12,
    headerFontSize: existingConfig.headerFontSize || 20,
    density: document.getElementById("custDensity")?.value || existingConfig.density || "normal",
    lineHeight: document.getElementById("custDensity")?.value === "compact" ? 1.2 : (existingConfig.lineHeight || 1.5),
    accentColor: document.getElementById("custAccentColor")?.value || existingConfig.accentColor || "#1e40af",
    backgroundColor: existingConfig.backgroundColor || "#ffffff",
    direction: existingConfig.direction || "rtl",
    headerLayout: existingConfig.headerLayout || "logo-right-name-left",
    dateFormat: existingConfig.dateFormat || "dd/MM/yyyy",
    showLogo: document.getElementById("custShowLogo")?.checked !== false,
    logoUrl: document.getElementById("custLogoUrl")?.value.trim() || existingConfig.logoUrl || "/assets/img/librairiepro_book_logo_transparent.png",
    logoPosition: existingConfig.logoPosition || "right",
    logoWidth: parseInt(document.getElementById("custLogoWidth")?.value) || existingConfig.logoWidth || 180,
    showStoreName: document.getElementById("custShowStoreName")?.checked !== false,
    showAddress: document.getElementById("custShowAddress")?.checked !== false,
    showPhone: document.getElementById("custShowAddress")?.checked !== false,
    showLegalDetails: document.getElementById("custShowLegalDetails")?.checked !== false,
    showDocTitle: true,
    showDocNumber: document.getElementById("custShowDocNumber")?.checked !== false,
    showDate: document.getElementById("custShowDate")?.checked !== false,
    showTime: true,
    showCustomer: document.getElementById("custShowCustomer")?.checked !== false,
    showSubtotal: document.getElementById("custShowSubtotal")?.checked !== false,
    showDiscount: document.getElementById("custShowDiscount") ? document.getElementById("custShowDiscount").checked : (existingConfig.showDiscount !== false),
    showTax: document.getElementById("custShowTax")?.checked !== false,
    showGrandTotal: true,
    showPaidChange: document.getElementById("custShowPaidChange")?.checked !== false,
    showPaidAmount: true,
    showRemainingAmount: true,
    showTafqeet: document.getElementById("custShowTafqeet")?.checked !== false,
    showNotes: true,
    showBankDetails: document.getElementById("custShowBankDetails")?.checked !== false,
    showStamp: document.getElementById("custShowStamp")?.checked !== false,
    stampUrl: existingConfig.stampUrl || "/assets/img/librairiepro_stamp_transparent.png",
    showQr: document.getElementById("custShowQr") ? document.getElementById("custShowQr").checked : (existingConfig.showQr !== false),
    qrPosition: existingConfig.qrPosition || "footer",
    qrValueSource: existingConfig.qrValueSource || "invoiceVerificationPayload",
    showBarcode: document.getElementById("custShowBarcode") ? document.getElementById("custShowBarcode").checked : (existingConfig.showBarcode !== false),
    barcode: Object.assign({
      enabled: true,
      format: "CODE128",
      valueSource: "invoiceNumber",
      position: "footer",
      displayValue: true,
      height: 48,
      widthScale: 2
    }, existingConfig.barcode || {}),
    showFooter: true,
    footerMessage: document.getElementById("custFooterMessage")?.value.trim() || existingConfig.footerMessage || "ÙØ§ØªÙˆØ±Ø© Ù…Ø­Ø±Ø±Ø© Ø¨Ø§Ù„Ø¯ÙŠÙ†Ø§Ø± Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±ÙŠ - Ø´ÙƒØ±Ø§Ù‹ Ù„ØªØ¹Ø§Ù…Ù„ÙƒÙ… Ù…Ø¹ Ù…Ø¤Ø³Ø³ØªÙ†Ø§",
    watermark: Object.assign({
      enabled: true,
      opacity: 0.05,
      size: 380,
      imageUrl: "/assets/img/librairiepro_book_logo_transparent.png",
      position: "center",
      behindContent: true,
      preserveAspectRatio: true
    }, existingConfig.watermark || {}, {
      enabled: document.getElementById("custWatermarkEnabled")?.checked !== false,
      opacity: wmOpacity,
      size: wmSize
    }),
    columns: {
      sku: document.getElementById("custColSku")?.checked !== false,
      name: true,
      unit: document.getElementById("custColUnit")?.checked === true,
      qty: true,
      unitPrice: document.getElementById("custColPrice")?.checked !== false,
      discount: document.getElementById("custColDiscount")?.checked === true,
      tax: document.getElementById("custColTax")?.checked !== false,
      total: true
    }
  };
}

function getSampleSaleData(type = "NORMAL") {
  if (type === "LONG") {
    const items = [
      { productId: 1, productSku: "BOK-001", productName: "Ø¯ÙØªØ± 100 ØµÙØ­Ø© Ù…Ø³Ø·Ø± 24Ã—32", quantity: 15, unitPrice: 150.0, discount: 0, taxRate: 19.0, lineTotal: 2250.0 },
      { productId: 2, productSku: "BOK-002", productName: "Ø¯ÙØªØ± 200 ØµÙØ­Ø© Ø£Ø¹Ù…Ø§Ù„ ØªØ·Ø¨ÙŠÙ‚ÙŠØ©", quantity: 10, unitPrice: 280.0, discount: 0, taxRate: 19.0, lineTotal: 2800.0 },
      { productId: 3, productSku: "PEN-002", productName: "Ù‚Ù„Ù… Ø¬Ø§Ù Ø£Ø²Ø±Ù‚ ÙØ§Ø®Ø± (Ø¹Ù„Ø¨Ø© 50 Ù‚Ù„Ù…)", quantity: 4, unitPrice: 950.0, discount: 50.0, taxRate: 19.0, lineTotal: 3750.0 },
      { productId: 4, productSku: "PEN-008", productName: "Ø¹Ù„Ø¨Ø© Ø£Ù‚Ù„Ø§Ù… Ø±ØµØ§Øµ Ø®Ø´Ø¨ÙŠØ© HB", quantity: 12, unitPrice: 320.0, discount: 0, taxRate: 19.0, lineTotal: 3840.0 },
      { productId: 5, productSku: "ERO-001", productName: "Ù…Ù…Ø­Ø§Ø© Ø¨ÙŠØ¶Ø§Ø¡ ØºÙŠØ± ÙƒØ§Ø´Ø·Ø©", quantity: 30, unitPrice: 35.0, discount: 0, taxRate: 19.0, lineTotal: 1050.0 },
      { productId: 6, productSku: "PAP-020", productName: "Ø±Ø²Ù…Ø© ÙˆØ±Ù‚ Ø·Ø¨Ø§Ø¹Ø© A4 80g ÙØ§Ø®Ø± (500 ÙˆØ±Ù‚Ø©)", quantity: 8, unitPrice: 650.0, discount: 0, taxRate: 19.0, lineTotal: 5200.0 },
      { productId: 7, productSku: "CAL-001", productName: "Ø¢Ù„Ø© Ø­Ø§Ø³Ø¨Ø© Ø¹Ù„Ù…ÙŠØ© Casio fx-82", quantity: 3, unitPrice: 2400.0, discount: 100.0, taxRate: 19.0, lineTotal: 7100.0 },
      { productId: 8, productSku: "RUL-005", productName: "Ù…Ø³Ø·Ø±Ø© Ø­Ø¯ÙŠØ¯ÙŠØ© ØºÙŠØ± Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„ØµØ¯Ø£ 30 Ø³Ù…", quantity: 15, unitPrice: 85.0, discount: 0, taxRate: 19.0, lineTotal: 1275.0 },
      { productId: 9, productSku: "COL-012", productName: "Ø¹Ù„Ø¨Ø© Ø£Ù„ÙˆØ§Ù† Ø®Ø´Ø¨ÙŠØ© Ù…Ø§Ø¦ÙŠØ© 24 Ù„ÙˆÙ†Ø§Ù‹", quantity: 6, unitPrice: 420.0, discount: 0, taxRate: 19.0, lineTotal: 2520.0 },
      { productId: 10, productSku: "GLU-003", productName: "Ù„Ø§ØµÙ‚ Ù…Ø¯Ø±Ø³ÙŠ Ø³Ø§Ø¦Ù„ 100 Ù…Ù„", quantity: 20, unitPrice: 60.0, discount: 0, taxRate: 19.0, lineTotal: 1200.0 },
      { productId: 11, productSku: "SCI-002", productName: "Ù…Ù‚Øµ Ø£ÙˆØ±Ø§Ù‚ Ø°Ùˆ Ø­ÙˆØ§Ù Ø¯Ø§Ø¦Ø±ÙŠØ© Ø¢Ù…Ù†Ø©", quantity: 10, unitPrice: 120.0, discount: 0, taxRate: 19.0, lineTotal: 1200.0 },
      { productId: 12, productSku: "FIL-010", productName: "Ù…ØµÙ†Ù ÙˆØ«Ø§Ø¦Ù‚ Ø¨Ù„Ø§Ø³ØªÙŠÙƒÙŠ ÙƒØ¨ÙŠØ± (Classeur A4)", quantity: 14, unitPrice: 350.0, discount: 0, taxRate: 19.0, lineTotal: 4900.0 },
      { productId: 13, productSku: "STP-001", productName: "Ø¯Ø¨Ø§Ø³Ø© Ù…ÙƒØªØ¨ÙŠØ© Ù…Ø¹ Ø¹Ù„Ø¨Ø© Ø¯Ø¨Ø§Ø¨ÙŠØ³", quantity: 5, unitPrice: 450.0, discount: 0, taxRate: 19.0, lineTotal: 2250.0 },
      { productId: 14, productSku: "MKR-004", productName: "Ù…Ø¬Ù…ÙˆØ¹Ø© Ø£Ù‚Ù„Ø§Ù… ØªØ®Ø·ÙŠØ· Ø³Ø¨ÙˆØ±Ø© Ø¨ÙŠØ¶Ø§Ø¡ (4 Ø£Ù„ÙˆØ§Ù†)", quantity: 8, unitPrice: 380.0, discount: 0, taxRate: 19.0, lineTotal: 3040.0 },
      { productId: 15, productSku: "HLT-006", productName: "Ø·Ù‚Ù… Ø£Ù‚Ù„Ø§Ù… ØªØ¸Ù„ÙŠÙ„ Ù…Ù„ÙˆÙ†Ø© ÙÙˆØ³ÙÙˆØ±ÙŠØ© (Fluo)", quantity: 10, unitPrice: 290.0, discount: 0, taxRate: 19.0, lineTotal: 2900.0 },
      { productId: 16, productSku: "NOT-002", productName: "Ø¯ÙØªØ± Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø¬ÙŠØ¨ Ø°Ùˆ ØºÙ„Ø§Ù Ø¬Ù„Ø¯ÙŠ", quantity: 7, unitPrice: 220.0, discount: 0, taxRate: 19.0, lineTotal: 1540.0 },
      { productId: 17, productSku: "ENV-050", productName: "Ø£Ø¸Ø±ÙØ© Ø¨Ø±ÙŠØ¯ÙŠØ© C5 (Ø­Ø²Ù…Ø© 50 Ø¸Ø±Ù)", quantity: 4, unitPrice: 250.0, discount: 0, taxRate: 19.0, lineTotal: 1000.0 },
      { productId: 18, productSku: "BAG-001", productName: "Ø­Ù‚ÙŠØ¨Ø© Ø£Ù‚Ù„Ø§Ù… ÙˆÙ…Ø³ØªÙ„Ø²Ù…Ø§Øª Ù…Ø¯Ø±Ø³ÙŠØ©", quantity: 6, unitPrice: 550.0, discount: 0, taxRate: 19.0, lineTotal: 3300.0 },
      { productId: 19, productSku: "COR-001", productName: "Ø´Ø±ÙŠØ· ØªØµØ­ÙŠØ­ Ø£Ø®Ø·Ø§Ø¡ Ø¬Ø§Ù (Blanco Tape)", quantity: 18, unitPrice: 90.0, discount: 0, taxRate: 19.0, lineTotal: 1620.0 },
      { productId: 20, productSku: "TAP-002", productName: "Ø´Ø±ÙŠØ· Ù„Ø§ØµÙ‚ Ø´ÙØ§Ù Ø¹Ø±ÙŠØ¶ Ù„Ù„ØªØºÙ„ÙŠÙ", quantity: 12, unitPrice: 110.0, discount: 0, taxRate: 19.0, lineTotal: 1320.0 }
    ];
    const subtotal = items.reduce((s, i) => s + (i.unitPrice * i.quantity - (i.discount || 0)), 0);
    const taxAmount = Math.round(subtotal * 0.19 * 100) / 100;
    const total = subtotal + taxAmount;
    return {
      id: 102,
      saleNumber: "R1-FV-2025-0089",
      createdAt: "2025-05-10T11:20:00",
      customerName: "Ù…Ø¤Ø³Ø³Ø© Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ±Ø¨ÙŠØ© ÙˆØ§Ù„ØªØ¹Ù„ÙŠÙ… (Ã‰tablissement)",
      customerPhone: "029 88 12 40",
      customerAddress: "Ø­ÙŠ Ø§Ù„Ù†ÙˆØ±ØŒ Ø§Ù„Ù…Ù†ÙŠØ¹Ø© - ÙˆÙ„Ø§ÙŠØ© Ø§Ù„Ù…Ù†ÙŠØ¹Ø©",
      customerNif: "001947281948571",
      customerNumber: "CL-0018",
      paymentMethod: "Ø´ÙŠÙƒ Ø¨Ù†ÙƒÙŠ ChÃ¨que",
      subtotal: subtotal,
      discountAmount: 150.0,
      taxAmount: taxAmount,
      shippingAmount: 0.0,
      total: total,
      paidAmount: total,
      changeAmount: 0.0,
      docType: "FV",
      items: items
    };
  }

  return {
    id: 101,
    saleNumber: "R1-FV-2025-0042",
    createdAt: "2025-04-27T14:32:00",
    customerName: "Ø´Ø±ÙƒØ© Ø§Ù„ØªÙˆØ± Ù„Ù„ØªØ¬Ø§Ø±Ø©",
    customerPhone: "021 98 76 54",
    customerAddress: "12 Ø´Ø§Ø±Ø¹ Ø§Ù„Ù…Ø¬Ø§Ù‡Ø¯ÙŠÙ† - Ø§Ù„Ø¬Ø²Ø§Ø¦Ø± Ø§Ù„Ø¹Ø§ØµÙ…Ø©",
    customerNif: "000123456789012",
    customerNumber: "CL-0005",
    paymentMethod: "Ù†Ù‚Ø¯ÙŠ CASH",
    subtotal: 4350.0,
    discountAmount: 0.0,
    taxAmount: 532.50,
    shippingAmount: 0.0,
    total: 4882.50,
    paidAmount: 5000.0,
    changeAmount: 117.50,
    docType: "FV",
    items: [
      { productId: 1, productSku: "BOK-001", productName: "Ø¯ÙØªØ± 100 ØµÙØ­Ø©", quantity: 10, unitPrice: 150.0, discount: 0, taxRate: 19.0, lineTotal: 1500.0 },
      { productId: 2, productSku: "PEN-002", productName: "Ù‚Ù„Ù… Ø¬Ø§Ù Ø£Ø²Ø±Ù‚", quantity: 20, unitPrice: 45.0, discount: 0, taxRate: 19.0, lineTotal: 900.0 },
      { productId: 3, productSku: "PEN-008", productName: "Ø¹Ù„Ø¨Ø© Ø£Ù‚Ù„Ø§Ù… Ø±ØµØ§Øµ", quantity: 5, unitPrice: 320.0, discount: 0, taxRate: 19.0, lineTotal: 1600.0 },
      { productId: 4, productSku: "ERO-001", productName: "Ù…Ù…Ø­Ø§Ø©", quantity: 10, unitPrice: 35.0, discount: 0, taxRate: 19.0, lineTotal: 350.0 }
    ]
  };
}

async function renderTemplateCustomizerPreview() {
  const sheet = document.getElementById("templateVisualPreviewSheet");
  if (!sheet) return;

  const cfg = buildConfigFromCustomizerInputs();
  const sampleSize = document.getElementById("previewSampleSizeSelect")?.value || "NORMAL";
  let saleData = getSampleSaleData(sampleSize);

  if (CURRENT_PREVIEW_SOURCE === "ACTUAL") {
    const sel = document.getElementById("previewActualSaleSelect");
    if (sel && sel.value) {
      try {
        const fetched = await Api.get("/api/sales/" + sel.value);
        if (fetched) saleData = fetched;
      } catch (e) { /* fallback */ }
    }
  }

  const reg = (COMMERCIAL_REGISTERS_LIST && COMMERCIAL_REGISTERS_LIST[0]) || {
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
    logoUrl: cfg.logoUrl || "/assets/img/librairiepro_book_logo_transparent.png",
    stampUrl: cfg.stampUrl || "/assets/img/librairiepro_stamp_transparent.png"
  };

  const html = (cfg.paperSize === "A4")
    ? buildSaleA4(saleData, { templateConfig: cfg, register: reg, isInteractivePreview: true })
    : buildSaleThermal(saleData, { templateConfig: cfg, register: reg, size: cfg.paperSize === "58mm" ? "58" : "80", isInteractivePreview: true });

  sheet.innerHTML = html;
}

window.toggleCustomizerBlock = function(inputId) {
  const el = document.getElementById(inputId);
  if (el) {
    el.checked = !el.checked;
    onTemplateCustomizerInputChanged();
    const action = el.checked ? "Ø¥Ø¸Ù‡Ø§Ø±" : "Ø¥Ø®ÙØ§Ø¡ / Ø­Ø°Ù Ù…Ù† Ø§Ù„Ø¹Ø±Ø¶";
    toast(`ØªÙ… ${action} Ø§Ù„Ø¹Ù†ØµØ± Ø¨Ù†Ø¬Ø§Ø­`, "info");
  }
};

function applyJsonToCurrentCustomizer() {
  const raw = document.getElementById("templateImportJsonText")?.value.trim();
  if (!raw) {
    toast("ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ù…Ø­ØªÙˆÙ‰ JSON Ø£ÙˆÙ„Ø§Ù‹", "warning");
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    toast("ØµÙŠØºØ© JSON ØºÙŠØ± ØµØ§Ù„Ø­Ø©: " + e.message, "error");
    return;
  }
  const cfg = parsed.config || parsed;
  if (!CURRENT_EDITING_TEMPLATE) {
    CURRENT_EDITING_TEMPLATE = {
      id: 0,
      code: parsed.code || "MODERN_A4",
      name: parsed.name || "Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¹ØµØ±ÙŠ A4",
      paperSize: parsed.paperSize || (cfg.paperSize || "A4"),
      docType: parsed.docType || "SALE",
      configJson: JSON.stringify(cfg)
    };
  } else {
    CURRENT_EDITING_TEMPLATE.configJson = JSON.stringify(cfg);
    if (parsed.name) CURRENT_EDITING_TEMPLATE.name = parsed.name;
    if (parsed.code) CURRENT_EDITING_TEMPLATE.code = parsed.code;
    if (parsed.paperSize) CURRENT_EDITING_TEMPLATE.paperSize = parsed.paperSize;
  }
  loadTemplateIntoCustomizer(CURRENT_EDITING_TEMPLATE.id, false);
  closeImportTemplateModal();
  toast("ØªÙ… ØªØ·Ø¨ÙŠÙ‚ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª JSON Ø¨Ù†Ø¬Ø§Ø­ ÙÙŠ Ø§Ù„Ù…ØµÙ…Ù… ÙˆØ§Ù„Ù…Ø¹Ø§ÙŠÙ†Ø©!", "success");
}

function setCustomizerPreviewSource(source) {
  CURRENT_PREVIEW_SOURCE = source;
  const sel = document.getElementById("previewActualSaleSelect");
  if (sel) {
    sel.style.display = (source === "ACTUAL") ? "inline-block" : "none";
  }
  renderTemplateCustomizerPreview();
}

function setCustomizerPreviewZoom(zoom) {
  PREVIEW_ZOOM = zoom;
  const wrapper = document.getElementById("templatePreviewScaleWrapper");
  if (wrapper) {
    wrapper.style.transform = `scale(${zoom})`;
  }
}

async function saveCurrentCustomizedTemplate() {
  if (!CURRENT_EDITING_TEMPLATE) {
    toast("Ù„Ù… ÙŠØªÙ… Ø§Ø®ØªÙŠØ§Ø± Ø£ÙŠ Ù‚Ø§Ù„Ø¨ Ù„Ø­ÙØ¸Ù‡", "warning");
    return;
  }

  const cfg = buildConfigFromCustomizerInputs();
  const payload = {
    code: CURRENT_EDITING_TEMPLATE.code,
    name: CURRENT_EDITING_TEMPLATE.name,
    paperSize: cfg.paperSize,
    commercialRegisterId: CURRENT_EDITING_TEMPLATE.commercialRegisterId || null,
    docType: CURRENT_EDITING_TEMPLATE.docType || "ALL",
    active: CURRENT_EDITING_TEMPLATE.active !== false && CURRENT_EDITING_TEMPLATE.isActive !== false,
    defaultTemplate: Boolean(CURRENT_EDITING_TEMPLATE.defaultTemplate ?? CURRENT_EDITING_TEMPLATE.isDefault),
    configJson: JSON.stringify(cfg)
  };

  try {
    const updated = await Api.put("/api/invoice-templates/" + CURRENT_EDITING_TEMPLATE.id, payload);
    toast("ØªÙ… Ø­ÙØ¸ ÙˆØªØ­Ø¯ÙŠØ« Ù‚Ø§Ù„Ø¨ Ø§Ù„ÙÙˆØ§ØªÙŠØ± Ø¨Ù†Ø¬Ø§Ø­!", "success");
    CURRENT_EDITING_TEMPLATE.configJson = JSON.stringify(cfg);
    await loadInvoiceTemplatesList();
    if (updated && updated.id) {
      loadTemplateIntoCustomizer(updated.id, false);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø­ÙØ¸ Ø§Ù„Ù‚Ø§Ù„Ø¨: " + err.message, "error");
  }
}

function printCurrentCustomizerPreview() {
  const sheet = document.getElementById("templateVisualPreviewSheet");
  if (!sheet || !sheet.innerHTML.trim()) {
    toast("Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø¹Ø§ÙŠÙ†Ø© Ù…ØªØ§Ø­Ø© Ù„Ù„Ø·Ø¨Ø§Ø¹Ø© Ø­Ø§Ù„ÙŠØ§Ù‹", "warning");
    return;
  }

  try {
    if (typeof executeDirectPrint === "function") {
      executeDirectPrint(sheet.innerHTML);
    } else if (typeof openPrintWindow === "function") {
      openPrintWindow(sheet.innerHTML, { title: "Ù…Ø¹Ø§ÙŠÙ†Ø© Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠ" });
    } else {
      window.print();
    }
  } catch (err) {
    console.error("Test print error:", err);
    toast("ØªØ¹Ø°Ø± ØªØ´ØºÙŠÙ„ Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ØªØ¬Ø±ÙŠØ¨ÙŠØ©: " + err.message, "error");
  }
}

async function createNewInvoiceTemplate() {
  const name = prompt("Ø£Ø¯Ø®Ù„ Ø§Ø³Ù… Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¬Ø¯ÙŠØ¯:", "Ù‚Ø§Ù„Ø¨ Ù…Ø®ØµØµ " + (INVOICE_TEMPLATES_LIST.length + 1));
  if (!name || !name.trim()) return;

  const code = "TPL_" + Date.now().toString().slice(-6);
  const cfg = buildConfigFromCustomizerInputs();
  const payload = {
    code: code,
    name: name.trim(),
    paperSize: cfg.paperSize,
    docType: "ALL",
    active: true,
    defaultTemplate: false,
    configJson: JSON.stringify(cfg)
  };

  try {
    const created = await Api.post("/api/invoice-templates", payload);
    toast("ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø§Ù„Ø¬Ø¯ÙŠØ¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadInvoiceTemplatesList();
    if (created && created.id) {
      loadTemplateIntoCustomizer(created.id, true);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function duplicateInvoiceTemplate(id) {
  try {
    const cloned = await Api.post(`/api/invoice-templates/${id}/duplicate`);
    toast("ØªÙ… Ø§Ø³ØªÙ†Ø³Ø§Ø® Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadInvoiceTemplatesList();
    if (cloned && cloned.id) {
      loadTemplateIntoCustomizer(cloned.id, true);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø§Ø³ØªÙ†Ø³Ø§Ø® Ø§Ù„Ù‚Ø§Ù„Ø¨: " + err.message, "error");
  }
}

async function setInvoiceTemplateDefault(id) {
  try {
    await Api.post(`/api/invoice-templates/${id}/set-default`);
    toast("ØªÙ… ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ù‚Ø§Ù„Ø¨ ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù… Ø¨Ù†Ø¬Ø§Ø­", "success");
    await loadInvoiceTemplatesList();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deleteInvoiceTemplate(id) {
  if (!confirm("Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø­Ø°Ù Ù‡Ø°Ø§ Ø§Ù„Ù‚Ø§Ù„Ø¨ØŸ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø§Ù„ØªØ±Ø§Ø¬Ø¹ Ø¹Ù† Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡.")) return;
  try {
    await Api.del("/api/invoice-templates/" + id);
    toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ù‚Ø§Ù„Ø¨ Ø¨Ù†Ø¬Ø§Ø­", "success");
    if (CURRENT_EDITING_TEMPLATE && CURRENT_EDITING_TEMPLATE.id === id) {
      CURRENT_EDITING_TEMPLATE = null;
    }
    await loadInvoiceTemplatesList();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

function exportInvoiceTemplateJson(id) {
  const tpl = INVOICE_TEMPLATES_LIST.find(x => x.id === id);
  if (!tpl) return;

  const exportObj = {
    code: tpl.code,
    name: tpl.name,
    paperSize: tpl.paperSize,
    docType: tpl.docType,
    config: parseJsonSafe(tpl.configJson, {})
  };

  const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `Invoice-Template-${tpl.code}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`ØªÙ… ØªØµØ¯ÙŠØ± Ù‚Ø§Ù„Ø¨ "${tpl.name}" Ø¨Ù†Ø¬Ø§Ø­ Ø¨ØµÙŠØºØ© JSON`, "success");
}

function openImportTemplateModal() {
  const m = document.getElementById("templateImportModal");
  if (m) {
    document.getElementById("templateImportJsonText").value = "";
    document.getElementById("templateImportFileInput").value = "";
    m.classList.remove("hidden");
  }
}

function closeImportTemplateModal() {
  const m = document.getElementById("templateImportModal");
  if (m) m.classList.add("hidden");
}

function handleTemplateFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    document.getElementById("templateImportJsonText").value = evt.target.result;
  };
  reader.readAsText(file);
}

async function submitImportTemplateJson() {
  const raw = document.getElementById("templateImportJsonText")?.value.trim();
  if (!raw) {
    toast("ÙŠØ±Ø¬Ù‰ Ø¥Ø¯Ø®Ø§Ù„ Ø£Ùˆ Ø§Ø®ØªÙŠØ§Ø± Ù…Ù„Ù JSON ØµØ§Ù„Ø­", "warning");
    return;
  }

  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    toast("ØµÙŠØºØ© JSON ØºÙŠØ± ØµØ§Ù„Ø­Ø©: " + e.message, "error");
    return;
  }

  const name = parsed.name || ("Ù‚Ø§Ù„Ø¨ Ù…Ø³ØªÙˆØ±Ø¯ " + Date.now().toString().slice(-4));
  const code = (parsed.code || "IMP_" + Date.now().toString().slice(-6)).toUpperCase();
  const paperSize = parsed.paperSize || (parsed.config && parsed.config.paperSize) || "A4";
  const docType = parsed.docType || "ALL";
  const config = parsed.config || parsed;

  const payload = {
    code: code,
    name: name,
    paperSize: paperSize,
    docType: docType,
    active: true,
    defaultTemplate: Boolean(parsed.defaultTemplate || parsed.isDefault),
    configJson: typeof config === "string" ? config : JSON.stringify(config)
  };

  try {
    const created = await Api.post("/api/invoice-templates", payload);
    toast(`ØªÙ… Ø§Ø³ØªÙŠØ±Ø§Ø¯ ÙˆØ­ÙØ¸ Ø§Ù„Ù‚Ø§Ù„Ø¨ "${name}" Ø¨Ù†Ø¬Ø§Ø­!`, "success");
    closeImportTemplateModal();
    await loadInvoiceTemplatesList();
    if (created && created.id) {
      loadTemplateIntoCustomizer(created.id, true);
    }
  } catch (err) {
    toast("Ø®Ø·Ø£ ÙÙŠ Ø§Ø³ØªÙŠØ±Ø§Ø¯ Ø§Ù„Ù‚Ø§Ù„Ø¨: " + err.message, "error");
  }
}

// Helpers
function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val; }
function setHtml(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function setChecked(id, val) { const el = document.getElementById(id); if (el) el.checked = Boolean(val); }




