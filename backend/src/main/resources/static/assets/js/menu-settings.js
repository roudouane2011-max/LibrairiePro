/* Menu customization page */

let MENU_ITEMS = [];
let CURRENT_USER_ID = null;  // null = my own menu; else admin editing another user

async function loadMenu() {
  let items;
  if (CURRENT_USER_ID === null) {
    items = await Api.get("/api/menu/my");
  } else {
    items = await Api.get("/api/menu/user/" + CURRENT_USER_ID);
  }
  MENU_ITEMS = items.sort((a, b) => a.sortOrder - b.sortOrder);
  renderMenu();
}

function renderMenu() {
  const area = document.getElementById("menuArea");
  const isAdminMenu = CURRENT_USER_ID !== null;

  area.innerHTML = `
    <div class="alert alert-info">
      <strong>ðŸ’¡ ÙƒÙŠÙ ØªØ¹Ù…Ù„ØŸ</strong><br>
      - Ø§Ø³ØªØ®Ø¯Ù… Ø£Ø²Ø±Ø§Ø± â–² Ùˆ â–¼ Ù„ØªØ±ØªÙŠØ¨ Ø§Ù„Ø¹Ù†Ø§ØµØ±<br>
      - Ø§Ø³ØªØ®Ø¯Ù… âœ… Ù„Ø¥Ø¸Ù‡Ø§Ø±/Ø¥Ø®ÙØ§Ø¡ Ø¹Ù†ØµØ±<br>
      - Ø§Ø¶ØºØ· "Ø­ÙØ¸" Ù„ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª
    </div>

    <table class="table-wrapper" style="width:100%;">
      <thead>
        <tr>
          <th style="width:60px;">Ø§Ù„ØªØ±ØªÙŠØ¨</th>
          <th style="width:50px;">Ø§Ù„Ø£ÙŠÙ‚ÙˆÙ†Ø©</th>
          <th>Ø§Ù„ØµÙØ­Ø©</th>
          <th style="width:100px;">Ø¸Ø§Ù‡Ø±</th>
          <th style="width:150px;">Ø¥Ø¬Ø±Ø§Ø¡Ø§Øª</th>
        </tr>
      </thead>
      <tbody>
        ${MENU_ITEMS.map((it, i) => `
          <tr data-href="${escapeHtml(it.pageHref)}" style="${it.visible ? "" : "opacity:0.5;"}">
            <td><strong>${i + 1}</strong></td>
            <td style="font-size:22px;">${it.icon}</td>
            <td>
              <strong>${escapeHtml(it.label)}</strong>
              <div style="font-size:11px; color:var(--text-muted); font-family:'Almarai';">${escapeHtml(it.pageHref)}</div>
            </td>
            <td style="text-align:center;">
              <button class="btn ${it.visible ? "btn-success" : "btn-outline"}"
                      data-toggle="${i}" title="${it.visible ? "Ø¥Ø®ÙØ§Ø¡" : "Ø¥Ø¸Ù‡Ø§Ø±"}">
                ${it.visible ? "âœ… Ø¸Ø§Ù‡Ø±" : "â—»ï¸ Ù…Ø®ÙÙŠ"}
              </button>
            </td>
            <td style="white-space:nowrap;">
              <button class="btn btn-outline" data-up="${i}" ${i === 0 ? "disabled" : ""} title="Ø£Ø¹Ù„Ù‰">â–²</button>
              <button class="btn btn-outline" data-down="${i}" ${i === MENU_ITEMS.length - 1 ? "disabled" : ""} title="Ø£Ø³ÙÙ„">â–¼</button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>

    <div style="margin-top:16px; display:flex; gap:12px;">
      <button class="btn btn-primary" onclick="saveMenu()">ðŸ’¾ Ø­ÙØ¸ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª</button>
      <button class="btn btn-outline" onclick="resetMenu()">â†º Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠ</button>
    </div>
  `;

  // Listeners
  area.querySelectorAll("[data-up]").forEach(b =>
    b.addEventListener("click", () => move(Number(b.dataset.up), -1)));
  area.querySelectorAll("[data-down]").forEach(b =>
    b.addEventListener("click", () => move(Number(b.dataset.down), 1)));
  area.querySelectorAll("[data-toggle]").forEach(b =>
    b.addEventListener("click", () => toggle(Number(b.dataset.toggle))));
}

function move(index, delta) {
  const newIndex = index + delta;
  if (newIndex < 0 || newIndex >= MENU_ITEMS.length) return;
  [MENU_ITEMS[index], MENU_ITEMS[newIndex]] = [MENU_ITEMS[newIndex], MENU_ITEMS[index]];
  MENU_ITEMS.forEach((it, i) => it.sortOrder = (i + 1) * 10);
  renderMenu();
}

function toggle(index) {
  MENU_ITEMS[index].visible = !MENU_ITEMS[index].visible;
  renderMenu();
}

async function saveMenu() {
  try {
    const payload = { items: MENU_ITEMS };
    if (CURRENT_USER_ID === null) {
      await Api.put("/api/menu/my", payload);
    } else {
      await Api.put("/api/menu/user/" + CURRENT_USER_ID, payload);
    }
    toast("ØªÙ… Ø§Ù„Ø­ÙØ¸", "success");
    // Force layout refresh on next page load
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

async function resetMenu() {
  if (!confirm("Ø§Ø³ØªØ¹Ø§Ø¯Ø© Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©ØŸ")) return;
  try {
    if (CURRENT_USER_ID === null) {
      await Api.del("/api/menu/my");
    } else {
      await Api.del("/api/menu/user/" + CURRENT_USER_ID);
    }
    toast("ØªÙ…Øª Ø§Ù„Ø§Ø³ØªØ¹Ø§Ø¯Ø©", "success");
    await loadMenu();
  } catch (err) {
    toast("Ø®Ø·Ø£: " + err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("ØªØ®ØµÙŠØµ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©");

  // Parse ?user=123 if admin editing another user
  const params = new URLSearchParams(window.location.search);
  const userId = params.get("user");
  if (userId) {
    CURRENT_USER_ID = Number(userId);
  }

  document.getElementById("pageContent").innerHTML =
    '<div id="menuArea">Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„...</div>';

  loadMenu().catch(err => toast("Ø®Ø·Ø£: " + err.message, "error"));
});




