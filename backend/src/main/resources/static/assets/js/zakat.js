/* Zakat page */

let SETTINGS = null;
let ESTIMATE = null;

async function loadSettings() {
  SETTINGS = await Api.get("/api/zakat/settings");
  fillSettingsForm();
}

function fillSettingsForm() {
  document.getElementById("nisabGoldGrams").value = SETTINGS.nisabGoldGrams;
  document.getElementById("goldPrice").value = SETTINGS.goldPricePerGram;
  document.getElementById("silverPrice").value = SETTINGS.silverPricePerGram;
  document.getElementById("nisabBasis").value = SETTINGS.nisabBasis;
  document.getElementById("zakatRate").value = (SETTINGS.zakatRate * 100).toFixed(2);
  document.getElementById("countInventory").checked = SETTINGS.countInventory;
  document.getElementById("countReceivables").checked = SETTINGS.countReceivables;
  document.getElementById("countCash").checked = SETTINGS.countCash;
  document.getElementById("countSupplierDebts").checked = SETTINGS.countSupplierDebts;
}

async function saveSettings() {
  const payload = {
    nisabGoldGrams: Number(document.getElementById("nisabGoldGrams").value),
    goldPricePerGram: Number(document.getElementById("goldPrice").value),
    silverPricePerGram: Number(document.getElementById("silverPrice").value),
    nisabBasis: document.getElementById("nisabBasis").value,
    zakatRate: Number(document.getElementById("zakatRate").value) / 100,
    countInventory: document.getElementById("countInventory").checked,
    countReceivables: document.getElementById("countReceivables").checked,
    countCash: document.getElementById("countCash").checked,
    countSupplierDebts: document.getElementById("countSupplierDebts").checked
  };
  try {
    await Api.put("/api/zakat/settings", payload);
    toast("تم حفظ الإعدادات", "success");
    await loadSettings();
  } catch (err) { toast("خطأ: " + err.message, "error"); }
}

async function calculate() {
  const cash = Number(document.getElementById("cashValue").value) || 0;
  try {
    ESTIMATE = await Api.get("/api/zakat/estimate?cashValue=" + cash);
    renderEstimate();
  } catch (err) { toast("خطأ: " + err.message, "error"); }
}

function renderEstimate() {
  const e = ESTIMATE;
  const area = document.getElementById("estimateArea");

  const cashDisplay = formatCurrency(e.cashValue);
  const nisabColor = e.isAboveNisab ? "var(--success)" : "var(--danger)";

  area.innerHTML = `
    <div class="kpi-grid" style="margin-bottom:20px;">
      <div class="kpi"><div class="kpi-label">قيمة المخزون (بسعر البيع)</div><div class="kpi-value">${formatCurrency(e.inventoryValue)}</div><div class="kpi-sub">${e.productCount} منتج</div></div>
      <div class="kpi"><div class="kpi-label">ديون العملاء</div><div class="kpi-value">${formatCurrency(e.receivablesValue)}</div></div>
      <div class="kpi"><div class="kpi-label">النقود</div><div class="kpi-value">${cashDisplay}</div></div>
      <div class="kpi success"><div class="kpi-label">إجمالي الأصول</div><div class="kpi-value">${formatCurrency(e.totalAssets)}</div></div>
    </div>

    <div class="card mb-3">
      <div class="card-title" style="margin-bottom:12px;">الخصومات</div>
      <table>
        <tr><td>ديون الموردين</td><td style="text-align:left;"><strong>${formatCurrency(e.supplierDebts)}</strong></td></tr>
        <tr><td>إجمالي الخصومات</td><td style="text-align:left;"><strong>${formatCurrency(e.totalLiabilities)}</strong></td></tr>
      </table>
    </div>

    <div class="card mb-3" style="border-right: 4px solid ${nisabColor};">
      <div class="card-title" style="margin-bottom:12px;">الحساب</div>
      <table>
        <tr><td>صافي الثروة</td><td style="text-align:left;"><strong style="font-size:18px; color:var(--primary);">${formatCurrency(e.netWealth)}</strong></td></tr>
        <tr><td>قيمة النصاب (${e.nisabBasis === "GOLD" ? "الذهب" : "الفضة"})</td><td style="text-align:left;"><strong>${formatCurrency(e.nisabValue)}</strong></td></tr>
        <tr><td>هل بلغ النصاب؟</td><td style="text-align:left;"><strong style="color:${nisabColor};">${e.isAboveNisab ? "✅ نعم" : "❌ لا"}</strong></td></tr>
      </table>
    </div>

    <div class="card mb-3" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white;">
      <div style="text-align:center; padding:16px;">
        <div style="font-size:14px; opacity:0.9; margin-bottom:8px;">الزكاة المستحقة (2.5%)</div>
        <div style="font-size:42px; font-weight:900;">${formatNumber(e.zakatDue, 2)} DA</div>
        ${!e.isAboveNisab ? '<div style="font-size:12px; opacity:0.8; margin-top:8px;">لم يبلغ النصاب - لا تجب الزكاة</div>' : ''}
      </div>
    </div>

    <div class="card">
      <div class="card-header"><div class="card-title">الإجراءات</div></div>
      <div style="display:flex; gap:12px;">
        <button class="btn btn-primary" onclick="saveRecord()">💾 حفظ كسجل</button>
        <button class="btn btn-outline" onclick="calculate()">🔄 إعادة الحساب</button>
      </div>
    </div>
  `;
}

