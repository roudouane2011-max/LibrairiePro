/**
 * LibrairiePro - Cash Register, Safe & Session Lifecycle Management
 * EL GOLEA DEV - Algerian Accounting & POS Cash System
 */

let accounts = [];
let currentSession = null;
let currentTxPage = 0;
let currentSessionsPage = 0;
const PAGE_SIZE = 20;

document.addEventListener("DOMContentLoaded", async () => {
    requireAuth();
    renderLayout("Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ ÙˆØ§Ù„Ø®Ø²ÙŠÙ†Ø©");

    const pageContent = document.getElementById("pageContent");
    const container = document.getElementById("contentContainer");
    if (pageContent && container) {
        pageContent.appendChild(container);
        container.style.display = "block";
    }

    initTabs();

    await loadAccounts();
    await checkCurrentSession();
    await loadTransactions();
    await loadSessionsHistory();

    // Event listeners
    document.getElementById("refreshTxBtn")?.addEventListener("click", () => {
        currentTxPage = 0;
        loadTransactions();
    });

    document.getElementById("refreshSessionsBtn")?.addEventListener("click", () => {
        currentSessionsPage = 0;
        loadSessionsHistory();
    });

    document.getElementById("txAccountFilter")?.addEventListener("change", () => {
        currentTxPage = 0;
        loadTransactions();
    });

    document.getElementById("openManualTxBtn")?.addEventListener("click", () => {
        populateAccountSelect("manualTxAccountSelect");
        openModal("manualTxModal");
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

function initTabs() {
    const tabBtns = document.querySelectorAll("#cashTabs .tab");
    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            tabBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");

            const targetId = btn.getAttribute("data-tab");
            document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
            const targetPanel = document.getElementById(targetId);
            if (targetPanel) targetPanel.classList.add("active");
        });
    });
}

async function loadAccounts() {
    try {
        accounts = await Api.get("/api/accounting/cash/accounts");
        renderAccountsOverview(accounts);
        populateAccountSelect("txAccountFilter", true);
        populateAccountSelect("openSessionAccountSelect");
        populateAccountSelect("manualTxAccountSelect");
    } catch (e) {
        console.error("Failed to load cash accounts:", e);
    }
}

function renderAccountsOverview(accs) {
    const grid = document.getElementById("accountsOverviewGrid");
    if (!grid) return;

    if (!accs || accs.length === 0) {
        grid.innerHTML = '<div style="color:var(--text-muted); padding:16px;">Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø­Ø³Ø§Ø¨Ø§Øª Ù…Ø§Ù„ÙŠØ© Ù…Ø¹Ø±ÙØ©.</div>';
        return;
    }

    grid.innerHTML = accs.map(a => {
        let typeLabel = "ØµÙ†Ø¯ÙˆÙ‚";
        let cardClass = "kpi-card";
        if (a.type === "BANK") {
            typeLabel = "Ø­Ø³Ø§Ø¨ Ø¨Ù†ÙƒÙŠ / Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø± (CCP)";
            cardClass = "kpi-card info";
        } else if (a.type === "POS_CASH") {
            typeLabel = "ØµÙ†Ø¯ÙˆÙ‚ Ù†Ù‚Ø·Ø© Ø§Ù„Ø¨ÙŠØ¹ (POS)";
            cardClass = "kpi-card success";
        } else {
            typeLabel = "Ø®Ø²ÙŠÙ†Ø© Ø±Ø¦ÙŠØ³ÙŠØ© (Coffre-fort)";
            cardClass = "kpi-card warning";
        }

        return `
            <div class="${cardClass}">
                <div class="kpi-title">${escapeHtml(a.name)} &bull; ${typeLabel}</div>
                <div class="kpi-value">${formatDZD(a.currentBalance)}</div>
                <div style="font-size:12px; color:var(--text-muted); margin-top:6px; font-family:'Almarai';">
                    ÙƒÙˆØ¯ Ø§Ù„Ø­Ø³Ø§Ø¨: ${a.accountCode} ${a.accountNumber ? ' | Ø±Ù‚Ù…: ' + a.accountNumber : ''}
                </div>
            </div>
        `;
    }).join("");
}

