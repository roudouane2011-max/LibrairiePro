/**
 * LibrairiePro - Operating Expenses & SCF Posting Engine Interface
 * EL GOLEA DEV - Algerian Accounting System
 */

let CURRENT_PAGE = 0;
const PAGE_SIZE = 20;
let categoriesList = [];
let cashAccountsList = [];

document.addEventListener("DOMContentLoaded", async () => {
    requireAuth();
    renderLayout("Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª Ø§Ù„ØªØ´ØºÙŠÙ„ÙŠØ©");

    const pageContent = document.getElementById("pageContent");
    const container = document.getElementById("contentContainer");
    if (pageContent && container) {
        pageContent.appendChild(container);
        container.style.display = "block";
    }

    // Set default date for new expense
    const today = new Date().toISOString().split("T")[0];
    const expenseDateEl = document.getElementById("expenseDate");
    if (expenseDateEl) expenseDateEl.value = today;

    // Load initial reference data
    await Promise.all([
        loadExpenseCategories(),
        loadCashAccounts()
    ]);

    // Initial expenses load
    await loadExpenses();

    // Event listeners
    document.getElementById("openNewExpenseModalBtn")?.addEventListener("click", () => {
        openModal("newExpenseModal");
    });

    document.getElementById("manageCategoriesBtn")?.addEventListener("click", () => {
        openModal("categoriesModal");
        loadCategoriesTable();
        loadClass6Accounts();
    });

    document.getElementById("filterExpensesBtn")?.addEventListener("click", () => {
        CURRENT_PAGE = 0;
        loadExpenses();
    });

    document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
        document.getElementById("expenseSearchInput").value = "";
        document.getElementById("expenseCategoryFilter").value = "";
        document.getElementById("expenseFromDate").value = "";
        document.getElementById("expenseToDate").value = "";
        CURRENT_PAGE = 0;
        loadExpenses();
    });

    document.getElementById("expenseSearchInput")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            CURRENT_PAGE = 0;
            loadExpenses();
        }
    });
});

function formatDZD(val) {
    const num = Number(val) || 0;
    return num.toLocaleString("fr-DZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " Ø¯.Ø¬";
}

function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove("hidden");
}

function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add("hidden");
}

async function loadExpenseCategories() {
    try {
        categoriesList = await Api.get("/api/accounting/expenses/categories");
        const filterSel = document.getElementById("expenseCategoryFilter");
        const formSel = document.getElementById("expenseCategorySelect");

        if (filterSel) {
            filterSel.innerHTML = '<option value="">Ø¬Ù…ÙŠØ¹ ÙØ¦Ø§Øª Ø§Ù„Ù…ØµØ§Ø±ÙŠÙ</option>' +
                categoriesList.map(c => `<option value="${c.id}">${c.nameAr} (${c.accountCode})</option>`).join("");
        }
        if (formSel) {
            formSel.innerHTML = '<option value="">-- Ø§Ø®ØªØ± Ø§Ù„ÙØ¦Ø© --</option>' +
                categoriesList.map(c => `<option value="${c.id}">${c.nameAr} - ${c.nameFr || ''} (${c.accountCode})</option>`).join("");
        }
    } catch (e) {
        console.error("Failed to load expense categories:", e);
    }
}

async function loadCashAccounts() {
    try {
        cashAccountsList = await Api.get("/api/accounting/cash/accounts");
        const formSel = document.getElementById("expenseCashAccountSelect");
        if (formSel) {
            formSel.innerHTML = '<option value="">-- Ø§Ø®ØªØ± Ø§Ù„Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…Ø§Ù„ÙŠ --</option>' +
                cashAccountsList.map(a => `<option value="${a.id}">${a.name} [Ø±ØµÙŠØ¯: ${formatDZD(a.currentBalance)}]</option>`).join("");
            if (cashAccountsList.length > 0) {
                formSel.value = cashAccountsList[0].id;
            }
        }
    } catch (e) {
        console.error("Failed to load cash accounts:", e);
    }
}

