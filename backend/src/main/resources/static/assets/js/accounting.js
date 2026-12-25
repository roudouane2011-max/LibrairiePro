/* LibrairiePro - Accounting Management JS (SCF Algerian System) */

let ACCOUNTS_CACHE = [];
let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;

document.addEventListener("DOMContentLoaded", async function() {
  renderLayout("المحاسبة العامة (Système Comptable Financier)");

  const container = document.getElementById("contentContainer");
  const target = document.getElementById("pageContent");
  if (container && target) {
    target.innerHTML = container.innerHTML;
  }

  initTabs();
  initDates();
  await loadAccounts();
  await loadCommercialRegisters();
  loadEntries(0);
  loadFiscalYears();

  // Event Listeners
  document.getElementById("filterEntriesBtn")?.addEventListener("click", () => loadEntries(0));
  document.getElementById("entryRegisterFilter")?.addEventListener("change", () => loadEntries(0));
  document.getElementById("filterCoaBtn")?.addEventListener("click", renderCoaTable);
  document.getElementById("openNewEntryModalBtn")?.addEventListener("click", openNewEntryModal);
  document.getElementById("openNewAccountModalBtn")?.addEventListener("click", () => openModal("newAccountModal"));
  document.getElementById("saveJournalEntryBtn")?.addEventListener("click", saveJournalEntry);
  document.getElementById("saveAccountBtn")?.addEventListener("click", saveAccount);
  document.getElementById("loadLedgerBtn")?.addEventListener("click", loadLedger);
  document.getElementById("ledgerRegisterFilter")?.addEventListener("change", loadLedger);
  document.getElementById("loadTbBtn")?.addEventListener("click", loadTrialBalance);
  document.getElementById("tbRegisterFilter")?.addEventListener("change", loadTrialBalance);
  document.getElementById("loadFsBtn")?.addEventListener("click", loadFinancialStatements);
  document.getElementById("fsRegisterFilter")?.addEventListener("change", loadFinancialStatements);
  document.getElementById("printLedgerBtn")?.addEventListener("click", () => window.print());
  document.getElementById("printTbBtn")?.addEventListener("click", () => window.print());
  document.getElementById("printFsBtn")?.addEventListener("click", () => window.print());
});

let REGISTERS_CACHE = [];

async function loadCommercialRegisters() {
  try {
    REGISTERS_CACHE = await Api.get("/api/commercial-registers");
    const activeId = localStorage.getItem("librairiepro_active_register_id");
    const optionsHtml = '<option value="">كل السجلات التجارية (مجمع)</option>' +
      REGISTERS_CACHE.map(r => `<option value="${r.id}">${escapeHtml(r.code)} - ${escapeHtml(r.tradeName)}</option>`).join("");

    ["entryRegisterFilter", "ledgerRegisterFilter", "tbRegisterFilter", "fsRegisterFilter"].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.innerHTML = optionsHtml;
        if (activeId && REGISTERS_CACHE.some(r => String(r.id) === String(activeId))) {
          el.value = activeId;
        }
      }
    });
  } catch (e) {
    console.warn("Could not load commercial registers in accounting:", e);
  }
}

function initTabs() {
  const tabs = document.querySelectorAll("#accountingTabs .tab");
  tabs.forEach(tab => {
    tab.addEventListener("click", function() {
      tabs.forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      this.classList.add("active");
      const targetId = this.getAttribute("data-tab");
      const panel = document.getElementById(targetId);
      if (panel) panel.classList.add("active");

      // Lazy load tab data
      if (targetId === "coaTab") renderCoaTable();
      if (targetId === "trialBalanceTab") loadTrialBalance();
      if (targetId === "financialStatementsTab") loadFinancialStatements();
      if (targetId === "ledgerTab" && !document.getElementById("ledgerAccountSelect").children.length) {
        populateLedgerAccounts();
      }
    });
  });
}

function initDates() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const today = `${y}-${m}-${d}`;
  const firstDayOfYear = `${y}-01-01`;

  ["entryFromDate", "tbFromDate", "fsFromDate", "ledgerFromDate"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = firstDayOfYear;
  });
  ["entryToDate", "tbToDate", "fsToDate", "ledgerToDate", "modalEntryDate"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove("hidden");
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add("hidden");
}