function populateAccountSelect(selectId, includeAllOption = false) {
    const sel = document.getElementById(selectId);
    if (!sel) return;

    let opts = includeAllOption ? '<option value="">Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ø³Ø§Ø¨Ø§Øª Ø§Ù„Ù…Ø§Ù„ÙŠØ© ÙˆØ§Ù„Ø®Ø²Ø§Ø¦Ù†</option>' : '';
    opts += accounts.map(a => `<option value="${a.id}">${a.name} [Ø±ØµÙŠØ¯: ${formatDZD(a.currentBalance)}]</option>`).join("");
    sel.innerHTML = opts;
}

async function checkCurrentSession() {
    const card = document.getElementById("activeSessionCard");
    const title = document.getElementById("sessionTitle");
    const badge = document.getElementById("sessionStatusBadge");
    const sub = document.getElementById("sessionSubtitle");
    const actions = document.getElementById("sessionActions");
    const metricsGrid = document.getElementById("sessionMetricsGrid");

    try {
        currentSession = await Api.get("/api/accounting/cash/current-session");

        if (currentSession && currentSession.status === "OPEN") {
            title.textContent = `Ø¬Ù„Ø³Ø© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø§Ù„Ù†Ø´Ø·Ø©: ${currentSession.cashAccountName || ''} (${currentSession.sessionNumber})`;
            badge.textContent = "Ù…ÙØªÙˆØ­Ø© ÙˆÙ†Ø´Ø·Ø©";
            badge.style.background = "#dcfce7";
            badge.style.color = "#166534";

            const openTime = currentSession.openedAt ? new Date(currentSession.openedAt).toLocaleString("ar-DZ") : "";
            sub.textContent = `Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„: ${currentSession.userName || 'Ø£Ù†Øª'} | ØªÙ… Ø§Ù„ÙØªØ­ ÙÙŠ: ${openTime}`;

            document.getElementById("sOpeningBalance").textContent = formatDZD(currentSession.openingBalance);
            document.getElementById("sTotalIn").textContent = formatDZD(currentSession.totalIn);
            document.getElementById("sTotalOut").textContent = formatDZD(currentSession.totalOut);
            document.getElementById("sExpectedBalance").textContent = formatDZD(currentSession.expectedBalance);
            metricsGrid.style.display = "grid";

            actions.innerHTML = `
                <button class="btn btn-outline" onclick="openManualTxModal()">âž• Ø­Ø±ÙƒØ© ÙŠØ¯ÙˆÙŠØ©</button>
                <button class="btn btn-primary" style="background:#dc2626; border-color:#dc2626;" onclick="openCloseSessionModal()">ðŸ”’ Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ ÙˆÙ…Ø·Ø§Ø¨Ù‚Ø© Ø§Ù„Ø¬Ø±Ø¯</button>
            `;
        } else {
            currentSession = null;
            title.textContent = "Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¬Ù„Ø³Ø© ØµÙ†Ø¯ÙˆÙ‚ Ù…ÙØªÙˆØ­Ø© Ø­Ø§Ù„ÙŠÙ‹Ø§";
            badge.textContent = "Ù…ØºÙ„Ù‚Ø©";
            badge.style.background = "#fee2e2";
            badge.style.color = "#991b1b";
            sub.textContent = "Ù„Ø¨Ø¯Ø¡ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª ÙˆØ­Ø±ÙƒØ§Øª Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ØŒ Ù‚Ù… Ø¨ÙØªØ­ Ø¬Ù„Ø³Ø© Ø¬Ø¯ÙŠØ¯Ø© Ø¨ØªØ­Ø¯ÙŠØ¯ Ø§Ù„Ø±ØµÙŠØ¯ Ø§Ù„Ø§ÙØªØªØ§Ø­ÙŠ.";
            metricsGrid.style.display = "none";

            actions.innerHTML = `
                <button class="btn btn-primary" onclick="openStartSessionModal()">ðŸ”“ ÙØªØ­ Ø¬Ù„Ø³Ø© ØµÙ†Ø¯ÙˆÙ‚ Ø¬Ø¯ÙŠØ¯Ø© (Ouverture)</button>
            `;
        }
    } catch (e) {
        console.error("Failed to check current session:", e);
    }
}

