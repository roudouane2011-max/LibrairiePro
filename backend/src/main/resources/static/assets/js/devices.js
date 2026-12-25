/* Devices page - shows this device info + license state */

async function loadDeviceInfo() {
  try {
    const [license, network] = await Promise.all([
      Api.get("/api/license/status"),
      Api.get("/api/network/info")
    ]);
    renderDevice(license, network);
  } catch (err) {
    document.getElementById("deviceArea").innerHTML =
      '<div class="alert alert-error">Ø®Ø·Ø£: ' + err.message + '</div>';
  }
}

function renderDevice(lic, net) {
  const area = document.getElementById("deviceArea");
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
        <tr><td style="width:200px;"><strong>Ø§Ø³Ù… Ø§Ù„Ø¬Ù‡Ø§Ø²</strong></td><td>${escapeHtml(navigator.platform)} â€” ${escapeHtml(navigator.userAgent.split(") ")[0].split("(")[1] || "")}</td></tr>
        <tr><td><strong>Installation ID</strong></td><td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(lic.installationId || "â€”")}</td></tr>
        <tr><td><strong>Hardware GUID</strong></td><td style="font-family:'Almarai'; font-size:12px; word-break:break-all;">${escapeHtml(lic.hardwareGuid || "â€”")}</td></tr>
        <tr><td><strong>Ù…ÙÙØ¹Ù‘Ù„ Ø¨Ù…ÙØªØ§Ø­</strong></td><td>${lic.activated ? "âœ… Ù†Ø¹Ù…" : "â³ Ù„Ø§ (ÙˆØ¶Ø¹ ØªØ¬Ø±ÙŠØ¨ÙŠ)"}</td></tr>
      </table>
    </div>

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">ðŸŒ Ø§Ù„Ø´Ø¨ÙƒØ© Ø§Ù„Ù…Ø­Ù„ÙŠØ©</div></div>
      <div class="alert alert-info">
        <strong>Ø§Ù„Ø¹Ù†ÙˆØ§Ù† Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ Ù„Ù„Ù…Ø´Ø§Ø±ÙƒØ© Ù…Ø¹ Ø­ÙˆØ§Ø³ÙŠØ¨ Ø§Ù„Ø¨ÙŠØ¹:</strong><br>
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

    <div class="card">
      <div class="card-header"><div class="card-title">âš™ï¸ Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</div></div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <button class="btn btn-outline" onclick="refreshHandshake()">ðŸ”„ ØªØ­Ø¯ÙŠØ« Ø§Ù„Ù…ØµØ§ÙØ­Ø©</button>
        ${lic.activated ? `
          <button class="btn btn-danger" onclick="deactivateLicense()">â›” Ø¥Ù„ØºØ§Ø¡ ØªÙØ¹ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„Ø¬Ù‡Ø§Ø²</button>
        ` : `
          <a href="/license.html" class="btn btn-primary">ðŸ”‘ ØªÙØ¹ÙŠÙ„ Ø§Ù„ØªØ±Ø®ÙŠØµ</a>
        `}
      </div>
    </div>
  `;
}

async function refreshHandshake() {
  try {
    const r = await Api.post("/api/license/handshake", {});
    if (r.success) toast("ØªÙ… Ø§Ù„ØªØ­Ø¯ÙŠØ«", "success");
    else toast("ÙØ´Ù„ Ø§Ù„Ø§ØªØµØ§Ù„ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²", "error");
    await loadDeviceInfo();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function deactivateLicense() {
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

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø§Ù„Ø£Ø¬Ù‡Ø²Ø© ÙˆØ§Ù„Ø´Ø¨ÙƒØ©");

  document.getElementById("pageContent").innerHTML = '<div id="deviceArea">Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„...</div>';

  loadDeviceInfo().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});




