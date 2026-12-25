/* Reports page */

async function loadAll() {
  const [dash, daily, top, low, valuation] = await Promise.all([
    Api.get("/api/reports/dashboard"),
    Api.get("/api/reports/daily-sales?days=30"),
    Api.get("/api/reports/top-products?limit=10"),
    Api.get("/api/reports/low-stock?threshold=20"),
    Api.get("/api/reports/stock-valuation")
  ]);
  renderDashboard(dash);
  renderDailySales(daily);
  renderTopProducts(top);
  renderLowStock(low);
  renderValuation(valuation);
}

function renderDashboard(d) {
  document.getElementById("kpiArea").innerHTML = `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">مبيعات اليوم</div><div class="kpi-value">${formatCurrency(d.todayRevenue)}</div></div>
      <div class="kpi"><div class="kpi-label">عدد العمليات</div><div class="kpi-value">${d.todaySalesCount}</div></div>
      <div class="kpi"><div class="kpi-label">عدد المنتجات</div><div class="kpi-value">${d.totalProducts}</div></div>
      <div class="kpi"><div class="kpi-label">العملاء</div><div class="kpi-value">${d.totalCustomers}</div></div>
      <div class="kpi"><div class="kpi-label">الموردون</div><div class="kpi-value">${d.totalSuppliers}</div></div>
      <div class="kpi" ${d.lowStockCount > 0 ? 'style="border-left:4px solid var(--danger);"' : ''}>
        <div class="kpi-label">مخزون منخفض</div>
        <div class="kpi-value" ${d.lowStockCount > 0 ? 'style="color:var(--danger);"' : ''}>${d.lowStockCount}</div>
      </div>
    </div>`;
}

function renderDailySales(rows) {
  const el = document.getElementById("dailySalesArea");
  if (!rows.length) { el.innerHTML = '<div class="empty-state">لا توجد بيانات</div>'; return; }

  const max = Math.max(...rows.map(r => Number(r.total)), 1);

  el.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>التاريخ</th><th>عدد العمليات</th><th>الإجمالي</th><th>الرسم</th></tr></thead>
        <tbody>
          ${rows.slice().reverse().map(r => `
            <tr>
              <td>${r.date}</td>
              <td>${r.count}</td>
              <td><strong>${formatCurrency(r.total)}</strong></td>
              <td style="width:200px;">
                <div style="background:#e2e8f0; height:14px; border-radius:7px; overflow:hidden;">
                  <div style="background:var(--primary); height:100%; width:${(Number(r.total) / max * 100).toFixed(1)}%;"></div>
                </div>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderTopProducts(rows) {
  const el = document.getElementById("topProductsArea");
  if (!rows.length) { el.innerHTML = '<div class="empty-state">لا توجد مبيعات</div>'; return; }

  el.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>الإيراد</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><strong>${escapeHtml(r.name || "—")}</strong></td>
              <td>${formatNumber(r.quantity, 2)}</td>
              <td>${formatCurrency(r.revenue)}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderLowStock(rows) {
  const el = document.getElementById("lowStockArea");
  if (!rows.length) { el.innerHTML = '<div class="empty-state" style="color:var(--success);">✓ لا توجد منتجات بمخزون منخفض</div>'; return; }

  el.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>SKU</th><th>المنتج</th><th>المخزون</th><th>الحد الأدنى</th></tr></thead>
        <tbody>
          ${rows.map(r => `
            <tr style="background:#fef2f2;">
              <td>${escapeHtml(r.sku)}</td>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td style="color:var(--danger); font-weight:700;">${formatNumber(r.currentStock, 0)} ${escapeHtml(r.unitSymbol || "")}</td>
              <td>${formatNumber(r.minStock, 0)}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderValuation(v) {
  document.getElementById("valuationArea").innerHTML = `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">قيمة الشراء</div><div class="kpi-value">${formatCurrency(v.totalCostValue)}</div></div>
      <div class="kpi"><div class="kpi-label">قيمة البيع</div><div class="kpi-value">${formatCurrency(v.totalRetailValue)}</div></div>
      <div class="kpi"><div class="kpi-label">الربح المحتمل</div><div class="kpi-value" style="color:var(--success);">${formatCurrency(v.potentialProfit)}</div></div>
      <div class="kpi"><div class="kpi-label">عدد المنتجات</div><div class="kpi-value">${v.productsCount}</div></div>
    </div>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("التقارير");

  document.getElementById("pageContent").innerHTML = `
    <div id="kpiArea"></div>

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">📊 قيمة المخزون</div></div>
      <div id="valuationArea"></div>
    </div>

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">📈 المبيعات اليومية (آخر 30 يومًا)</div></div>
      <div id="dailySalesArea"></div>
    </div>

    <div class="card mb-3">
      <div class="card-header"><div class="card-title">🏆 أفضل 10 منتجات مبيعًا</div></div>
      <div id="topProductsArea"></div>
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">⚠️ منتجات بمخزون منخفض</div></div>
      <div id="lowStockArea"></div>
    </div>
  `;

  loadAll().catch(err => toast("خطأ: " + err.message, "error"));
});



