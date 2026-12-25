/* License client page */

async function loadLicenseStatus() {
  try {
    const status = await Api.get("/api/license/status");
    renderLicenseStatus(status);
  } catch (err) {
    document.getElementById("licenseArea").innerHTML =
      '<div class="alert alert-error">ÙØ´Ù„ Ø§Ù„ØªØ­Ù…ÙŠÙ„: ' + err.message + '</div>';
  }
}

function renderLicenseStatus(s) {
  const area = document.getElementById("licenseArea");
  const active = s.licenseActive;
  const color = active ? "success" : "danger";
  const badge = active ? "Ù†Ø´Ø·" : "ØºÙŠØ± Ù†Ø´Ø·";

  // Banner for remote disable
  let disableBanner = "";
  if (s.remoteDisabled) {
    disableBanner = `
      <div class="alert alert-error" style="background:#fee2e2; border:2px solid #dc2626; padding:20px; margin-bottom:24px; font-size:16px;">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-size:32px;">â›”</span>
          <div>
            <strong style="font-size:18px; color:#991b1b;">ØªÙ… ØªØ¹Ø·ÙŠÙ„ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</strong><br>
            <span style="color:#7f1d1d;">${escapeHtml(s.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ")}</span>
          </div>
        </div>
      </div>`;
  } else if (s.expired) {
    disableBanner = `
      <div class="alert alert-error" style="padding:20px; margin-bottom:24px;">
        <strong>âš ï¸ Ø§Ù†ØªÙ‡Ù‰ Ø§Ù„ØªØ±Ø®ÙŠØµ</strong><br>
        ÙŠØ±Ø¬Ù‰ ØªØ¬Ø¯ÙŠØ¯ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù„Ù„Ø§Ø³ØªÙ…Ø±Ø§Ø± ÙÙŠ Ø§Ø³ØªØ®Ø¯Ø§Ù… ÙƒØ§Ù…Ù„ Ø§Ù„Ù…ÙŠØ²Ø§Øª.
      </div>`;
  } else if (s.daysToExpiry !== undefined && s.daysToExpiry <= 30 && s.daysToExpiry >= 0) {
    disableBanner = `
      <div class="alert alert-info" style="background:#fef3c7; border-right:4px solid #f59e0b; padding:16px; margin-bottom:24px;">
        <strong>â° ØªÙ†Ø¨ÙŠÙ‡</strong> â€” ÙŠÙ†ØªÙ‡ÙŠ Ø§Ù„ØªØ±Ø®ÙŠØµ Ø®Ù„Ø§Ù„ <strong>${s.daysToExpiry} ÙŠÙˆÙ…</strong>.
      </div>`;
  }

  area.innerHTML = disableBanner + `
    <div class="kpi-grid" style="margin-bottom:16px;">
      <div class="kpi ${color}">
        <div class="kpi-label">Ø§Ù„Ø­Ø§Ù„Ø©</div>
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
        <div class="kpi-label">ØµØ§Ù„Ø­ Ø­ØªÙ‰ (offline)</div>
        <div class="kpi-value" style="font-size:14px;">${s.validUntil ? formatDate(s.validUntil) : "â€”"}</div>
      </div>
    </div>

    ${s.remoteDisabled ? `
      <div class="alert alert-error">
        <strong>âš ï¸ Ø§Ù„ØªØ±Ø®ÙŠØµ Ù…Ø¹Ø·Ù‘Ù„ Ù…Ù† Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©</strong><br>
        ${escapeHtml(s.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ")}
      </div>
    ` : ""}

    <div class="card">
      <div class="card-header">
        <div class="card-title">ØªÙØ§ØµÙŠÙ„</div>
        <button class="btn btn-outline" onclick="triggerHandshake()">ðŸ”„ ØªØ­Ø¯ÙŠØ«</button>
      </div>
      <table>
        <tr><td><strong>Installation ID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.installationId || "â€”")}</td></tr>
        <tr><td><strong>Hardware GUID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(s.hardwareGuid ? s.hardwareGuid.substring(0,16) + "..." : "â€”")}</td></tr>
        <tr><td><strong>Ù…ÙÙØ¹Ù‘Ù„ Ø¨Ù…ÙØªØ§Ø­</strong></td><td>${s.activated ? "âœ… Ù†Ø¹Ù…" : "â³ Ù„Ø§ (ÙˆØ¶Ø¹ ØªØ¬Ø±ÙŠØ¨ÙŠ)"}</td></tr>
        <tr><td><strong>Ø§Ù„ØªÙˆÙ‚ÙŠØ¹ Ø³Ù„ÙŠÙ…</strong></td><td>${s.signatureValid ? "âœ… Ù†Ø¹Ù…" : "âŒ Ù„Ø§"}</td></tr>
        <tr><td><strong>Ø¢Ø®Ø± Ù…ØµØ§ÙØ­Ø©</strong></td><td>${s.lastHandshakeAt ? formatDate(s.lastHandshakeAt) : "â€”"}</td></tr>
        <tr><td><strong>Ù†ØªÙŠØ¬Ø© Ø§Ù„Ù…ØµØ§ÙØ­Ø©</strong></td><td>${s.lastHandshakeSuccess ? "âœ… Ù†Ø§Ø¬Ø­Ø©" : "âŒ ÙØ§Ø´Ù„Ø©"}</td></tr>
        ${s.lastHandshakeError ? `<tr><td><strong>Ø§Ù„Ø®Ø·Ø£</strong></td><td style="color:var(--danger);">${escapeHtml(s.lastHandshakeError)}</td></tr>` : ""}
      </table>
    </div>

    <div class="card mt-2">
      <div class="card-header"><div class="card-title">Ø§Ù„Ù…ÙŠØ²Ø§Øª Ø§Ù„Ù…ØªØ§Ø­Ø© (${(s.unlockedFeatures || []).length})</div></div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${(s.unlockedFeatures || []).map(f => `<span class="badge badge-success">${escapeHtml(f)}</span>`).join("")}
      </div>
    </div>

    ${!s.activated ? `
      <div class="card mt-2">
        <div class="card-header" style="border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px;">
          <div style="display:flex; gap:12px; align-items:center;">
            <span style="font-size:24px;">ðŸ”‘</span>
            <div>
              <div class="card-title" style="font-size:18px; font-weight:800;">ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ (Ø±Ø®ØµØ© PRO)</div>
              <div style="font-size:13px; color:#64748b;">Ø§Ø®ØªØ± Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© Ø§Ù„Ù…Ù†Ø§Ø³Ø¨Ø© Ù„Ùƒ Ù„Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¯Ø§Ø¦Ù…</div>
            </div>
          </div>
        </div>

        <!-- Tab 1: Offline Activation (Recommended) -->
        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:18px; margin-bottom:20px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="badge badge-success" style="font-size:12px; padding:4px 10px;">âš¡ Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© 1 (Ø§Ù„Ù…ÙˆØµÙ‰ Ø¨Ù‡Ø§)</span>
              <strong style="font-size:16px; color:#0f172a;">Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø¨Ø¯ÙˆÙ† Ø¥Ù†ØªØ±Ù†Øª 100% (Ø£ÙˆÙÙ„Ø§ÙŠÙ†)</strong>
            </div>
            <span style="font-size:12px; color:#64748b;">Ù„Ø§ ÙŠØªØ·Ù„Ø¨ Ø£ÙŠ Ø§ØªØµØ§Ù„ Ø¨Ø´Ø¨ÙƒØ© Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª</span>
          </div>
          
          <div style="background:white; border:1px dashed #94a3b8; border-radius:8px; padding:12px 16px; margin-bottom:14px;">
            <div style="font-size:12px; color:#64748b; margin-bottom:4px;">ÙƒÙˆØ¯ Ø¬Ù‡Ø§Ø²Ùƒ Ø§Ù„Ù…Ø®ØµØµ (Installation Request Code):</div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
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
          <button class="btn btn-primary" style="padding:10px 24px; font-size:15px; font-weight:700; background:#2563eb;" onclick="activateLicenseOffline()">âš¡ ØªÙØ¹ÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬ Ø§Ù„Ø¢Ù† Ø£ÙˆÙÙ„Ø§ÙŠÙ†</button>
        </div>

        <!-- Tab 2: Online Activation -->
        <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:18px;">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
            <span class="badge" style="background:#e0f2fe; color:#0369a1; font-size:12px; padding:4px 10px;">ðŸŒ Ø§Ù„Ø·Ø±ÙŠÙ‚Ø© 2</span>
            <strong style="font-size:15px; color:#0f172a;">Ø§Ù„ØªÙØ¹ÙŠÙ„ Ø§Ù„ÙÙˆØ±ÙŠ Ø¹Ø¨Ø± Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª (Ù…ÙØªØ§Ø­ Ù…Ø¨Ø§Ø´Ø±)</strong>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Ù…ÙØªØ§Ø­ Ø§Ù„ØªØ±Ø®ÙŠØµ Ø§Ù„Ù…ØµØ±Ø­ Ø¨Ù‡:</label>
            <input class="form-control" id="activationKey" placeholder="LIB-XXXX-XXXX-XXXX" style="font-family:'Almarai'; letter-spacing:1px;">
          </div>
          <button class="btn btn-outline" style="padding:10px 24px; font-size:14px; font-weight:600;" onclick="activateLicense()">ðŸŒ ØªÙØ¹ÙŠÙ„ Ø¹Ø¨Ø± Ø§Ù„Ø¥Ù†ØªØ±Ù†Øª</button>
        </div>
      </div>
    ` : ""}

    <div class="card mt-2" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border: 1px solid rgba(255,255,255,0.12); color: white; box-shadow: 0 4px 20px rgba(0,0,0,0.2);">
      <div style="display:flex; align-items:center; gap:18px;">
        <img src="/assets/img/elgolea-dev-logo.png" alt="EL GOLEA DEV" style="width:58px; height:58px; border-radius:50%; box-shadow:0 0 16px rgba(0,212,255,0.45); border:2.5px solid rgba(255,255,255,0.25); object-fit:cover; flex-shrink:0;">
        <div style="flex:1;">
          <div style="font-size:12px; color:#38bdf8; font-weight:600; margin-bottom:2px;">ØªÙ… Ø§Ù„ØªØ·ÙˆÙŠØ± Ø¨ÙˆØ§Ø³Ø·Ø© | Developed by</div>
          <div style="font-size:20px; font-weight:800; margin-bottom:2px; color:#ffffff; letter-spacing:0.5px;">EL GOLEA DEV</div>
          <div style="font-size:12px; color:#94a3b8; margin-bottom:8px;">Building Digital Solutions</div>
          <div style="display:flex; gap:20px; flex-wrap:wrap; font-size:13px; color:#e2e8f0;">
            <span>ðŸ“ž <a href="tel:00213542562194" style="color:#38bdf8; text-decoration:none; font-weight:700;">00213542562194</a></span>
            <span>ðŸ“ Ø§Ù„Ù…Ù†ÙŠØ¹Ø©ØŒ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function copyInstallationId() {
  const code = document.getElementById("displayInstCode").textContent.trim();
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

async function triggerHandshake() {
  try {
    await Api.post("/api/license/handshake", {});
    toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø§Ù„ØªØ±Ø®ÙŠØµ", "success");
    await loadLicenseStatus();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function activateLicenseOffline() {
  const code = document.getElementById("offlineActivationCode").value.trim();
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

async function activateLicense() {
  const key = document.getElementById("activationKey").value.trim();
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

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„ØªØ±Ø®ÙŠØµ");

  document.getElementById("pageContent").innerHTML = '<div id="licenseArea"></div>';

  loadLicenseStatus().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});