async function saveRecord() {
  const year = document.getElementById("recordYear").value || String(new Date().getFullYear());
  const cash = Number(document.getElementById("cashValue").value) || 0;

  try {
    const r = await Api.post("/api/zakat/records", {
      recordYear: year,
      cashValue: cash
    });
    toast("تم حفظ السجل #" + r.id, "success");
    await loadRecords();
  } catch (err) { toast("خطأ: " + err.message, "error"); }
}

async function loadRecords() {
  try {
    const r = await Api.get("/api/zakat/records?size=50");
    const items = r.content || [];
    const area = document.getElementById("recordsArea");

    if (!items.length) {
      area.innerHTML = '<div class="empty-state">لا توجد سجلات</div>';
      return;
    }

    area.innerHTML = `<div class="table-wrapper"><table>
      <thead><tr><th>السنة</th><th>التاريخ</th><th>صافي الثروة</th><th>النصاب</th><th>الزكاة</th><th>المدفوع</th><th>الحالة</th><th></th></tr></thead>
      <tbody>
        ${items.map(r => `
          <tr>
            <td><strong>${escapeHtml(r.recordYear)}</strong></td>
            <td>${r.calculationDate}</td>
            <td>${formatCurrency(r.netWealth)}</td>
            <td>${formatCurrency(r.nisabValue)}</td>
            <td style="color:var(--primary); font-weight:700;">${formatCurrency(r.zakatDue)}</td>
            <td>${formatCurrency(r.zakatPaid)}</td>
            <td>${statusBadge(r.status)}</td>
            <td>
              ${r.status !== "PAID" ? `<button class="btn btn-primary" onclick="openPayment(${r.id}, ${r.zakatDue})">دفع</button>` : ""}
            </td>
          </tr>`).join("")}
      </tbody>
    </table></div>`;
  } catch (err) { toast("خطأ: " + err.message, "error"); }
}

function statusBadge(s) {
  const map = { DRAFT: "badge-muted", PARTIAL: "badge-warning", PAID: "badge-success" };
  const labels = { DRAFT: "مسودة", PARTIAL: "جزئي", PAID: "مدفوع" };
  return `<span class="badge ${map[s] || "badge-muted"}">${labels[s] || s}</span>`;
}

let PAYMENT_RECORD_ID = null;
function openPayment(id, due) {
  PAYMENT_RECORD_ID = id;
  document.getElementById("pmtAmount").value = due;
  document.getElementById("pmtDate").value = new Date().toISOString().slice(0, 10);
  document.getElementById("pmtNotes").value = "";
  document.getElementById("paymentModal").classList.remove("hidden");
}
function closePayment() { document.getElementById("paymentModal").classList.add("hidden"); }

