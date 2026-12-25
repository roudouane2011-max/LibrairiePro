/**
 * LibrairiePro - Commercial Registers & Historical Data Assignments
 * EL GOLEA DEV - Multi-tenant Commercial Registry Management
 */

let registers = [];
let currentHistPage = 0;
const HIST_PAGE_SIZE = 20;

document.addEventListener("DOMContentLoaded", async () => {
    requireAuth();
    renderLayout("Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©");

    const pageContent = document.getElementById("pageContent");
    const container = document.getElementById("contentContainer");
    if (pageContent && container) {
        pageContent.appendChild(container);
        container.style.display = "block";
    }

    initTabs();
    await loadRegisters();
    await updateActiveWorkingRegisterDisplay();
    await loadHistoricalSummary();

    // Event listeners
    document.getElementById("refreshRegistersBtn")?.addEventListener("click", loadRegisters);
    document.getElementById("openNewRegisterModalBtn")?.addEventListener("click", openCreateRegisterModal);
    document.getElementById("loadHistBtn")?.addEventListener("click", () => {
        currentHistPage = 0;
        loadUnassignedTransactions();
    });

    document.getElementById("batchAssignBtn")?.addEventListener("click", executeBatchAssign);

    document.getElementById("selectAllHistCb")?.addEventListener("change", function() {
        const checked = this.checked;
        document.querySelectorAll(".hist-item-cb").forEach(cb => cb.checked = checked);
    });

    document.getElementById("crSearchInput")?.addEventListener("input", filterRegistersTable);
});

function openModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove("hidden");
}

function closeModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add("hidden");
}

function initTabs() {
    const tabs = document.querySelectorAll("#registerTabs .tab");
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            tabs.forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            const targetId = tab.getAttribute("data-tab");
            document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
            const panel = document.getElementById(targetId);
            if (panel) panel.classList.add("active");

            if (targetId === "historicalTab") {
                loadHistoricalSummary();
                loadUnassignedTransactions();
            }
        });
    });
}

function toggleTvaRate() {
    const isSub = document.getElementById("crTvaSubject")?.value === "true";
    const grp = document.getElementById("tvaRateGroup");
    if (grp) grp.style.display = isSub ? "block" : "none";
}

async function updateActiveWorkingRegisterDisplay() {
    let activeId = localStorage.getItem("librairiepro_active_register_id");
    let activeName = localStorage.getItem("librairiepro_active_register_name");

    if (!activeId || !activeName) {
        try {
            const def = await Api.get("/api/commercial-registers/default");
            if (def) {
                activeId = def.id;
                activeName = def.tradeName;
                localStorage.setItem("librairiepro_active_register_id", activeId);
                localStorage.setItem("librairiepro_active_register_name", activeName);
            }
        } catch (e) {
            console.warn("Could not fetch default register:", e);
        }
    }

    const badge = document.getElementById("activeWorkingRegisterBadge");
    if (badge) {
        badge.textContent = activeName ? `${activeName} (ID: ${activeId})` : "ØºÙŠØ± Ù…Ø­Ø¯Ø¯ (Ø³ÙŠØªÙ… Ø§Ø³ØªØ®Ø¯Ø§Ù… Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ)";
    }
}

async function loadRegisters() {
    const tbody = document.getElementById("registersTableBody");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-muted);">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©...</td></tr>';

    try {
        registers = await Api.get("/api/commercial-registers");
        populateBatchRegisterSelect();

        if (!registers || registers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:32px;">Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª ØªØ¬Ø§Ø±ÙŠØ© Ù…Ø³Ø¬Ù„Ø©.</td></tr>';
            return;
        }

        renderRegistersTable(registers);
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; color:#ef4444; padding:24px;">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ø³Ø¬Ù„Ø§Øª: ${escapeHtml(e.message)}</td></tr>`;
    }
}

