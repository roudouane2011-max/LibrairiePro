/* LibrairiePro - Shared layout (sidebar + topbar) */

const NAV_ITEMS = [
  { href: "/dashboard.html",  label: "Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­ÙƒÙ…", icon: "ðŸ " },
  { href: "/products.html",   label: "Ø§Ù„Ù…Ù†ØªØ¬Ø§Øª ÙˆØ§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª", icon: "ðŸ“š", permission: ["PRODUCTS_VIEW", "STOCK_VIEW"] },
  { href: "/pos.html",        label: "Ø§Ù„Ø¨ÙŠØ¹ (POS)",  icon: "ðŸ›’", permission: "SALES_POS_VIEW" },
  { href: "/sales.html",      label: "Ø³Ø¬Ù„ Ø§Ù„Ù…Ø¨ÙŠØ¹Ø§Øª", icon: "ðŸ§¾", permission: ["SALES_CUSTOMER_VIEW", "SALES_POS_VIEW"] },
  { href: "/purchases.html",  label: "Ø§Ù„Ù…Ø´ØªØ±ÙŠØ§Øª",    icon: "ðŸ“¥", permission: "PURCHASES_MANAGE" },
  { href: "/returns.html",    label: "Ø§Ù„Ù…Ø±ØªØ¬Ø¹Ø§Øª",    icon: "â†©ï¸", permission: ["SALES_CANCEL_RETURN", "SALES_POS_VIEW"] },
  { href: "/inventory.html",  label: "Ø§Ù„Ù…Ø®Ø²ÙˆÙ†",      icon: "ðŸ“¦", permission: ["STOCK_VIEW", "PRODUCTS_VIEW"] },
  { href: "/customers.html",  label: "Ø§Ù„Ø¹Ù…Ù„Ø§Ø¡",      icon: "ðŸ‘¥", permission: "CUSTOMERS_VIEW" },
  { href: "/suppliers.html",  label: "Ø§Ù„Ù…ÙˆØ±Ø¯ÙˆÙ†",     icon: "ðŸšš", permission: "SUPPLIERS_MANAGE" },
  { href: "/cash.html",       label: "Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ ÙˆØ§Ù„Ø®Ø²ÙŠÙ†Ø©", icon: "ðŸ’°", permission: ["REPORTS_FINANCIAL_VIEW", "ACCOUNTS_BALANCES_VIEW", "PAYMENTS_MANAGE"] },
  { href: "/expenses.html",   label: "Ø§Ù„Ù…ØµØ±ÙˆÙØ§Øª",    icon: "ðŸ’¸", permission: ["REPORTS_FINANCIAL_VIEW", "PAYMENTS_MANAGE", "VIEW_EXPENSES"] },
  { href: "/accounting.html", label: "Ø§Ù„Ù…Ø­Ø§Ø³Ø¨Ø© Ø§Ù„Ø¹Ø§Ù…Ø©", icon: "ðŸ›ï¸", roles: ["ROLE_ADMIN", "ROLE_ACCOUNTANT"], permission: "REPORTS_FINANCIAL_VIEW" },
  { href: "/commercial-registers.html", label: "Ø§Ù„Ø³Ø¬Ù„Ø§Øª Ø§Ù„ØªØ¬Ø§Ø±ÙŠØ©", icon: "ðŸ¢", adminOnly: true, permission: "REGISTERS_MANAGE" },
  { href: "/reports.html",    label: "Ø§Ù„ØªÙ‚Ø§Ø±ÙŠØ±",     icon: "ðŸ“Š", permission: ["VIEW_REPORTS", "REPORTS_FINANCIAL_VIEW", "REPORTS_MANAGEMENT_VIEW"] },
  { href: "/zakat.html",      label: "Ø§Ù„Ø²ÙƒØ§Ø©",        icon: "ðŸ•Œ", permission: ["REPORTS_FINANCIAL_VIEW", "VIEW_REPORTS"] },
  { href: "/audit.html",      label: "Ø³Ø¬Ù„ Ø§Ù„Ù†Ø´Ø§Ø·",   icon: "ðŸ“‹", adminOnly: true },
  { href: "/settings.html",   label: "Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª",    icon: "âš™ï¸", permission: ["MANAGE_SETTINGS", "SETTINGS_MANAGE", "DEVICE_VIEW"] }
];

