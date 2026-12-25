/* Audit log page */

let CURRENT_PAGE = 0;
const PAGE_SIZE = 50;

async function loadLogs() {
  const q = document.getElementById("searchInput").value.trim();
  const action = document.getElementById("filterAction").value;
  const entityType = document.getElementById("filterEntity").value;

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (action) params.set("action", action);
  if (entityType) params.set("entityType", entityType);
  params.set("page", CURRENT_PAGE);
  params.set("size", PAGE_SIZE);

  const r = await Api.get("/api/audit-logs?" + params);
  const items = r.content || [];
  const c = document.getElementById("tableArea");

  if (!items.length) {
    c.innerHTML = `<div class="table-wrapper"><div class="empty-state"><h3>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø³Ø¬Ù„Ø§Øª</h3></div></div>`;
    return;
  }

  c.innerHTML = `<div class="table-wrapper"><table>
    <thead><tr><th>Ø§Ù„ØªØ§Ø±ÙŠØ®</th><th>Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…</th><th>Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡</th><th>Ø§Ù„ÙƒÙŠØ§Ù†</th><th>Ø§Ù„ÙˆØµÙ</th><th>IP</th></tr></thead>
    <tbody>
      ${items.map(l => `
        <tr>
          <td>${formatDate(l.createdAt)}</td>
          <td><strong>${escapeHtml(l.username || "â€”")}</strong></td>
          <td><span class="badge ${actionBadge(l.action)}">${escapeHtml(l.action)}</span></td>
          <td>${escapeHtml(l.entityType)}${l.entityId ? " #" + l.entityId : ""}</td>
          <td>${escapeHtml(l.description || "â€”")}</td>
          <td style="font-family:'Almarai'; font-size:11px;">${escapeHtml(l.ipAddress || "â€”")}</td>
        </tr>`).join("")}
    </tbody></table></div>`;

  renderPagination(r);
}

function actionBadge(a) {
  const map = {
    CREATE: "badge-success",
    UPDATE: "badge-warning",
    DELETE: "badge-danger",
    LOGIN: "badge-muted",
    PASSWORD_RESET: "badge-warning"
  };
  return map[a] || "badge-muted";
}

function renderPagination(r) {
  const el = document.getElementById("paginationArea");
  const total = r.totalPages || 1;
  const cur = r.number || 0;
  if (total <= 1) { el.innerHTML = ""; return; }
  let html = '<div style="display:flex; justify-content:center; gap:8px; margin-top:16px;">';
  for (let i = 0; i < Math.min(total, 20); i++) {
    html += `<button class="btn ${i === cur ? 'btn-primary' : 'btn-outline'}" data-page="${i}">${i+1}</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
  el.querySelectorAll("[data-page]").forEach(b =>
    b.addEventListener("click", () => { CURRENT_PAGE = Number(b.dataset.page); loadLogs(); }));
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("Ø³Ø¬Ù„ Ø§Ù„Ù†Ø´Ø§Ø·");

  document.getElementById("pageContent").innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <input class="form-control" id="searchInput" placeholder="Ø¨Ø­Ø« Ø¨Ø§Ù„Ø§Ø³Ù… Ø£Ùˆ Ø§Ù„ÙˆØµÙ..." style="min-width:220px;">
        <select class="form-control" id="filterAction" style="min-width:140px;">
          <option value="">ÙƒÙ„ Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</option>
          <option value="CREATE">Ø¥Ù†Ø´Ø§Ø¡</option>
          <option value="UPDATE">ØªØ¹Ø¯ÙŠÙ„</option>
          <option value="DELETE">Ø­Ø°Ù</option>
          <option value="LOGIN">Ø¯Ø®ÙˆÙ„</option>
          <option value="PASSWORD_RESET">ØªØºÙŠÙŠØ± ÙƒÙ„Ù…Ø© Ù…Ø±ÙˆØ±</option>
        </select>
        <select class="form-control" id="filterEntity" style="min-width:140px;">
          <option value="">ÙƒÙ„ Ø§Ù„ÙƒÙŠØ§Ù†Ø§Øª</option>
          <option value="User">Ù…Ø³ØªØ®Ø¯Ù…</option>
          <option value="Product">Ù…Ù†ØªØ¬</option>
          <option value="Sale">Ø¨ÙŠØ¹</option>
          <option value="Auth">Ù…ØµØ§Ø¯Ù‚Ø©</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-outline" id="refreshBtn">ØªØ­Ø¯ÙŠØ«</button>
      </div>
    </div>
    <div id="tableArea"></div>
    <div id="paginationArea"></div>
  `;

  document.getElementById("refreshBtn").addEventListener("click", () => { CURRENT_PAGE = 0; loadLogs(); });
  document.getElementById("searchInput").addEventListener("input", debounce(() => { CURRENT_PAGE = 0; loadLogs(); }, 300));
  document.getElementById("filterAction").addEventListener("change", () => { CURRENT_PAGE = 0; loadLogs(); });
  document.getElementById("filterEntity").addEventListener("change", () => { CURRENT_PAGE = 0; loadLogs(); });

  loadLogs().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});