function openStartSessionModal() {
    populateAccountSelect("openSessionAccountSelect");
    const openBalInput = document.getElementById("openSessionOpeningBalance");
    if (openBalInput) {
        const sel = document.getElementById("openSessionAccountSelect");
        const acc = accounts.find(a => a.id == sel.value);
        openBalInput.value = acc ? acc.currentBalance : 0;
    }
    openModal("openSessionModal");
}

async function submitOpenSession(e) {
    e.preventDefault();
    const btn = document.getElementById("confirmOpenSessionBtn");
    if (btn) btn.disabled = true;

    try {
        const accId = document.getElementById("openSessionAccountSelect").value;
        const openingBalance = document.getElementById("openSessionOpeningBalance").value;

        if (!accId) {
            alert("ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚");
            if (btn) btn.disabled = false;
            return;
        }

        const payload = {
            cashAccountId: Number(accId),
            openingBalance: Number(openingBalance) || 0
        };

        await Api.post("/api/accounting/cash/open-session", payload);
        toast("ØªÙ… ÙØªØ­ Ø¬Ù„Ø³Ø© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø¨Ù†Ø¬Ø§Ø­", "success");
        closeModal("openSessionModal");

        await Promise.all([
            loadAccounts(),
            checkCurrentSession(),
            loadSessionsHistory()
        ]);
    } catch (err) {
        alert("ÙØ´Ù„ ÙØªØ­ Ø§Ù„Ø¬Ù„Ø³Ø©: " + (err.message || "ØªØ£ÙƒØ¯ Ù…Ù† Ø¹Ø¯Ù… ÙˆØ¬ÙˆØ¯ Ø¬Ù„Ø³Ø© Ø£Ø®Ø±Ù‰ Ù…ÙØªÙˆØ­Ø© Ù„Ù†ÙØ³ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function openCloseSessionModal() {
    if (!currentSession) return;

    document.getElementById("closeModalOpening").textContent = formatDZD(currentSession.openingBalance);
    document.getElementById("closeModalIn").textContent = formatDZD(currentSession.totalIn);
    document.getElementById("closeModalOut").textContent = formatDZD(currentSession.totalOut);
    document.getElementById("closeModalExpected").textContent = formatDZD(currentSession.expectedBalance);

    const actualInput = document.getElementById("closeModalActualInput");
    if (actualInput) {
        actualInput.value = currentSession.expectedBalance;
    }
    calcDifference();
    openModal("closeSessionModal");
}

function calcDifference() {
    if (!currentSession) return;
    const actual = Number(document.getElementById("closeModalActualInput").value) || 0;
    const expected = Number(currentSession.expectedBalance) || 0;
    const diff = actual - expected;

    const banner = document.getElementById("diffBanner");
    const valSpan = document.getElementById("diffValue");

    if (Math.abs(diff) < 0.001) {
        banner.style.background = "#dcfce7";
        banner.style.color = "#166534";
        valSpan.textContent = "0.00 Ø¯.Ø¬ (Ù…Ø·Ø§Ø¨Ù‚ ØªÙ…Ø§Ù…Ù‹Ø§)";
    } else if (diff > 0) {
        banner.style.background = "#dbeafe";
        banner.style.color = "#1e40af";
        valSpan.textContent = `+${formatDZD(diff)} (ÙØ§Ø¦Ø¶ Ù†Ù‚Ø¯ÙŠ)`;
    } else {
        banner.style.background = "#fee2e2";
        banner.style.color = "#991b1b";
        valSpan.textContent = `${formatDZD(diff)} (Ø¹Ø¬Ø² Ù†Ù‚Ø¯ÙŠ Ù…Ø·Ù„ÙˆØ¨ Ø§Ù„ØªØ¨Ø±ÙŠØ±)`;
    }
}

async function submitCloseSession(e) {
    e.preventDefault();
    if (!currentSession) return;

    const btn = document.getElementById("confirmCloseSessionBtn");
    if (btn) btn.disabled = true;

    try {
        const actual = document.getElementById("closeModalActualInput").value;
        const notes = document.getElementById("closeModalNotes").value.trim();

        const payload = {
            actualBalance: Number(actual),
            closingNotes: notes || null
        };

        await Api.post(`/api/accounting/cash/sessions/${currentSession.id}/close`, payload);
        toast("ØªÙ… Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ ÙˆÙ…Ø·Ø§Ø¨Ù‚Ø© Ø§Ù„Ø¬Ø±Ø¯ Ø¨Ù†Ø¬Ø§Ø­", "success");
        closeModal("closeSessionModal");

        await Promise.all([
            loadAccounts(),
            checkCurrentSession(),
            loadSessionsHistory()
        ]);
    } catch (err) {
        alert("ÙØ´Ù„ Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„Ø¬Ù„Ø³Ø©: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function openManualTxModal() {
    populateAccountSelect("manualTxAccountSelect");
    if (currentSession && currentSession.cashAccountId) {
        document.getElementById("manualTxAccountSelect").value = currentSession.cashAccountId;
    }
    openModal("manualTxModal");
}

async function submitManualTx(e) {
    e.preventDefault();
    const btn = document.getElementById("confirmManualTxBtn");
    if (btn) btn.disabled = true;

    try {
        const accId = document.getElementById("manualTxAccountSelect").value;
        const type = document.getElementById("manualTxTypeSelect").value;
        const amount = document.getElementById("manualTxAmount").value;
        const ref = document.getElementById("manualTxRef").value.trim();
        const notes = document.getElementById("manualTxNotes").value.trim();

        if (!accId || !amount || !notes) {
            alert("ÙŠØ±Ø¬Ù‰ Ù…Ù„Ø¡ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ„ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©");
            if (btn) btn.disabled = false;
            return;
        }

        const payload = {
            cashAccountId: Number(accId),
            type: type,
            amount: Number(amount),
            reference: ref || null,
            notes: notes
        };

        await Api.post("/api/accounting/cash/transactions", payload);
        toast("ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø­Ø±ÙƒØ© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªØ­Ø¯ÙŠØ« Ø§Ù„Ø±ØµÙŠØ¯", "success");
        closeModal("manualTxModal");
        document.getElementById("manualTxForm").reset();

        await Promise.all([
            loadAccounts(),
            checkCurrentSession(),
            loadTransactions()
        ]);
    } catch (err) {
        alert("ÙØ´Ù„ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø­Ø±ÙƒØ©: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function loadTransactions() {
    const tbody = document.getElementById("txTableBody");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-muted);">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø­Ø±ÙƒØ§Øª Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚...</td></tr>';

    const accId = document.getElementById("txAccountFilter")?.value || "";
    let url = `/api/accounting/cash/transactions?page=${currentTxPage}&size=${PAGE_SIZE}`;
    if (accId) url += `&cashAccountId=${encodeURIComponent(accId)}`;

    try {
        const res = await Api.get(url);
        const items = res.content || [];
        const totalPages = res.totalPages || 1;

        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-muted);">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø±ÙƒØ§Øª Ù…Ø³Ø¬Ù„Ø©.</td></tr>';
            renderPagination("txPagination", currentTxPage, 1, changeTxPage);
            return;
        }

        tbody.innerHTML = items.map(tx => {
            const isPositive = ["SALE", "RECEIPT", "CUSTOMER_PAYMENT", "TRANSFER_IN"].includes(tx.type);
            const amtClass = isPositive ? "color:#059669;" : "color:#dc2626;";
            const prefix = isPositive ? "+" : "-";

            let typeBadge = `<span class="badge" style="background:#e2e8f0; color:#334155;">${tx.type}</span>`;
            if (tx.type === "SALE") typeBadge = '<span class="badge" style="background:#dcfce7; color:#166534;">Ù…Ø¨ÙŠØ¹Ø§Øª Ù†Ù‚Ø¯Ø§Ù‹</span>';
            else if (tx.type === "EXPENSE") typeBadge = '<span class="badge" style="background:#fee2e2; color:#991b1b;">Ù…ØµØ±ÙˆÙØ§Øª</span>';
            else if (tx.type === "RECEIPT") typeBadge = '<span class="badge" style="background:#e0f2fe; color:#0369a1;">Ø¥ÙŠØ¯Ø§Ø¹ Ù†Ù‚Ø¯ÙŠ</span>';
            else if (tx.type === "PAYMENT") typeBadge = '<span class="badge" style="background:#fef3c7; color:#92400e;">Ø³Ø­Ø¨ Ù†Ù‚Ø¯ÙŠ</span>';
            else if (tx.type === "SALE_RETURN") typeBadge = '<span class="badge" style="background:#fef2f2; color:#b91c1c;">Ù…Ø±ØªØ¬Ø¹ Ø¨ÙŠØ¹</span>';
            else if (tx.type === "CUSTOMER_PAYMENT") typeBadge = '<span class="badge" style="background:#ecfdf5; color:#047857;">ØªØ­ØµÙŠÙ„ Ø¹Ù…ÙŠÙ„</span>';
            else if (tx.type === "SUPPLIER_PAYMENT") typeBadge = '<span class="badge" style="background:#fff7ed; color:#c2410c;">Ø¯ÙØ¹ Ù„Ù…ÙˆØ±Ø¯</span>';

            const createdTime = tx.createdAt ? new Date(tx.createdAt).toLocaleString("ar-DZ") : "â€”";

            return `
                <tr>
                    <td style="font-family:'Almarai'; font-weight:700;">${tx.txNumber}</td>
                    <td style="font-size:12px;">${createdTime}</td>
                    <td><strong>${tx.cashAccountName || 'â€”'}</strong></td>
                    <td>${typeBadge}</td>
                    <td style="font-family:'Almarai'; font-weight:800; ${amtClass} text-align:left;">
                        ${prefix}${formatDZD(tx.amount)}
                    </td>
                    <td style="font-family:'Almarai'; font-weight:700; color:#1e293b; text-align:left;">
                        ${formatDZD(tx.balanceAfter)}
                    </td>
                    <td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(tx.reference || 'â€”')}</td>
                    <td>${escapeHtml(tx.notes || 'â€”')}</td>
                    <td style="text-align:center;">
                        <button class="btn btn-outline" style="padding:2px 8px; font-size:11px;" onclick="printCashTx(${tx.id})">Ø·Ø¨Ø§Ø¹Ø© Ø³Ù†Ø¯ ðŸ–¨ï¸</button>
                    </td>
                </tr>
            `;
        }).join("");

        window.currentTransactionsCache = items;
        renderPagination("txPagination", currentTxPage, totalPages, changeTxPage);
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:#ef4444; padding:24px;">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø­Ø±ÙƒØ§Øª: ${escapeHtml(e.message)}</td></tr>`;
    }
}

function changeTxPage(p) {
    currentTxPage = p;
    loadTransactions();
}

async function loadSessionsHistory() {
    const tbody = document.getElementById("sessionsTableBody");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-muted);">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø³Ø¬Ù„ Ø§Ù„Ø¬Ù„Ø³Ø§Øª...</td></tr>';

    try {
        const res = await Api.get(`/api/accounting/cash/sessions?page=${currentSessionsPage}&size=${PAGE_SIZE}`);
        const items = res.content || [];
        const totalPages = res.totalPages || 1;

        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-muted);">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø¬Ù„Ø³Ø§Øª Ù…Ø³Ø¬Ù„Ø© Ø¨Ø¹Ø¯.</td></tr>';
            renderPagination("sessionsPagination", currentSessionsPage, 1, changeSessionsPage);
            return;
        }

        tbody.innerHTML = items.map(s => {
            const isOpen = s.status === "OPEN";
            const statusBadge = isOpen
                ? '<span class="badge" style="background:#dcfce7; color:#166534;">Ù…ÙØªÙˆØ­Ø©</span>'
                : '<span class="badge" style="background:#e2e8f0; color:#475569;">Ù…ØºÙ„Ù‚Ø©</span>';

            const diff = Number(s.differenceAmount) || 0;
            let diffHtml = '<span style="color:#059669; font-weight:700;">0.00 Ø¯.Ø¬</span>';
            if (isOpen) {
                diffHtml = '<span style="color:#64748b;">Ù‚ÙŠØ¯ Ø§Ù„Ù†Ø´Ø§Ø·</span>';
            } else if (diff < 0) {
                diffHtml = `<span style="color:#dc2626; font-weight:800;">${formatDZD(diff)} (Ø¹Ø¬Ø²)</span>`;
            } else if (diff > 0) {
                diffHtml = `<span style="color:#2563eb; font-weight:800;">+${formatDZD(diff)} (ÙØ§Ø¦Ø¶)</span>`;
            }

            const openTime = s.openedAt ? new Date(s.openedAt).toLocaleString("ar-DZ") : "â€”";
            const closeTime = s.closedAt ? new Date(s.closedAt).toLocaleString("ar-DZ") : "â€”";

            return `
                <tr>
                    <td style="font-family:'Almarai'; font-weight:700;">${s.sessionNumber}</td>
                    <td><strong>${s.cashAccountName || 'â€”'}</strong></td>
                    <td>${s.userName || 'â€”'}</td>
                    <td style="font-size:12px;">${openTime}</td>
                    <td style="font-size:12px;">${closeTime}</td>
                    <td style="font-family:'Almarai';">${formatDZD(s.openingBalance)}</td>
                    <td style="font-family:'Almarai'; color:#1d4ed8; font-weight:700;">${formatDZD(s.expectedBalance)}</td>
                    <td style="font-family:'Almarai'; font-weight:700;">${s.actualBalance != null ? formatDZD(s.actualBalance) : 'â€”'}</td>
                    <td>${diffHtml}</td>
                    <td>${statusBadge}</td>
                </tr>
            `;
        }).join("");

        renderPagination("sessionsPagination", currentSessionsPage, totalPages, changeSessionsPage);
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; color:#ef4444; padding:24px;">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø³Ø¬Ù„ Ø§Ù„Ø¬Ù„Ø³Ø§Øª: ${escapeHtml(e.message)}</td></tr>`;
    }
}

function changeSessionsPage(p) {
    currentSessionsPage = p;
    loadSessionsHistory();
}

function renderPagination(elementId, current, total, onPageChange) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (total <= 1) {
        el.innerHTML = "";
        return;
    }

    el.innerHTML = `
        <div style="font-size:13px; color:var(--text-muted);">Ø§Ù„ØµÙØ­Ø© ${current + 1} Ù…Ù† ${total}</div>
        <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" ${current <= 0 ? 'disabled' : ''} id="${elementId}_prev">Ø§Ù„Ø³Ø§Ø¨Ù‚</button>
            <button class="btn btn-outline" ${current >= total - 1 ? 'disabled' : ''} id="${elementId}_next">Ø§Ù„ØªØ§Ù„ÙŠ</button>
        </div>
    `;

    document.getElementById(`${elementId}_prev`)?.addEventListener("click", () => onPageChange(current - 1));
    document.getElementById(`${elementId}_next`)?.addEventListener("click", () => onPageChange(current + 1));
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

window.printCashTx = function(id) {
    const list = window.currentTransactionsCache || [];
    const tx = list.find(x => x.id === id);
    if (tx && typeof printCashMovement === "function") {
        printCashMovement(tx);
    } else {
        alert("ØªØ¹Ø°Ø± Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø¨ÙŠØ§Ù†Ø§Øª Ø­Ø±ÙƒØ© Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ Ø£Ùˆ Ø®Ø¯Ù…Ø© Ø§Ù„Ø·Ø¨Ø§Ø¹Ø© ØºÙŠØ± Ø¬Ø§Ù‡Ø²Ø©");
    }
};