/** Uniform accessor: API uses pageHref, NAV_ITEMS use href */
function itemHref(it) {
  return it.href || it.pageHref || "";
}

function isItemPermitted(item, isAdmin) {
  if (isAdmin) return true;
  if (item.adminOnly) return false;
  if (item.roles && !item.roles.some(r => Auth.hasRole(r))) return false;
  if (item.permission) {
    if (Array.isArray(item.permission)) {
      if (!item.permission.some(p => Auth.hasPermission(p))) return false;
    } else {
      if (!Auth.hasPermission(item.permission)) return false;
    }
  }
  return true;
}

function renderLayout(pageTitle) {
  const current = window.location.pathname;
  const user = Auth.getUser();
  if (user && user.mustChangePassword) {
    window.location.href = "/login.html";
    return;
  }
  const userRoles = (user && user.roles) || [];
  const isAdmin = userRoles.includes("ROLE_ADMIN");

  const matchedItem = NAV_ITEMS.find(it => itemHref(it) === current);
  if (matchedItem && !isItemPermitted(matchedItem, isAdmin)) {
    showAccessDenied();
    return;
  }

  const preserved = [];
  Array.from(document.body.children).forEach(function(el) {
    if (el.tagName !== "SCRIPT") {
      preserved.push(el);
      el.remove();
    }
  });

  const visibleItems = NAV_ITEMS.filter(function(item) {
    return isItemPermitted(item, isAdmin);
  });

  const navHtml = visibleItems.map(function(item) {
    const href = itemHref(item);
    const active = current === href ? " active" : "";
    return '<a class="nav-item' + active + '" href="' + href + '">' +
             '<span style="display:inline-block;width:22px;">' + item.icon + '</span>' +
             item.label +
           '</a>';
  }).join("");

  const userName = user ? (user.fullName || user.username) : "";

  const sidebarFooter =
    '<div class="sidebar-footer" style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:rgba(15,23,42,0.6); border-radius:10px; margin:8px 6px;">' +
      '<img src="/assets/img/elgolea-dev-logo.png" alt="EL GOLEA DEV" style="width:36px; height:36px; border-radius:50%; box-shadow:0 0 10px rgba(0,212,255,0.4); border:1.5px solid rgba(255,255,255,0.25); object-fit:cover; flex-shrink:0;">' +
      '<div style="flex:1; min-width:0;">' +
        '<div style="font-weight:700; color:#e2e8f0; margin-bottom:2px; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">EL GOLEA DEV</div>' +
        '<div style="font-size:11px; color:#94a3b8; font-family:'Almarai';">00213542562194</div>' +
        '<div style="font-size:10px; color:#64748b;">Ø§Ù„Ù…Ù†ÙŠØ¹Ø©ØŒ Ø§Ù„Ø¬Ø²Ø§Ø¦Ø±</div>' +
      '</div>' +
    '</div>';

  const html =
    '<aside class="sidebar">' +
      '<div style="display:flex; align-items:center; gap:10px; margin-bottom:16px; padding:0 6px;">' +
        '<img src="/favicon.png" alt="Logo" style="width:34px; height:34px; border-radius:8px; box-shadow:0 0 10px rgba(0,212,255,0.35); flex-shrink:0;">' +
        '<h2 style="margin:0; font-size:20px; font-weight:800; background:linear-gradient(135deg, #00d4ff, #7b61ff); -webkit-background-clip:text; -webkit-text-fill-color:transparent; letter-spacing:0.5px;">LibrairiePro</h2>' +
      '</div>' +
      '<nav id="mainNav">' + navHtml + '</nav>' +
      sidebarFooter +
    '</aside>' +
    '<main class="main">' +
      '<div class="topbar">' +
        '<div><strong>' + pageTitle + '</strong></div>' +
        '<div style="display:flex; align-items:center; gap:12px;">' +
          '<span id="registerBadge" style="display:none; font-size:12px; padding:4px 10px; border-radius:12px; background:#eff6ff; color:#1d4ed8; font-weight:700; cursor:pointer;" title="Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ù†Ø´Ø· - Ø§Ù†Ù‚Ø± Ù„Ù„ØªØ¨Ø¯ÙŠÙ„">ðŸ¢ ...</span>' +
          '<span id="licenseBadge" style="font-size:12px; padding:4px 10px; border-radius:12px; background:#e2e8f0; color:#475569;">...</span>' +
          '<button class="btn btn-outline" id="mobileAppBtn" style="font-size:12px; padding:4px 10px; display:inline-flex; align-items:center; gap:5px;" title="Ø±Ø¨Ø· ÙˆØªØ«Ø¨ÙŠØª ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ø°ÙƒÙŠ">ðŸ“± ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ø¬ÙˆØ§Ù„</button>' +
          '<a href="/profile.html" class="text-muted" style="font-size:13px; text-decoration:none;">' +
            'Ù…Ø±Ø­Ø¨Ù‹Ø§ØŒ <strong>' + userName + '</strong>' +
          '</a>' +
          '<button class="btn btn-outline" id="logoutBtn">Ø®Ø±ÙˆØ¬</button>' +
        '</div>' +
      '</div>' +
      '<div class="content" id="pageContent"></div>' +
    '</main>';

  document.body.innerHTML = '<div class="layout">' + html + '</div>';

  preserved.forEach(function(el) { document.body.appendChild(el); });

  const btn = document.getElementById("logoutBtn");
  if (btn) {
    btn.addEventListener("click", function() { Auth.logout(); });
  }

  const mobBtn = document.getElementById("mobileAppBtn");
  if (mobBtn) {
    mobBtn.addEventListener("click", function() { showMobileAppQrModal(); });
  }

  // Single round-trip: fetches menu + active register + license + blocked flag
  loadLayoutState(current, isAdmin);
}