async function loadExpenses() {
    const tbody = document.getElementById("expensesTableBody");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-muted);">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª...</td></tr>';

    const q = document.getElementById("expenseSearchInput")?.value?.trim() || "";
    const catId = document.getElementById("expenseCategoryFilter")?.value || "";
    const from = document.getElementById("expenseFromDate")?.value || "";
    const to = document.getElementById("expenseToDate")?.value || "";

    let url = `/api/accounting/expenses?page=${CURRENT_PAGE}&size=${PAGE_SIZE}`;
    if (q) url += `&q=${encodeURIComponent(q)}`;
    if (catId) url += `&categoryId=${encodeURIComponent(catId)}`;
    if (from) url += `&from=${encodeURIComponent(from)}`;
    if (to) url += `&to=${encodeURIComponent(to)}`;

    try {
        const res = await Api.get(url);
        const items = res.content || [];
        const totalElements = res.totalElements || 0;
        const totalPages = res.totalPages || 1;

        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-muted);">Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…ØµØ±ÙˆÙØ§Øª Ù…Ø³Ø¬Ù„Ø© ØªØ·Ø§Ø¨Ù‚ Ø´Ø±ÙˆØ· Ø§Ù„Ø¨Ø­Ø«.</td></tr>';
            updateKpis([], 0);
            renderPagination(0, 1);
            return;
        }

        let runningSum = 0;
        tbody.innerHTML = items.map(exp => {
            const amount = Number(exp.amount) || 0;
            runningSum += amount;

            let payBadge = '<span class="badge" style="background:#e0f2fe; color:#0369a1;">Ù†Ù‚Ø¯Ù‹Ø§</span>';
            if (exp.paymentMethod === "BANK_TRANSFER") {
                payBadge = '<span class="badge" style="background:#f3e8ff; color:#6b21a8;">ØªØ­ÙˆÙŠÙ„ Ø¨Ù†ÙƒÙŠ</span>';
            } else if (exp.paymentMethod === "CHECK") {
                payBadge = '<span class="badge" style="background:#fef3c7; color:#92400e;">Ø´ÙŠÙƒ</span>';
            }

            const entryBadge = exp.journalEntryId
                ? `<a href="/accounting.html?entry=${exp.journalEntryId}" style="text-decoration:none; font-weight:700; color:#2563eb; background:#eff6ff; padding:3px 8px; border-radius:4px; font-size:11px;">Ù‚ÙŠØ¯ #${exp.journalEntryId}</a>`
                : '<span style="color:#94a3b8;">â€”</span>';

            return `
                <tr>
                    <td style="font-weight:700; font-family:'Almarai'; color:#334155;">${exp.expenseNumber || 'â€”'}</td>
                    <td>${exp.expenseDate || 'â€”'}</td>
                    <td><strong>${exp.categoryNameAr || 'â€”'}</strong> <br><small style="color:#64748b; font-family:'Almarai';">${exp.accountCode || ''}</small></td>
                    <td>${escapeHtml(exp.description || 'â€”')}</td>
                    <td>${escapeHtml(exp.beneficiary || 'â€”')}</td>
                    <td style="font-weight:800; color:#b91c1c; text-align:left; font-family:'Almarai';">${formatDZD(amount)}</td>
                    <td>${exp.cashAccountName || 'â€”'}</td>
                    <td>${payBadge}</td>
                    <td style="font-size:12px; font-family:'Almarai';">${escapeHtml(exp.receiptReference || 'â€”')}</td>
                    <td>${entryBadge}</td>
                    <td style="text-align:center;">
                        <button class="btn btn-outline" style="padding:2px 8px; font-size:11px;" onclick="printExpenseById(${exp.id})">Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ ðŸ–¨ï¸</button>
                    </td>
                </tr>
            `;
        }).join("");

        updateKpis(items, totalElements);
        renderPagination(CURRENT_PAGE, totalPages);
    } catch (e) {
        console.error("Failed to load expenses:", e);
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; color:#ef4444; padding:24px;">Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª: ${escapeHtml(e.message || "Ø®Ø·Ø£ ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙ")}</td></tr>`;
    }
}