// ========================
// 1. JOURNAL ENTRIES
// ========================

async function loadEntries(page) {
  CURRENT_PAGE = page;
  const tbody = document.getElementById("entriesTableBody");
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">جاري تحميل القيود المحاسبية...</td></tr>';

  const q = document.getElementById("entrySearchInput")?.value || "";
  const type = document.getElementById("entryTypeFilter")?.value || "";
  const from = document.getElementById("entryFromDate")?.value || "";
  const to = document.getElementById("entryToDate")?.value || "";

  try {
    let url = `/api/accounting/entries?page=${page}&size=${PAGE_SIZE}&q=${encodeURIComponent(q)}`;
    const regId = document.getElementById("entryRegisterFilter")?.value || "";
    if (regId) url += `&commercialRegisterId=${encodeURIComponent(regId)}`;
    if (type) url += `&type=${encodeURIComponent(type)}`;
    if (from) url += `&from=${from}`;
    if (to) url += `&to=${to}`;

    const res = await Api.get(url);
    const content = res.content || [];

    if (!content.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted" style="padding:40px;">لا توجد قيود يومية مطابقة للبحث.</td></tr>';
      renderPagination(0, 0);
      return;
    }

    tbody.innerHTML = content.map(e => `
      <tr>
        <td><strong>${escapeHtml(e.entryNumber)}</strong></td>
        <td>${escapeHtml(e.entryDate)}</td>
        <td><span class="badge badge-muted">${escapeHtml(e.entryType)}</span></td>
        <td>${escapeHtml(e.sourceDocument || "—")}</td>
        <td>${escapeHtml(e.description || "—")}</td>
        <td style="text-align:left; font-weight:700;">${formatNumber(e.totalDebit)} DZD</td>
        <td style="text-align:left; font-weight:700;">${formatNumber(e.totalCredit)} DZD</td>
        <td>
          <span class="badge ${e.status === 'POSTED' ? 'badge-success' : 'badge-danger'}">
            ${e.status === 'POSTED' ? 'مرحّل' : 'معكوس'}
          </span>
        </td>
        <td>
          ${e.status === 'POSTED' ? `
            <button class="btn btn-outline" style="padding:4px 8px; font-size:11px; color:#b91c1c;" onclick="reverseEntry(${e.id}, '${e.entryNumber}')">
              عكس القيد
            </button>` : '—'}
        </td>
      </tr>
    `).join("");

    renderPagination(res.totalPages || 1, page);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center text-danger">خطأ في تحميل القيود: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderPagination(totalPages, page) {
  const container = document.getElementById("entriesPagination");
  if (!container) return;
  if (totalPages <= 1) { container.innerHTML = ""; return; }

  container.innerHTML = `
    <span class="text-muted" style="font-size:13px;">الصفحة ${page + 1} من ${totalPages}</span>
    <div style="display:flex; gap:8px;">
      <button class="btn btn-outline" style="padding:6px 12px; font-size:12px;" ${page === 0 ? 'disabled' : ''} onclick="loadEntries(${page - 1})">السابق</button>
      <button class="btn btn-outline" style="padding:6px 12px; font-size:12px;" ${page + 1 >= totalPages ? 'disabled' : ''} onclick="loadEntries(${page + 1})">التالي</button>
    </div>
  `;
}

async function reverseEntry(id, num) {
  const reason = prompt(`هل أنت متأكد من عكس القيد رقم ${num}؟\nيرجى ذكر سبب العكس:`, "تصحيح محاسبي");
  if (!reason) return;

  try {
    await Api.post(`/api/accounting/entries/${id}/reverse?reason=${encodeURIComponent(reason)}`, {});
    toast("تم عكس القيد بنجاح وإنشاء قيد عكسي متوازن", "success");
    loadEntries(CURRENT_PAGE);
  } catch (err) {
    toast(err.message, "error");
  }
}

// Modal: Create Manual Double-Entry
function openNewEntryModal() {
  const container = document.getElementById("modalEntryLinesContainer");
  if (container) container.innerHTML = "";

  // Add 2 initial lines
  addEntryLineRow();
  addEntryLineRow();
  recalcModalBalance();
  openModal("newEntryModal");
}

function addEntryLineRow() {
  const container = document.getElementById("modalEntryLinesContainer");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "line-row";
  row.innerHTML = `
    <select class="form-control acc-select" style="font-size:13px;">
      <option value="">-- اختر الحساب --</option>
      ${ACCOUNTS_CACHE.map(a => `<option value="${a.accountCode}">${a.accountCode} - ${a.nameAr}</option>`).join("")}
    </select>
    <input type="text" class="form-control line-desc" placeholder="شرح السطر..." style="font-size:13px;">
    <input type="number" step="0.01" class="form-control line-debit" placeholder="0.00" style="text-align:left; font-size:13px;">
    <input type="number" step="0.01" class="form-control line-credit" placeholder="0.00" style="text-align:left; font-size:13px;">
    <button type="button" class="btn btn-outline" style="padding:6px; color:#ef4444; border:none;" onclick="this.parentElement.remove(); recalcModalBalance();">&times;</button>
  `;

  // Attach input listener for balance check
  row.querySelector(".line-debit").addEventListener("input", function() {
    if (parseFloat(this.value) > 0) row.querySelector(".line-credit").value = "";
    recalcModalBalance();
  });
  row.querySelector(".line-credit").addEventListener("input", function() {
    if (parseFloat(this.value) > 0) row.querySelector(".line-debit").value = "";
    recalcModalBalance();
  });

  container.appendChild(row);
}

function recalcModalBalance() {
  let totalDebit = 0;
  let totalCredit = 0;

  document.querySelectorAll(".line-row").forEach(r => {
    const d = parseFloat(r.querySelector(".line-debit")?.value) || 0;
    const c = parseFloat(r.querySelector(".line-credit")?.value) || 0;
    totalDebit += d;
    totalCredit += c;
  });

  const dEl = document.getElementById("modalTotalDebit");
  const cEl = document.getElementById("modalTotalCredit");
  const sEl = document.getElementById("modalBalanceStatus");
  const saveBtn = document.getElementById("saveJournalEntryBtn");

  if (dEl) dEl.textContent = `مدين: ${totalDebit.toFixed(2)} DZD`;
  if (cEl) cEl.textContent = `دائن: ${totalCredit.toFixed(2)} DZD`;

  const diff = Math.abs(totalDebit - totalCredit);
  const isBalanced = diff < 0.005 && totalDebit > 0;

  if (sEl) {
    if (isBalanced) {
      sEl.innerHTML = '✅ القيد متوازن تماماً';
      sEl.style.color = 'var(--success)';
    } else {
      sEl.innerHTML = `⚠️ القيد غير متوازن (الفارق: ${diff.toFixed(2)} DZD)`;
      sEl.style.color = 'var(--danger)';
    }
  }

  if (saveBtn) saveBtn.disabled = !isBalanced;
}

async function saveJournalEntry() {
  const date = document.getElementById("modalEntryDate")?.value;
  const source = document.getElementById("modalEntrySource")?.value;
  const desc = document.getElementById("modalEntryDesc")?.value;

  if (!desc) { toast("يرجى إدخال البيان العام للقيد", "error"); return; }

  const lines = [];
  document.querySelectorAll(".line-row").forEach(r => {
    const acc = r.querySelector(".acc-select")?.value;
    const ldesc = r.querySelector(".line-desc")?.value || desc;
    const deb = parseFloat(r.querySelector(".line-debit")?.value) || 0;
    const crd = parseFloat(r.querySelector(".line-credit")?.value) || 0;

    if (acc && (deb > 0 || crd > 0)) {
      lines.push({
        accountCode: acc,
        description: ldesc,
        debitAmount: deb,
        creditAmount: crd
      });
    }
  });

  if (lines.length < 2) {
    toast("يجب أن يحتوي القيد على سطرين على الأقل", "error");
    return;
  }

  try {
    await Api.post("/api/accounting/entries", {
      entryDate: date,
      entryType: "MANUAL",
      sourceDocument: source,
      description: desc,
      lines: lines
    });
    toast("تم ترحيل القيد بنجاح!", "success");
    closeModal("newEntryModal");
    loadEntries(0);
  } catch (err) {
    toast(err.message, "error");
  }
}

// ========================
// 2. CHART OF ACCOUNTS (SCF)
// ========================

async function loadAccounts() {
  try {
    ACCOUNTS_CACHE = await Api.get("/api/accounting/accounts");
  } catch (err) {
    console.error("Error loading accounts:", err);
  }
}

function renderCoaTable() {
  const tbody = document.getElementById("coaTableBody");
  if (!tbody) return;

  const q = document.getElementById("coaSearchInput")?.value.toLowerCase().trim() || "";
  const cls = document.getElementById("coaClassFilter")?.value || "";

  const filtered = ACCOUNTS_CACHE.filter(a => {
    if (cls && a.accountClass != cls) return false;
    if (q) {
      return a.accountCode.toLowerCase().includes(q) ||
             (a.nameAr && a.nameAr.toLowerCase().includes(q)) ||
             (a.nameFr && a.nameFr.toLowerCase().includes(q));
    }
    return true;
  });

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted" style="padding:32px;">لا توجد حسابات مطابقة للبحث.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(a => `
    <tr>
      <td><strong>${escapeHtml(a.accountCode)}</strong></td>
      <td>${escapeHtml(a.nameAr)}</td>
      <td>${escapeHtml(a.nameFr || "—")}</td>
      <td><span class="badge badge-muted">الصنف ${a.accountClass}</span></td>
      <td><span class="badge ${a.normalBalance === 'DEBIT' ? 'badge-info' : 'badge-success'}">${a.normalBalance === 'DEBIT' ? 'مدين' : 'دائن'}</span></td>
      <td><span class="badge badge-success">نشط</span></td>
    </tr>
  `).join("");
}

async function saveAccount() {
  const code = document.getElementById("modalAccCode")?.value.trim();
  const nameAr = document.getElementById("modalAccNameAr")?.value.trim();
  const nameFr = document.getElementById("modalAccNameFr")?.value.trim();
  const balance = document.getElementById("modalAccBalance")?.value;

  if (!code || !nameAr) {
    toast("يرجى إدخال رقم الحساب والاسم بالعربية", "error");
    return;
  }

  try {
    await Api.post("/api/accounting/accounts", {
      accountCode: code,
      nameAr: nameAr,
      nameFr: nameFr,
      normalBalance: balance,
      accountClass: parseInt(code.charAt(0)) || 1
    });
    toast("تمت إضافة الحساب بنجاح", "success");
    closeModal("newAccountModal");
    await loadAccounts();
    renderCoaTable();
  } catch (err) {
    toast(err.message, "error");
  }
}

// ========================
// 3. GENERAL LEDGER
// ========================

function populateLedgerAccounts() {
  const sel = document.getElementById("ledgerAccountSelect");
  if (!sel) return;
  sel.innerHTML = ACCOUNTS_CACHE.map(a =>
    `<option value="${a.accountCode}">${a.accountCode} - ${a.nameAr}</option>`
  ).join("");
}

async function loadLedger() {
  const code = document.getElementById("ledgerAccountSelect")?.value;
  if (!code) return;

  const from = document.getElementById("ledgerFromDate")?.value || "";
  const to = document.getElementById("ledgerToDate")?.value || "";
  const tbody = document.getElementById("ledgerTableBody");

  tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">جاري تحميل كشف حركة الأستاذ...</td></tr>';

  try {
    const regId = document.getElementById("ledgerRegisterFilter")?.value || "";
    let url = `/api/accounting/reports/general-ledger?accountCode=${code}&from=${from}&to=${to}`;
    if (regId) url += `&commercialRegisterId=${encodeURIComponent(regId)}`;
    const res = await Api.get(url);

    document.getElementById("ledgerSummaryBox").style.display = "block";
    document.getElementById("ledgerAccountTitle").textContent = `${res.accountCode} - ${res.accountNameAr}`;
    document.getElementById("ledgerAccountSubtitle").textContent = res.accountNameFr || "";
    document.getElementById("ledgerClosingBalance").textContent = `${formatNumber(res.closingBalance)} DZD`;

    if (!res.lines || !res.lines.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:32px;">لا توجد حركات خلال الفترة المحددة. الرصيد الافتتاحي: ${formatNumber(res.openingBalance)} DZD</td></tr>`;
      return;
    }

    tbody.innerHTML = res.lines.map(l => `
      <tr>
        <td>${escapeHtml(l.entryDate)}</td>
        <td><strong>${escapeHtml(l.entryNumber)}</strong></td>
        <td>${escapeHtml(l.sourceDocument || "—")}</td>
        <td>${escapeHtml(l.description || "—")}</td>
        <td style="text-align:left; font-weight:600;">${l.debitAmount > 0 ? formatNumber(l.debitAmount) : '—'}</td>
        <td style="text-align:left; font-weight:600;">${l.creditAmount > 0 ? formatNumber(l.creditAmount) : '—'}</td>
        <td style="text-align:left; font-weight:700; color:var(--primary);">${formatNumber(l.runningBalance)} DZD</td>
      </tr>
    `).join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">خطأ: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// ========================
// 4. TRIAL BALANCE
// ========================

async function loadTrialBalance() {
  const from = document.getElementById("tbFromDate")?.value || "";
  const to = document.getElementById("tbToDate")?.value || "";
  const tbody = document.getElementById("tbTableBody");
  const tfoot = document.getElementById("tbTableFoot");

  tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">جاري توليد ميزان المراجعة...</td></tr>';

  try {
    const regId = document.getElementById("tbRegisterFilter")?.value || "";
    let url = `/api/accounting/reports/trial-balance?from=${from}&to=${to}`;
    if (regId) url += `&commercialRegisterId=${encodeURIComponent(regId)}`;
    const res = await Api.get(url);

    if (!res.rows || !res.rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted" style="padding:32px;">لا توجد أرصدة أو حركات في ميزان المراجعة لهذه الفترة.</td></tr>';
      tfoot.innerHTML = "";
      return;
    }

    tbody.innerHTML = res.rows.map(r => `
      <tr>
        <td><strong>${escapeHtml(r.accountCode)}</strong></td>
        <td>${escapeHtml(r.accountNameAr)}</td>
        <td style="text-align:left;">${r.openingDebit > 0 ? formatNumber(r.openingDebit) : '—'}</td>
        <td style="text-align:left;">${r.openingCredit > 0 ? formatNumber(r.openingCredit) : '—'}</td>
        <td style="text-align:left;">${r.periodDebit > 0 ? formatNumber(r.periodDebit) : '—'}</td>
        <td style="text-align:left;">${r.periodCredit > 0 ? formatNumber(r.periodCredit) : '—'}</td>
        <td style="text-align:left; font-weight:700;">${r.endingDebit > 0 ? formatNumber(r.endingDebit) : '—'}</td>
        <td style="text-align:left; font-weight:700;">${r.endingCredit > 0 ? formatNumber(r.endingCredit) : '—'}</td>
      </tr>
    `).join("");

    tfoot.innerHTML = `
      <tr>
        <td colspan="2">الإجمالي العام (المجموع المتوازن):</td>
        <td style="text-align:left;">${formatNumber(res.totalOpeningDebit)}</td>
        <td style="text-align:left;">${formatNumber(res.totalOpeningCredit)}</td>
        <td style="text-align:left;">${formatNumber(res.totalPeriodDebit)}</td>
        <td style="text-align:left;">${formatNumber(res.totalPeriodCredit)}</td>
        <td style="text-align:left; color:var(--primary); font-size:14px;">${formatNumber(res.totalEndingDebit)}</td>
        <td style="text-align:left; color:var(--primary); font-size:14px;">${formatNumber(res.totalEndingCredit)}</td>
      </tr>
    `;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger">خطأ: ${escapeHtml(err.message)}</td></tr>`;
  }
}

// ========================
// 5. FINANCIAL STATEMENTS
// ========================

async function loadFinancialStatements() {
  const from = document.getElementById("fsFromDate")?.value || "";
  const to = document.getElementById("fsToDate")?.value || "";

  try {
    const regId = document.getElementById("fsRegisterFilter")?.value || "";
    let isUrl = `/api/accounting/reports/income-statement?from=${from}&to=${to}`;
    let bsUrl = `/api/accounting/reports/balance-sheet?asOf=${to}`;
    if (regId) {
      isUrl += `&commercialRegisterId=${encodeURIComponent(regId)}`;
      bsUrl += `&commercialRegisterId=${encodeURIComponent(regId)}`;
    }
    const is = await Api.get(isUrl);
    const bs = await Api.get(bsUrl);

    document.getElementById("kpiRevenue").textContent = `${formatNumber(is.totalRevenue)} DZD`;
    document.getElementById("kpiCogs").textContent = `${formatNumber(is.totalCogs)} DZD`;
    document.getElementById("kpiMargin").textContent = `${formatNumber(is.grossMargin)} DZD`;
    document.getElementById("kpiExpenses").textContent = `${formatNumber(is.totalOperatingExpenses)} DZD`;

    const netEl = document.getElementById("kpiNetProfit");
    const netCard = document.getElementById("kpiNetProfitCard");
    netEl.textContent = `${formatNumber(is.netProfit)} DZD`;

    if (is.netProfit >= 0) {
      netCard.className = "kpi-card success";
    } else {
      netCard.className = "kpi-card danger";
    }

    document.getElementById("bilanAssetsBadge").textContent = `${formatNumber(bs.totalAssets)} DZD`;
    document.getElementById("bilanLiabilitiesBadge").textContent = `${formatNumber(bs.totalLiabilities + bs.totalEquity)} DZD`;
  } catch (err) {
    toast(err.message, "error");
  }
}

// ========================
// 6. FISCAL YEARS & PERIODS
// ========================

async function loadFiscalYears() {
  const tbody = document.getElementById("fiscalYearsTableBody");
  if (!tbody) return;

  try {
    const years = await Api.get("/api/accounting/fiscal-years");
    if (!years || !years.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">لا توجد سنوات مالية مسجلة.</td></tr>';
      return;
    }

    tbody.innerHTML = years.map(y => `
      <tr>
        <td><strong>${escapeHtml(y.name)}</strong></td>
        <td>${escapeHtml(y.startDate)}</td>
        <td>${escapeHtml(y.endDate)}</td>
        <td>
          <span class="badge ${y.closed ? 'badge-danger' : 'badge-success'}">
            ${y.closed ? 'مغلقة' : 'مفتوحة'}
          </span>
        </td>
        <td>
          <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="loadPeriods(${y.id})">
            عرض الأشهر (${y.periods ? y.periods.length : 12})
          </button>
        </td>
      </tr>
    `).join("");

    if (years.length) loadPeriods(years[0].id);
  } catch (err) {
    console.error(err);
  }
}

async function loadPeriods(fiscalYearId) {
  const tbody = document.getElementById("periodsTableBody");
  if (!tbody) return;

  try {
    const periods = await Api.get(`/api/accounting/fiscal-years/${fiscalYearId}/periods`);
    tbody.innerHTML = periods.map(p => `
      <tr>
        <td>${p.periodNumber}</td>
        <td><strong>${escapeHtml(p.name)}</strong></td>
        <td>${escapeHtml(p.startDate)}</td>
        <td>${escapeHtml(p.endDate)}</td>
        <td>
          <span class="badge ${p.closed ? 'badge-danger' : 'badge-success'}">
            ${p.closed ? 'مقفلة 🔒' : 'مفتوحة 🔓'}
          </span>
        </td>
        <td>
          ${p.closed ? `
            <button class="btn btn-outline" style="padding:4px 8px; font-size:11px;" onclick="togglePeriod(${p.id}, false)">
              إعادة الفتح 🔓
            </button>
          ` : `
            <button class="btn btn-outline" style="padding:4px 8px; font-size:11px; color:#b91c1c;" onclick="togglePeriod(${p.id}, true)">
              إقفال الشهر 🔒
            </button>
          `}
        </td>
      </tr>
    `).join("");
  } catch (err) {
    console.error(err);
  }
}

async function togglePeriod(id, close) {
  const action = close ? "إقفال" : "إعادة فتح";
  if (!confirm(`هل أنت متأكد من ${action} هذه الفترة المحاسبية؟`)) return;

  try {
    const endpoint = close ? `/api/accounting/periods/${id}/close` : `/api/accounting/periods/${id}/reopen`;
    await Api.post(endpoint, {});
    toast(`تم ${action} الفترة بنجاح`, "success");
    loadFiscalYears();
  } catch (err) {
    toast(err.message, "error");
  }
}