async function updateNavFromServer(current, isAdmin) {
  try {
    const items = await Api.get("/api/menu/my");
    if (!Array.isArray(items) || !items.length) return;

    // ACCESS GUARD â€” defensive version
    const defaultPage = NAV_ITEMS.find(function(it) { return itemHref(it) === current; });

    // Skip guard if page not in NAV_ITEMS (login, activation, etc.)
    if (defaultPage) {
      if (!isItemPermitted(defaultPage, isAdmin)) {
        showAccessDenied();
        return;
      }

      // Find current page in user's menu
      const inMenu = items.find(function(it) { return itemHref(it) === current; });

      // Block if page is hidden in menu AND user is not admin
      if (!isAdmin && inMenu && inMenu.visible === false) {
        showAccessDenied();
        return;
      }
    }

    const visible = items.filter(function(it) {
      if (it.visible === false) return false;
      const matched = NAV_ITEMS.find(n => itemHref(n) === itemHref(it));
      if (matched && !isItemPermitted(matched, isAdmin)) return false;
      return !it.adminOnly || isAdmin;
    });

    const navHtml = visible.map(function(item) {
      const href = itemHref(item);
      if (!href) return "";
      const active = current === href ? " active" : "";
      return '<a class="nav-item' + active + '" href="' + href + '">' +
               '<span style="display:inline-block;width:22px;">' + (item.icon || "") + '</span>' +
               (item.label || "") +
             '</a>';
    }).join("");

    const nav = document.getElementById("mainNav");
    if (nav) nav.innerHTML = navHtml;
  } catch (e) { /* ignore */ }
}