async function submitPayment(e) {
  e.preventDefault();
  try {
    await Api.post("/api/zakat/records/" + PAYMENT_RECORD_ID + "/payment", {
      amount: Number(document.getElementById("pmtAmount").value),
      paymentDate: document.getElementById("pmtDate").value,
      notes: document.getElementById("pmtNotes").value.trim() || null
    });
    toast("تم تسجيل الدفع", "success");
    closePayment();
    await loadRecords();
  } catch (err) { toast("خطأ: " + err.message, "error"); }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("الزكاة");

  document.getElementById("pageContent").innerHTML = `
    <div class="tabs" style="margin-bottom:16px;">
      <button class="tab active" data-tab="calc">الحساب</button>
      <button class="tab" data-tab="settings">الإعدادات</button>
      <button class="tab" data-tab="records">السجلات</button>
    </div>

    <div class="tab-panel active" data-panel="calc">
      <div class="card mb-3">
        <div class="card-title" style="margin-bottom:12px;">💵 النقود المتوفرة</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">النقود (الصندوق + البنك)</label>
            <input class="form-control" id="cashValue" type="number" step="0.01" value="0">
          </div>
          <div class="form-group">
            <label class="form-label">السنة الهجرية/الميلادية</label>
            <input class="form-control" id="recordYear" placeholder="مثال: 1447هـ / 2026م" value="${new Date().getFullYear()}">
          </div>
        </div>
        <button class="btn btn-primary" onclick="calculate()">احسب الزكاة</button>
      </div>
      <div id="estimateArea"></div>
    </div>

    <div class="tab-panel" data-panel="settings">
      <div class="card">
        <div class="card-title" style="margin-bottom:12px;">إعدادات الزكاة</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">نصاب الذهب (جرام)</label>
            <input class="form-control" id="nisabGoldGrams" type="number" step="0.001" value="85">
          </div>
          <div class="form-group">
            <label class="form-label">أساس النصاب</label>
            <select class="form-control" id="nisabBasis">
              <option value="GOLD">الذهب</option>
              <option value="SILVER">الفضة</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">سعر الجرام (الذهب) بالدينار</label>
            <input class="form-control" id="goldPrice" type="number" step="0.01">
          </div>
          <div class="form-group">
            <label class="form-label">سعر الجرام (الفضة) بالدينار</label>
            <input class="form-control" id="silverPrice" type="number" step="0.01">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">نسبة الزكاة (%)</label>
          <input class="form-control" id="zakatRate" type="number" step="0.01" value="2.5">
        </div>
        <div class="form-group">
          <label style="display:flex; gap:20px; flex-wrap:wrap;">
            <span><input type="checkbox" id="countInventory" checked> احتساب المخزون</span>
            <span><input type="checkbox" id="countReceivables" checked> احتساب ديون العملاء</span>
            <span><input type="checkbox" id="countCash" checked> احتساب النقود</span>
            <span><input type="checkbox" id="countSupplierDebts" checked> خصم ديون الموردين</span>
          </label>
        </div>
        <button class="btn btn-primary" onclick="saveSettings()">حفظ الإعدادات</button>
      </div>
    </div>

    <div class="tab-panel" data-panel="records">
      <div id="recordsArea"></div>
    </div>

    <div id="paymentModal" class="modal-backdrop hidden">
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">تسجيل دفع الزكاة</div>
          <button class="modal-close" onclick="closePayment()">×</button>
        </div>
        <form onsubmit="submitPayment(event)">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">المبلغ</label>
              <input class="form-control" id="pmtAmount" type="number" step="0.01" required>
            </div>
            <div class="form-group">
              <label class="form-label">تاريخ الدفع</label>
              <input class="form-control" id="pmtDate" type="date" required>
            </div>
            <div class="form-group">
              <label class="form-label">ملاحظات</label>
              <textarea class="form-control" id="pmtNotes" rows="2"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" onclick="closePayment()">إلغاء</button>
            <button type="submit" class="btn btn-primary">حفظ</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.querySelectorAll(".tab").forEach(t =>
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(x => x.classList.remove("active"));
      t.classList.add("active");
      document.querySelector(`[data-panel="${t.dataset.tab}"]`).classList.add("active");
      if (t.dataset.tab === "records") loadRecords();
    }));

  await loadSettings();
  await calculate();
});