function updateKpis(items, totalCount) {
    const todayStr = new Date().toISOString().split("T")[0];
    const thisMonthPrefix = todayStr.substring(0, 7); // YYYY-MM

    let todaySum = 0;
    let monthSum = 0;
    let filteredSum = 0;

    items.forEach(exp => {
        const amt = Number(exp.amount) || 0;
        filteredSum += amt;
        if (exp.expenseDate === todayStr) {
            todaySum += amt;
        }
        if (exp.expenseDate && exp.expenseDate.startsWith(thisMonthPrefix)) {
            monthSum += amt;
        }
    });

    const todayEl = document.getElementById("kpiTodayExpenses");
    if (todayEl) todayEl.textContent = formatDZD(todaySum);

    const monthEl = document.getElementById("kpiMonthExpenses");
    if (monthEl) monthEl.textContent = formatDZD(monthSum);

    const countEl = document.getElementById("kpiExpenseCount");
    if (countEl) countEl.textContent = totalCount;

    const filteredEl = document.getElementById("kpiFilteredTotal");
    if (filteredEl) filteredEl.textContent = formatDZD(filteredSum);
}

function renderPagination(current, total) {
    const pag = document.getElementById("expensesPagination");
    if (!pag) return;

    if (total <= 1) {
        pag.innerHTML = "";
        return;
    }

    pag.innerHTML = `
        <div style="font-size:13px; color:var(--text-muted);">Ø§Ù„ØµÙØ­Ø© ${current + 1} Ù…Ù† ${total}</div>
        <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" ${current <= 0 ? 'disabled' : ''} onclick="changePage(${current - 1})">Ø§Ù„Ø³Ø§Ø¨Ù‚</button>
            <button class="btn btn-outline" ${current >= total - 1 ? 'disabled' : ''} onclick="changePage(${current + 1})">Ø§Ù„ØªØ§Ù„ÙŠ</button>
        </div>
    `;
}

function changePage(p) {
    CURRENT_PAGE = p;
    loadExpenses();
}