function showAccessDenied() {
  document.body.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;font-family:Cairo,Segoe UI,sans-serif;padding:24px;direction:rtl;">' +
      '<div style="background:white;border-radius:16px;padding:48px;max-width:480px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.1);">' +
        '<div style="font-size:64px;margin-bottom:16px;">ðŸš«</div>' +
        '<h2 style="color:#991b1b;margin-bottom:12px;">Ø§Ù„ÙˆØµÙˆÙ„ Ù…Ø±ÙÙˆØ¶</h2>' +
        '<p style="color:#64748b;line-height:1.7;margin-bottom:24px;">Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ ØµÙ„Ø§Ø­ÙŠØ© Ø§Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ù‡Ø°Ù‡ Ø§Ù„ØµÙØ­Ø©. ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ù…Ø¯ÙŠØ± Ø¥Ø°Ø§ ÙƒÙ†Øª ØªØ¹ØªÙ‚Ø¯ Ø£Ù† Ù‡Ø°Ø§ Ø®Ø·Ø£.</p>' +
        '<a href="/dashboard.html" class="btn btn-primary" style="padding:12px 32px;text-decoration:none;display:inline-block;">Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©</a>' +
      '</div>' +
    '</div>';
}

async function loadLicenseBadge() {
  const badge = document.getElementById("licenseBadge");
  if (!badge) return;
  try {
    const s = await Api.get("/api/license/status");
    if (!s) { badge.textContent = "â€”"; return; }

    let text, bg, color;
    if (s.remoteDisabled) {
      text = "Ù…Ø¹Ø·Ù‘Ù„"; bg = "#fee2e2"; color = "#991b1b";
    } else if (s.expired) {
      text = "Ù…Ù†ØªÙ‡ÙŠ"; bg = "#fee2e2"; color = "#991b1b";
    } else if (s.effectivePlan === "PRO") {
      text = "PRO"; bg = "#d1fae5"; color = "#065f46";
    } else if (s.effectivePlan === "TRIAL") {
      text = "ØªØ¬Ø±ÙŠØ¨ÙŠ"; bg = "#fef3c7"; color = "#92400e";
    } else {
      text = "Ù…Ø­Ø¯ÙˆØ¯"; bg = "#e2e8f0"; color = "#475569";
    }
    badge.textContent = text;
    badge.style.background = bg;
    badge.style.color = color;
    badge.style.cursor = "pointer";
    badge.title = "Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ: " + text;
    badge.addEventListener("click", function() {
      window.location.href = "/settings.html";
    });
  } catch (e) {
    badge.textContent = "â€”";
  }
}