function renderRegistersTable(list) {
    const tbody = document.getElementById("registersTableBody");
    if (!tbody) return;

    const currentWorkingId = localStorage.getItem("librairiepro_active_register_id");

    tbody.innerHTML = list.map(r => {
        const isWorking = String(r.id) === String(currentWorkingId);
        const isDefault = Boolean(r.defaultRegister);

        let defaultBadge = isDefault
            ? '<span class="badge" style="background:#fef3c7; color:#92400e; font-size:11px;">Ø§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ù†Ø¸Ø§Ù…</span>'
            : '';

        let workingBadge = isWorking
            ? '<span class="badge" style="background:#dbeafe; color:#1e40af; font-size:11px;">Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„Ù†Ø´Ø· Ù„Ù„Ø¹Ù…Ù„</span>'
            : '';

        let activeBadge = r.active
            ? '<span class="badge" style="background:#dcfce7; color:#166534;">Ù†Ø´Ø·</span>'
            : '<span class="badge" style="background:#fee2e2; color:#991b1b;">Ù…Ø¹Ø·Ù„</span>';

        let tvaBadge = r.tvaSubject
            ? `<span class="badge" style="background:#e0f2fe; color:#0369a1;">Ø®Ø§Ø¶Ø¹ (${r.defaultTvaRate}%)</span>`
            : '<span class="badge" style="background:#f1f5f9; color:#475569;">Ù…Ø¹ÙÙ‰ (0%)</span>';

        return `
            <tr style="${isWorking ? 'background:#f8faff;' : ''}">
                <td style="font-family:'Almarai'; font-weight:700;">${escapeHtml(r.code)}</td>
                <td>
                    <strong>${escapeHtml(r.tradeName)}</strong>
                    ${defaultBadge ? ' ' + defaultBadge : ''} ${workingBadge ? ' ' + workingBadge : ''}
                    <div style="font-size:11px; color:#64748b; margin-top:2px;">${escapeHtml(r.activityDescription || 'â€”')}</div>
                </td>
                <td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(r.rcNumber || 'â€”')}</td>
                <td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(r.nifNumber || 'â€”')}</td>
                <td style="font-family:'Almarai'; font-size:12px;">${escapeHtml(r.aiNumber || 'â€”')}</td>
                <td><span class="badge" style="background:#f3e8ff; color:#6b21a8;">${r.taxRegime || 'IFU'}</span></td>
                <td>${tvaBadge}</td>
                <td style="text-align:center; font-weight:700; color:#2563eb;">${r.transactionCount || 0}</td>
                <td>${activeBadge}</td>
                <td>
                    <div style="display:flex; gap:4px; flex-wrap:wrap;">
                        <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="setActiveWorkingRegister(${r.id}, '${escapeHtml(r.tradeName)}')">Ø§Ø®ØªÙŠØ§Ø± Ù„Ù„Ø¹Ù…Ù„</button>
                        <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="openEditRegisterModal(${r.id})">ØªØ¹Ø¯ÙŠÙ„</button>
                        ${!isDefault ? `<button class="btn btn-outline" style="padding:4px 8px; font-size:12px; color:#d97706;" onclick="makeDefaultRegister(${r.id})">Ø§ÙØªØ±Ø§Ø¶ÙŠ</button>` : ''}
                        <button class="btn btn-outline" style="padding:4px 8px; font-size:12px; color:#ef4444;" onclick="deleteRegister(${r.id}, '${escapeHtml(r.tradeName)}')">Ø­Ø°Ù</button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function filterRegistersTable() {
    const q = document.getElementById("crSearchInput")?.value.toLowerCase().trim() || "";
    if (!q) {
        renderRegistersTable(registers);
        return;
    }
    const filtered = registers.filter(r =>
        (r.code && r.code.toLowerCase().includes(q)) ||
        (r.tradeName && r.tradeName.toLowerCase().includes(q)) ||
        (r.rcNumber && r.rcNumber.toLowerCase().includes(q)) ||
        (r.nifNumber && r.nifNumber.toLowerCase().includes(q))
    );
    renderRegistersTable(filtered);
}

function setActiveWorkingRegister(id, name) {
    localStorage.setItem("librairiepro_active_register_id", id);
    localStorage.setItem("librairiepro_active_register_name", name);
    toast(`ØªÙ… ØªØ­Ø¯ÙŠØ¯ [${name}] ÙƒØ³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ù†Ø´Ø· Ù„Ø¹Ù…Ù„ÙŠØ§ØªÙƒ`, "success");
    updateActiveWorkingRegisterDisplay();
    renderRegistersTable(registers);
}

function openCreateRegisterModal() {
    document.getElementById("registerForm").reset();
    document.getElementById("editRegisterId").value = "";
    document.getElementById("registerModalTitle").textContent = "Ø¥Ø¶Ø§ÙØ© Ø³Ø¬Ù„ ØªØ¬Ø§Ø±ÙŠ Ø¬Ø¯ÙŠØ¯";
    document.getElementById("crIsActive").checked = true;
    document.getElementById("crIsDefault").checked = false;
    toggleTvaRate();
    openModal("registerModal");
}

function openEditRegisterModal(id) {
    const r = registers.find(x => x.id === id);
    if (!r) return;

    document.getElementById("editRegisterId").value = r.id;
    document.getElementById("registerModalTitle").textContent = "ØªØ¹Ø¯ÙŠÙ„ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ: " + r.tradeName;

    document.getElementById("crCode").value = r.code || "";
    document.getElementById("crTradeName").value = r.tradeName || "";
    document.getElementById("crTradeNameFr").value = r.tradeNameFr || "";
    document.getElementById("crRc").value = r.rcNumber || "";
    document.getElementById("crNif").value = r.nifNumber || "";
    document.getElementById("crNis").value = r.nisNumber || "";
    document.getElementById("crAi").value = r.aiNumber || "";
    document.getElementById("crTaxRegime").value = r.taxRegime || "IFU";
    document.getElementById("crTvaSubject").value = String(r.tvaSubject || false);
    document.getElementById("crDefaultTvaRate").value = r.defaultTvaRate != null ? r.defaultTvaRate : 19.00;
    document.getElementById("crActivity").value = r.activityDescription || "";
    document.getElementById("crAddress").value = r.address || "";
    document.getElementById("crPhone").value = r.phone || "";
    document.getElementById("crIsDefault").checked = Boolean(r.defaultRegister);
    document.getElementById("crIsActive").checked = Boolean(r.active);

    toggleTvaRate();
    openModal("registerModal");
}

async function submitRegister(e) {
    e.preventDefault();
    const btn = document.getElementById("saveRegisterBtn");
    if (btn) btn.disabled = true;

    try {
        const editId = document.getElementById("editRegisterId").value;
        const payload = {
            code: document.getElementById("crCode").value.trim(),
            tradeName: document.getElementById("crTradeName").value.trim(),
            tradeNameFr: document.getElementById("crTradeNameFr").value.trim() || null,
            rcNumber: document.getElementById("crRc").value.trim() || null,
            nifNumber: document.getElementById("crNif").value.trim() || null,
            nisNumber: document.getElementById("crNis").value.trim() || null,
            aiNumber: document.getElementById("crAi").value.trim() || null,
            taxRegime: document.getElementById("crTaxRegime").value,
            tvaSubject: document.getElementById("crTvaSubject").value === "true",
            defaultTvaRate: Number(document.getElementById("crDefaultTvaRate").value) || 0,
            activityDescription: document.getElementById("crActivity").value.trim() || null,
            address: document.getElementById("crAddress").value.trim() || null,
            city: "Ø§Ù„Ù…Ù†ÙŠØ¹Ø©",
            phone: document.getElementById("crPhone").value.trim() || null,
            defaultRegister: document.getElementById("crIsDefault").checked,
            active: document.getElementById("crIsActive").checked
        };

        if (editId) {
            await Api.put(`/api/commercial-registers/${editId}`, payload);
            toast("ØªÙ… ØªØ­Ø¯ÙŠØ« Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø¨Ù†Ø¬Ø§Ø­", "success");
        } else {
            await Api.post("/api/commercial-registers", payload);
            toast("ØªÙ…Øª Ø¥Ø¶Ø§ÙØ© Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø¨Ù†Ø¬Ø§Ø­", "success");
        }

        closeModal("registerModal");
        await loadRegisters();
        await updateActiveWorkingRegisterDisplay();
    } catch (err) {
        alert("ÙØ´Ù„ Ø­ÙØ¸ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ: " + (err.message || "Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹"));
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function makeDefaultRegister(id) {
    try {
        await Api.post(`/api/commercial-registers/${id}/set-default`, {});
        toast("ØªÙ… ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø³Ø¬Ù„ ÙƒØ§ÙØªØ±Ø§Ø¶ÙŠ Ù„Ù„Ø¹Ù…Ù„ÙŠØ§Øª Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø©", "success");
        await loadRegisters();
    } catch (e) {
        alert("ÙØ´Ù„ ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ: " + e.message);
    }
}

async function deleteRegister(id, name) {
    if (!confirm(`Ù‡Ù„ Ø£Ù†Øª Ù…ØªØ£ÙƒØ¯ Ù…Ù† Ø±ØºØ¨ØªÙƒ ÙÙŠ Ø­Ø°Ù Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ [${name}]ØŸ\n(Ù…Ù„Ø§Ø­Ø¸Ø©: Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù…Ø¹Ø§Ù…Ù„Ø§Øª Ù…Ø§Ù„ÙŠØ© Ø£Ùˆ ÙÙˆØ§ØªÙŠØ± Ø³Ø§Ø¨Ù‚Ø© Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø­Ø°ÙÙ‡Ø§ØŒ Ù„Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ù†Ø²Ø§Ù‡Ø© Ø§Ù„Ù…Ø­Ø§Ø³Ø¨ÙŠØ©).`)) {
        return;
    }

    try {
        await Api.del(`/api/commercial-registers/${id}`);
        toast("ØªÙ… Ø­Ø°Ù Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ", "success");
        await loadRegisters();
    } catch (e) {
        alert("ØªØ¹Ø°Ø± Ø­Ø°Ù Ø§Ù„Ø³Ø¬Ù„: " + (e.message || "Ø§Ù„Ø³Ø¬Ù„ Ù…Ø±ØªØ¨Ø· Ø¨Ø¹Ù…Ù„ÙŠØ§Øª Ù…Ø§Ù„ÙŠØ©"));
    }
}

// === Historical Data Review Logic ===

function populateBatchRegisterSelect() {
    const sel = document.getElementById("batchRegisterSelect");
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Ø§Ø®ØªØ± Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ --</option>' +
        registers.map(r => `<option value="${r.id}">${r.code} - ${r.tradeName}</option>`).join("");
}

async function loadHistoricalSummary() {
    try {
        const sum = await Api.get("/api/commercial-registers/historical/summary");
        document.getElementById("kpiTotalUnassigned").textContent = sum.totalUnassigned || 0;
        document.getElementById("kpiSalesUnassigned").textContent = sum.unassignedSales || 0;
        document.getElementById("kpiPurchasesUnassigned").textContent = sum.unassignedPurchases || 0;
        const other = (sum.unassignedCustomerPayments || 0) + (sum.unassignedSupplierPayments || 0) + (sum.unassignedExpenses || 0);
        document.getElementById("kpiOtherUnassigned").textContent = other;
    } catch (e) {
        console.error("Failed to load historical summary:", e);
    }
}

async function loadUnassignedTransactions() {
    const tbody = document.getElementById("unassignedTableBody");
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-muted);">Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø§Øª ØºÙŠØ± Ø§Ù„Ù…ØµÙ†ÙØ©...</td></tr>';

    const entityType = document.getElementById("histTypeSelect")?.value || "SALE";
    try {
        const res = await Api.get(`/api/commercial-registers/historical/unassigned?type=${entityType}&entityType=${entityType}&page=${currentHistPage}&size=${HIST_PAGE_SIZE}`);
        const items = res.content || [];
        const totalPages = res.totalPages || 1;

        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:32px; color:#166534; font-weight:700;">Ù…Ù…ØªØ§Ø²! Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ø¹Ø§Ù…Ù„Ø§Øª Ø³Ø§Ø¨Ù‚Ø© ØºÙŠØ± Ù…ØµÙ†ÙØ© Ù„Ù‡Ø°Ø§ Ø§Ù„Ù†ÙˆØ¹.</td></tr>';
            renderHistPagination(0, 1);
            return;
        }

        tbody.innerHTML = items.map(item => `
            <tr>
                <td><input type="checkbox" class="hist-item-cb" value="${item.entityId}"></td>
                <td><span class="badge" style="background:#e2e8f0; color:#334155;">${item.entityType}</span></td>
                <td style="font-family:'Almarai'; font-weight:700;">${escapeHtml(item.reference || 'â€”')}</td>
                <td style="font-size:12px;">${item.date || 'â€”'}</td>
                <td><strong>${escapeHtml(item.partyName || 'â€”')}</strong></td>
                <td style="font-family:'Almarai'; font-weight:800; text-align:left;">${formatCurrency(item.amount)}</td>
                <td>${escapeHtml(item.details || 'â€”')}</td>
                <td>
                    <button class="btn btn-outline" style="padding:4px 8px; font-size:12px;" onclick="assignSingleHistorical('${item.entityType}', ${item.entityId}, '${escapeHtml(item.reference)}')">Ø¥Ø³Ù†Ø§Ø¯ Ù„Ø³Ø¬Ù„</button>
                </td>
            </tr>
        `).join("");

        renderHistPagination(currentHistPage, totalPages);
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:#ef4444; padding:24px;">ÙØ´Ù„ ØªØ­Ù…ÙŠÙ„ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø§Øª: ${escapeHtml(e.message)}</td></tr>`;
    }
}

function renderHistPagination(current, total) {
    const pag = document.getElementById("histPagination");
    if (!pag) return;

    if (total <= 1) {
        pag.innerHTML = "";
        return;
    }

    pag.innerHTML = `
        <div style="font-size:13px; color:var(--text-muted);">Ø§Ù„ØµÙØ­Ø© ${current + 1} Ù…Ù† ${total}</div>
        <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" ${current <= 0 ? 'disabled' : ''} onclick="changeHistPage(${current - 1})">Ø§Ù„Ø³Ø§Ø¨Ù‚</button>
            <button class="btn btn-outline" ${current >= total - 1 ? 'disabled' : ''} onclick="changeHistPage(${current + 1})">Ø§Ù„ØªØ§Ù„ÙŠ</button>
        </div>
    `;
}

function changeHistPage(p) {
    currentHistPage = p;
    loadUnassignedTransactions();
}

async function assignSingleHistorical(entityType, entityId, ref) {
    const regId = document.getElementById("batchRegisterSelect")?.value;
    if (!regId) {
        alert("ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ù†Ø³Ø¯Ù„Ø© ÙÙŠ Ø§Ù„Ø´Ø±ÙŠØ· Ø§Ù„Ø¹Ù„ÙˆÙŠ Ø£ÙˆÙ„Ø§Ù‹");
        return;
    }

    const reg = registers.find(x => x.id == regId);
    if (!confirm(`Ù‡Ù„ ØªØ¤ÙƒØ¯ Ø¥Ø³Ù†Ø§Ø¯ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø© [${ref}] Ø¥Ù„Ù‰ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ [${reg ? reg.tradeName : regId}]ØŸ\n(Ù„Ù† ØªØªØºÙŠØ± Ø§Ù„Ø£Ø±ØµØ¯Ø© Ø£Ùˆ Ù…Ø¨Ø§Ù„Øº Ø§Ù„Ø¯ÙŠÙˆÙ†ØŒ ÙˆØ³ÙŠØªÙ… ØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ø¹Ù…Ù„ÙŠØ© ÙÙŠ Ø³Ø¬Ù„ Ø§Ù„ØªØ¯Ù‚ÙŠÙ‚).`)) {
        return;
    }

    try {
        await Api.post("/api/commercial-registers/historical/assign", {
            entityType: entityType,
            entityId: entityId,
            registerId: Number(regId),
            notes: "Ø¥Ø³Ù†Ø§Ø¯ ÙØ±Ø¯ÙŠ Ù…Ù† ÙˆØ§Ø¬Ù‡Ø© Ù…Ø±Ø§Ø¬Ø¹Ø© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ØªØ§Ø±ÙŠØ®ÙŠØ©"
        });
        toast("ØªÙ… Ø¥Ø³Ù†Ø§Ø¯ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø© ÙˆØªØ­Ø¯ÙŠØ« Ù‚ÙŠØ¯Ù‡Ø§ Ø¨Ù†Ø¬Ø§Ø­", "success");
        await Promise.all([loadHistoricalSummary(), loadUnassignedTransactions(), loadRegisters()]);
    } catch (e) {
        alert("ÙØ´Ù„ Ø§Ù„Ø¥Ø³Ù†Ø§Ø¯: " + e.message);
    }
}

async function executeBatchAssign() {
    const regId = document.getElementById("batchRegisterSelect")?.value;
    if (!regId) {
        alert("ÙŠØ±Ø¬Ù‰ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ù…Ø±Ø§Ø¯ Ø¥Ø³Ù†Ø§Ø¯ Ø§Ù„Ù…Ø¹Ø§Ù…Ù„Ø§Øª Ø¥Ù„ÙŠÙ‡");
        return;
    }

    const selectedCbs = Array.from(document.querySelectorAll(".hist-item-cb:checked"));
    if (selectedCbs.length === 0) {
        alert("ÙŠØ±Ø¬Ù‰ ØªØ­Ø¯ÙŠØ¯ Ù…Ø¹Ø§Ù…Ù„Ø© ÙˆØ§Ø­Ø¯Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø£Ù‚Ù„ Ø¨Ø§Ù„Ø¶ØºØ· Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø±Ø¨Ø¹Ø§Øª");
        return;
    }

    const entityIds = selectedCbs.map(cb => Number(cb.value));
    const entityType = document.getElementById("histTypeSelect")?.value || "SALE";
    const reg = registers.find(x => x.id == regId);

    if (!confirm(`Ù‡Ù„ ØªØ¤ÙƒØ¯ Ø¥Ø³Ù†Ø§Ø¯ Ø¹Ø¯Ø¯ (${entityIds.length}) Ù…Ø¹Ø§Ù…Ù„Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ [${reg ? reg.tradeName : regId}]ØŸ`)) {
        return;
    }

    try {
        await Api.post("/api/commercial-registers/historical/batch-assign", {
            entityType: entityType,
            entityIds: entityIds,
            registerId: Number(regId),
            notes: "Ø¥Ø³Ù†Ø§Ø¯ Ø¬Ù…Ø§Ø¹ÙŠ Ù…Ù† ÙˆØ§Ø¬Ù‡Ø© ØªØ¯Ù‚ÙŠÙ‚ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø³Ø§Ø¨Ù‚Ø©"
        });
        toast(`ØªÙ… Ø¥Ø³Ù†Ø§Ø¯ ${entityIds.length} Ù…Ø¹Ø§Ù…Ù„Ø© Ø¨Ù†Ø¬Ø§Ø­`, "success");
        await Promise.all([loadHistoricalSummary(), loadUnassignedTransactions(), loadRegisters()]);
    } catch (e) {
        alert("ÙØ´Ù„ Ø§Ù„Ø¥Ø³Ù†Ø§Ø¯ Ø§Ù„Ø¬Ù…Ø§Ø¹ÙŠ: " + e.message);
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