async function submitNewExpense(e) {
    e.preventDefault();
    const btn = document.getElementById("saveExpenseBtn");
    if (btn) btn.disabled = true;

    try {
        const categoryId = document.getElementById("expenseCategorySelect").value;
        const expenseDate = document.getElementById("expenseDate").value;
        const amount = document.getElementById("expenseAmount").value;
        const cashAccountId = document.getElementById("expenseCashAccountSelect").value;
        const paymentMethod = document.getElementById("expensePaymentMethod").value;
        const beneficiary = document.getElementById("expenseBeneficiary").value.trim();
        const receiptReference = document.getElementById("expenseReceiptRef").value.trim();
        const description = document.getElementById("expenseDescription").value.trim();

        if (!categoryId || !expenseDate || !amount || !cashAccountId || !description) {
            alert("ÙŠØ±Ø¬Ù‰ Ù…Ù„Ø¡ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© Ø§Ù„Ø¥Ù„Ø²Ø§Ù…ÙŠØ©");
            if (btn) btn.disabled = false;
            return;
        }

        const payload = {
            categoryId: Number(categoryId),
            expenseDate: expenseDate,
            amount: Number(amount),
            cashAccountId: Number(cashAccountId),
            paymentMethod: paymentMethod,
            beneficiary: beneficiary || null,
            receiptReference: receiptReference || null,
            description: description
        };

        await Api.post("/api/accounting/expenses", payload);
        toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØµØ±ÙˆÙ ÙˆØªØ±Ø­ÙŠÙ„ Ø§Ù„Ù‚ÙŠØ¯ Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ÙŠ Ø¨Ù†Ø¬Ø§Ø­", "success");
        closeModal("newExpenseModal");
        document.getElementById("newExpenseForm").reset();

        const today = new Date().toISOString().split("T")[0];
        document.getElementById("expenseDate").value = today;

        CURRENT_PAGE = 0;
        await Promise.all([loadExpenses(), loadCashAccounts()]);
    } catch (err) {
        console.error("Failed to record expense:", err);
        alert("ÙØ´Ù„ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØµØ±ÙˆÙ: " + (err.message || "ØªØ£ÙƒØ¯ Ù…Ù† ÙˆØ¬ÙˆØ¯ ÙØªØ±Ø© Ù…Ø§Ù„ÙŠØ© Ù…ÙØªÙˆØ­Ø© ÙˆØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

// Category Management Functions
async function loadCategoriesTable() {
    const tbody = document.getElementById("categoriesTableBody");
    if (!tbody) return;

    try {
        const cats = await Api.get("/api/accounting/expenses/categories");
        categoriesList = cats;
        tbody.innerHTML = cats.map(c => `
            <tr>
                <td><strong>${escapeHtml(c.nameAr)}</strong></td>
                <td style="color:#64748b;">${escapeHtml(c.nameFr || 'â€”')}</td>
                <td style="font-family:'Almarai'; color:#2563eb; font-weight:700;">${c.accountCode || 'â€”'}</td>
                <td><span class="badge" style="background:#dcfce7; color:#166534;">Ù†Ø´Ø·</span></td>
            </tr>
        `).join("");
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#ef4444;">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ÙØ¦Ø§Øª: ${escapeHtml(e.message)}</td></tr>`;
    }
}

async function loadClass6Accounts() {
    const sel = document.getElementById("catAccountSelect");
    if (!sel) return;

    try {
        const accounts = await Api.get("/api/accounting/accounts?classNumber=6");
        sel.innerHTML = '<option value="">-- Ø§Ø®ØªØ± Ø­Ø³Ø§Ø¨ Ø§Ù„Ù…ØµØ§Ø±ÙŠÙ (Ø­Ù€/ 6xx) --</option>' +
            accounts.map(a => `<option value="${a.accountCode}">${a.accountCode} - ${a.nameAr} (${a.nameFr || ''})</option>`).join("");
    } catch (e) {
        console.error("Failed to load class 6 accounts:", e);
    }
}

async function submitNewCategory(e) {
    e.preventDefault();
    const btn = document.getElementById("saveCatBtn");
    if (btn) btn.disabled = true;

    try {
        const nameAr = document.getElementById("catNameAr").value.trim();
        const nameFr = document.getElementById("catNameFr").value.trim();
        const accountCode = document.getElementById("catAccountSelect").value;

        if (!nameAr || !accountCode) {
            alert("ÙŠØ±Ø¬Ù‰ Ù…Ù„Ø¡ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ø¥Ù„Ø²Ø§Ù…ÙŠØ©");
            if (btn) btn.disabled = false;
            return;
        }

        const payload = {
            nameAr: nameAr,
            nameFr: nameFr || null,
            accountCode: accountCode,
            active: true
        };

        await Api.post("/api/accounting/expenses/categories", payload);
        toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© ÙØ¦Ø© Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª Ø¨Ù†Ø¬Ø§Ø­", "success");
        document.getElementById("newCategoryForm").reset();

        await Promise.all([loadCategoriesTable(), loadExpenseCategories()]);
    } catch (err) {
        alert("ÙØ´Ù„ Ø¥Ø¶Ø§ÙØ© Ø§Ù„ÙØ¦Ø©: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

window.printExpenseById = async function(id) {
    try {
        const exp = await Api.get("/api/accounting/expenses/" + id);
        if (typeof printExpense === "function") {
            printExpense(exp);
        } else {
            alert("Ø®Ø¯Ù…Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© ØºÙŠØ± Ø¬Ø§Ù‡Ø²Ø©");
        }
    } catch (e) {
        toast("ØªØ¹Ø°Ø± Ø¬Ù„Ø¨ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ù…ØµØ±ÙˆÙ Ù„Ù„Ø·Ø¨Ø§Ø¹Ø©: " + (e.message || e), "error");
    }
};