async function checkLicenseBlock() {
  try {
    const s = await Api.get("/api/license/status");
    if (!s || !s.remoteDisabled) return;
    if (document.getElementById("licenseBlockModal")) return;

    const modal = document.createElement("div");
    modal.id = "licenseBlockModal";
    modal.style.cssText = "position: fixed; inset: 0; background: rgba(15,23,42,0.95); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 24px; font-family: inherit;";
    modal.innerHTML =
      '<div style="background: white; border-radius: 16px; padding: 40px; max-width: 520px; width: 100%; text-align: center; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">' +
        '<div style="font-size: 64px; margin-bottom: 20px;">â›”</div>' +
        '<h2 style="color: #991b1b; margin-bottom: 12px; font-size: 24px;">ØªÙ… ØªØ¹Ø·ÙŠÙ„ Ø§Ù„ØªØ±Ø®ÙŠØµ</h2>' +
        '<p style="color: #64748b; margin-bottom: 24px; line-height: 1.7;">' +
          (s.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ: 00213542562194") +
        '</p>' +
        '<button class="btn btn-outline" onclick="Auth.logout()" style="padding: 12px 32px; font-size: 16px;">ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬</button>' +
      '</div>';
    document.body.appendChild(modal);
  } catch (e) { /* ignore */ }
}

async function loadActiveRegisterBadge() {
  const badge = document.getElementById("registerBadge");
  if (!badge) return;
  try {
    let regName = localStorage.getItem("librairiepro_active_register_name");
    let regId = localStorage.getItem("librairiepro_active_register_id");

    if (!regName || !regId) {
      const activeReg = await Api.get("/api/commercial-registers/active");
      if (activeReg && activeReg.tradeName) {
        regName = activeReg.tradeName;
        regId = activeReg.id;
        localStorage.setItem("librairiepro_active_register_id", regId);
        localStorage.setItem("librairiepro_active_register_name", regName);
      }
    }

    if (regName) {
      badge.textContent = "ðŸ¢ " + regName;
      badge.style.display = "inline-block";
      badge.onclick = function() {
        window.location.href = "/commercial-registers.html";
      };
    }
  } catch (e) {
    // ignore
  }
}



// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//  loadLayoutState â€” replaces 4 separate API calls
//  Fetches: menu + active register + license state (2 requests in parallel)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

async function loadLayoutState(current, isAdmin) {
  try {
    // Fetch menu + layout state in parallel (2 requests, down from 4)
    const [menuItems, layoutState] = await Promise.all([
      Api.get("/api/menu/my").catch(() => []),
      Api.get("/api/layout/state").catch(() => null)
    ]);

    // â”€â”€â”€ 1. Navigation menu â”€â”€â”€
    if (Array.isArray(menuItems) && menuItems.length > 0) {
      // Access guard
      const defaultPage = NAV_ITEMS.find(function(it) { return itemHref(it) === current; });
      if (defaultPage) {
        const isAdminPage = defaultPage.adminOnly && isAdmin;
        const inMenu = menuItems.find(function(it) { return itemHref(it) === current; });
        if (!isAdminPage && inMenu && inMenu.visible === false) {
          showAccessDenied();
          return;
        }
      }

      const visible = menuItems.filter(function(it) {
        if (it.visible === false) return false;
        return !it.adminOnly || isAdmin;
      });

      const navHtml = visible.map(function(item) {
        const href = itemHref(item);
        if (!href) return "";
        const active = current === href ? " active" : "";
        return '<a class="nav-item' + active + '" href="' + href + '">' +
                 '<span style="display:inline-block;width:22px;">' + (item.icon || "") + '</span>' +
                 (item.label || "") +
               '</a>';
      }).join("");

      const nav = document.getElementById("mainNav");
      if (nav) nav.innerHTML = navHtml;
    }

    if (!layoutState) return;

    // â”€â”€â”€ 2. Active register badge â”€â”€â”€
    const regBadge = document.getElementById("registerBadge");
    if (regBadge && layoutState.activeRegister) {
      const r = layoutState.activeRegister;
      regBadge.textContent = "ðŸ¢ " + (r.tradeName || r.code || "â€”");
      regBadge.style.display = "inline-block";
      regBadge.title = "Ø§Ù„Ø³Ø¬Ù„ Ø§Ù„ØªØ¬Ø§Ø±ÙŠ Ø§Ù„Ù†Ø´Ø· - Ø§Ù†Ù‚Ø± Ù„Ù„ØªØ¨Ø¯ÙŠÙ„";
      regBadge.onclick = function() {
        window.location.href = "/commercial-registers.html";
      };
      try {
        localStorage.setItem("librairiepro_active_register_id", r.id);
        localStorage.setItem("librairiepro_active_register_name", r.tradeName || r.code || "");
      } catch (e) {}
    }

    // â”€â”€â”€ 3. License badge â”€â”€â”€
    const licBadge = document.getElementById("licenseBadge");
    if (licBadge && layoutState.license) {
      const lic = layoutState.license;
      let text, bg, color;

      if (lic.remoteDisabled) {
        text = "Ù…Ø¹Ø·Ù‘Ù„"; bg = "#fee2e2"; color = "#991b1b";
      } else if (lic.plan === "PRO") {
        text = "PRO"; bg = "#d1fae5"; color = "#065f46";
      } else if (lic.plan === "TRIAL") {
        text = "ØªØ¬Ø±ÙŠØ¨ÙŠ"; bg = "#fef3c7"; color = "#92400e";
      } else {
        text = "â€”"; bg = "#e2e8f0"; color = "#475569";
      }

      licBadge.textContent = text;
      licBadge.style.background = bg;
      licBadge.style.color = color;
      licBadge.style.cursor = "pointer";
      licBadge.title = "Ø­Ø§Ù„Ø© Ø§Ù„ØªØ±Ø®ÙŠØµ: " + text;
      licBadge.onclick = function() { window.location.href = "/settings.html"; };
    }

    // â”€â”€â”€ 4. License block modal â”€â”€â”€
    if (layoutState.license && layoutState.license.remoteDisabled) {
      if (document.getElementById("licenseBlockModal")) return;

      const modal = document.createElement("div");
      modal.id = "licenseBlockModal";
      modal.style.cssText = "position: fixed; inset: 0; background: rgba(15,23,42,0.95); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 24px;";
      modal.innerHTML =
        '<div style="background: white; border-radius: 16px; padding: 40px; max-width: 520px; width: 100%; text-align: center;">' +
          '<div style="font-size: 64px; margin-bottom: 20px;">â›”</div>' +
          '<h2 style="color: #991b1b; margin-bottom: 12px; font-size: 24px;">ØªÙ… ØªØ¹Ø·ÙŠÙ„ Ø§Ù„ØªØ±Ø®ÙŠØµ</h2>' +
          '<p style="color: #64748b; margin-bottom: 24px; line-height: 1.7;">' +
            (layoutState.license.disableReason || "ØªÙˆØ§ØµÙ„ Ù…Ø¹ Ø§Ù„Ø¯Ø¹Ù… Ø§Ù„ÙÙ†ÙŠ: 00213542562194") +
          '</p>' +
          '<button class="btn btn-outline" onclick="Auth.logout()" style="padding: 12px 32px; font-size: 16px;">ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø®Ø±ÙˆØ¬</button>' +
        '</div>';
      document.body.appendChild(modal);
    }

  } catch (e) {
    // Silent fail â€” layout still renders, badges stay at their default "..." text
    console.warn("loadLayoutState failed:", e.message || e);
  }
}

async function showMobileAppQrModal() {
  const existing = document.getElementById("mobileAppQrModal");
  if (existing) { existing.remove(); }

  // Determine Mobile App URL
  let mobileUrl = `${window.location.protocol}//${window.location.hostname}:${window.location.port || "9090"}/mobile/`;
  try {
    const net = await Api.get("/api/network/info");
    if (net && net.primaryUrl) {
      mobileUrl = `${net.primaryUrl}/mobile/`;
    }
  } catch (e) { }

  // Ensure QRCode library is loaded
  if (!window.QRCode) {
    await new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "/assets/js/lib/qrcode.min.js";
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });
  }

  const modal = document.createElement("div");
  modal.id = "mobileAppQrModal";
  modal.style.cssText = "position: fixed; inset: 0; background: rgba(15,23,42,0.85); backdrop-filter: blur(8px); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 20px;";
  
  modal.innerHTML = `
    <div style="background: #1e293b; border: 1px solid #334155; border-radius: 20px; padding: 32px; max-width: 480px; width: 100%; text-align: center; color: #f8fafc; box-shadow: 0 20px 40px rgba(0,0,0,0.6); position: relative;">
      <button onclick="document.getElementById('mobileAppQrModal').remove()" style="position: absolute; top: 16px; left: 16px; background: none; border: none; color: #94a3b8; font-size: 22px; cursor: pointer;">âœ•</button>
      
      <div style="font-size: 38px; margin-bottom: 8px;">ðŸ“²</div>
      <h2 style="font-size: 20px; font-weight: 800; margin-bottom: 4px; color: #38bdf8;">ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„Ù‡Ø§ØªÙ Ø§Ù„Ø°ÙƒÙŠ â€” Ù…ÙƒØªØ¨Ø© Ø¬Ø¨Ø±ÙŠØ·</h2>
      <p style="font-size: 13px; color: #94a3b8; margin-bottom: 20px;">Ø§Ù…Ø³Ø­ Ø±Ù…Ø² QR Ø¨ÙƒØ§Ù…ÙŠØ±Ø§ Ù‡Ø§ØªÙÙƒ Ù„ÙØªØ­ ÙˆØªØ«Ø¨ÙŠØª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ Ù…Ø¨Ø§Ø´Ø±Ø©</p>
      
      <div style="background: white; padding: 16px; border-radius: 16px; display: inline-block; box-shadow: 0 8px 24px rgba(0,0,0,0.3); margin-bottom: 16px;">
        <div id="qrcodeCanvas"></div>
      </div>

      <div style="background: #0f172a; padding: 10px 14px; border-radius: 10px; border: 1px solid #334155; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 18px; direction: ltr;">
        <span style="font-family: 'Almarai'; font-size: 12px; color: #38bdf8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${mobileUrl}</span>
        <button class="btn btn-outline" onclick="navigator.clipboard.writeText('${mobileUrl}'); alert('ØªÙ… Ù†Ø³Ø® Ø§Ù„Ø±Ø§Ø¨Ø· Ø¨Ù†Ø¬Ø§Ø­');" style="padding: 4px 10px; font-size: 11px;">Ù†Ø³Ø® ðŸ“‹</button>
      </div>

      <div style="text-align: right; font-size: 12px; color: #94a3b8; line-height: 1.8; background: rgba(51,65,85,0.4); padding: 12px 16px; border-radius: 12px; margin-bottom: 20px;">
        <strong>ðŸ“Œ Ø®Ø·ÙˆØ§Øª Ø§Ù„ØªØ«Ø¨ÙŠØª Ø¹Ù„Ù‰ Ø§Ù„Ù‡Ø§ØªÙ:</strong>
        <div>1. Ø§ÙØªØ­ ØªØ·Ø¨ÙŠÙ‚ Ø§Ù„ÙƒØ§Ù…ÙŠØ±Ø§ ÙÙŠ Ù‡Ø§ØªÙÙƒ ÙˆØ§Ù…Ø³Ø­ Ø±Ù…Ø² QR.</div>
        <div>2. Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø§Ù„Ø±Ø§Ø¨Ø· Ù„ÙŠÙØªØ­ ÙÙŠ Ù…ØªØµÙØ­ Ø§Ù„Ù‡Ø§ØªÙ (Chrome Ø£Ùˆ Safari).</div>
        <div>3. Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø²Ø± <strong>'ØªØ«Ø¨ÙŠØª Ø§Ù„ØªØ·Ø¨ÙŠÙ‚'</strong> Ø£Ùˆ Ù…Ù† Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…ØªØµÙØ­ Ø§Ø®ØªØ± <strong>'Ø¥Ø¶Ø§ÙØ© Ø¥Ù„Ù‰ Ø§Ù„Ø´Ø§Ø´Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©'</strong>.</div>
      </div>

      <div style="display: flex; gap: 10px; margin-top: 10px;">
        <button class="btn btn-primary" onclick="window.open('${mobileUrl}', '_blank')" style="flex: 1; justify-content: center; padding: 12px; font-size: 13px;">
          ÙØªØ­ Ø§Ù„ÙˆØ§Ø¬Ù‡Ø© ðŸŒ
        </button>
        <a href="/mobile/LibrairiePro-Mobile.apk" download="LibrairiePro-Mobile.apk" class="btn btn-outline" style="flex: 1; justify-content: center; padding: 12px; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; border-color: #38bdf8; color: #38bdf8;">
          ØªØ­Ù…ÙŠÙ„ APK ðŸ“¥
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Render QR Code
  if (window.QRCode) {
    try {
      new QRCode(document.getElementById("qrcodeCanvas"), {
        text: mobileUrl,
        width: 180,
        height: 180,
        colorDark: "#0f172a",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) {
      console.warn("QR generation error:", e);
    }
  }
}



