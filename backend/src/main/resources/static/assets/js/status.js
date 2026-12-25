/* System Status page */

async function loadStatus() {
  try {
    const [lic, net, dash] = await Promise.all([
      Api.get("/api/license/status"),
      Api.get("/api/network/info"),
      Api.get("/api/reports/dashboard").catch(() => null)
    ]);
    render(lic, net, dash);
  } catch (err) {
    document.getElementById("statusArea").innerHTML =
      '<div class="alert alert-error">خطأ: ' + err.message + '</div>';
  }
}

function render(lic, net, dash) {
  const area = document.getElementById("statusArea");

  const health = {
    server: { label: "خادم المكتبة", ok: true, detail: "يعمل على المنفذ " + net.port },
    network: { label: "الشبكة المحلية", ok: !!(net.primaryUrl), detail: net.primaryUrl || "غير متاح" },
    license: { label: "الترخيص", ok: lic.licenseActive, detail: lic.effectivePlan || "—" },
    signature: { label: "التوقيع الرقمي", ok: lic.signatureValid, detail: lic.signatureValid ? "موثّق من المركز" : "غير موثوق" },
    handshake: { label: "آخر مصافحة", ok: lic.lastHandshakeSuccess, detail: lic.lastHandshakeAt ? formatDate(lic.lastHandshakeAt) : "لم تحدث بعد" },
    disabled: { label: "الحالة المركزية", ok: !lic.remoteDisabled, detail: lic.remoteDisabled ? lic.disableReason : "غير معطّل" }
  };

  area.innerHTML = `
    <div class="kpi-grid" style="margin-bottom:24px;">
      ${Object.entries(health).map(([k, v]) => `
        <div class="kpi ${v.ok ? "success" : "danger"}">
          <div class="kpi-label">${v.label}</div>
          <div class="kpi-value" style="font-size:16px;">${v.ok ? "✅ سليم" : "❌ مشكلة"}</div>
          <div class="kpi-sub">${escapeHtml(v.detail || "")}</div>
        </div>
      `).join("")}
    </div>

    ${lic.daysToExpiry != null ? `
      <div class="card mb-3 ${lic.daysToExpiry < 0 ? "border-danger" : (lic.daysToExpiry < 30 ? "border-warning" : "")}">
        <div class="card-header"><div class="card-title">📅 حالة الترخيص</div></div>
        <table>
          <tr><td style="width:200px;"><strong>الخطة</strong></td><td>${escapeHtml(lic.effectivePlan || "—")}</td></tr>
          <tr><td><strong>ينتهي في</strong></td><td>${lic.expiresAt ? formatDate(lic.expiresAt) : "—"}</td></tr>
          <tr><td><strong>الأيام المتبقية</strong></td><td>${lic.daysToExpiry >= 0 ? lic.daysToExpiry + " يوم" : "❌ منتهي"}</td></tr>
          <tr><td><strong>صالح بلا إنترنت حتى</strong></td><td>${lic.validUntil ? formatDate(lic.validUntil) : "—"}</td></tr>
          <tr><td><strong>الأيام المتبقية (offline)</strong></td><td>${lic.daysOfflineRemaining >= 0 ? lic.daysOfflineRemaining + " يوم" : "❌ انتهى"}</td></tr>
        </table>
      </div>
    ` : ""}

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">🌐 بيانات الشبكة</div></div>
      <div class="alert alert-info">
        <strong>مشاركة مع حواسيب البيع:</strong>
        <code style="background:white; padding:4px 10px; display:inline-block; margin-right:8px;">${escapeHtml(net.primaryUrl || "—")}</code>
      </div>
      <table>
        <thead><tr><th>الواجهة</th><th>الـ IP</th><th>العنوان</th></tr></thead>
        <tbody>
          ${(net.addresses || []).map(a => `
            <tr>
              <td>${escapeHtml(a.interface)}</td>
              <td><code>${escapeHtml(a.ip)}</code></td>
              <td><code>${escapeHtml(a.url)}</code></td>
            </tr>
          `).join("") || '<tr><td colspan="3" class="text-center">لا توجد عناوين</td></tr>'}
        </tbody>
      </table>
    </div>

    ${dash ? `
      <div class="card">
        <div class="card-header"><div class="card-title">📊 نشاط المكتبة</div></div>
        <div class="kpi-grid">
          <div class="kpi"><div class="kpi-label">مبيعات اليوم</div><div class="kpi-value">${formatCurrency(dash.todayRevenue)}</div></div>
          <div class="kpi"><div class="kpi-label">عدد العمليات</div><div class="kpi-value">${dash.todaySalesCount}</div></div>
          <div class="kpi"><div class="kpi-label">المنتجات</div><div class="kpi-value">${dash.totalProducts}</div></div>
          <div class="kpi"><div class="kpi-label">العملاء</div><div class="kpi-value">${dash.totalCustomers}</div></div>
        </div>
      </div>
    ` : ""}

    <div class="card mt-3">
      <div class="card-header">
        <div class="card-title">⚙️ إجراءات الصيانة</div>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <button class="btn btn-outline" onclick="refresh()">🔄 تحديث الحالة</button>
        <button class="btn btn-outline" onclick="handshake()">📡 مصافحة مع المركز</button>
        <button class="btn btn-outline" onclick="window.location.href='/settings.html'">💾 النسخ الاحتياطي</button>
      </div>
    </div>
  `;
}

function refresh() { loadStatus(); }

async function handshake() {
  try {
    await Api.post("/api/license/handshake", {});
    toast("تم التحديث", "success");
    await loadStatus();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("حالة النظام");

  document.getElementById("pageContent").innerHTML = '<div id="statusArea">جارٍ التحميل...</div>';

  loadStatus().catch(err => toast("خطأ: " + err.message, "error"));
});



