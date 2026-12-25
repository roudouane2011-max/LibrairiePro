package com.librairiepro.menu;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class MenuPreferenceService {

    private final UserMenuPreferenceRepository repository;

    // Master list of all available pages (same as layout.js NAV_ITEMS)
    public static final List<MenuPreferenceDto.Item> DEFAULT_MENU = List.of(
            new MenuPreferenceDto.Item("/dashboard.html",  "لوحة التحكم",       "🏠", true, 10, false),
            new MenuPreferenceDto.Item("/products.html",   "المنتجات",          "📚", true, 20, false),
            new MenuPreferenceDto.Item("/pos.html",        "البيع (POS)",       "🛒", true, 30, false),
            new MenuPreferenceDto.Item("/sales.html",      "سجل المبيعات",      "🧾", true, 40, false),
            new MenuPreferenceDto.Item("/purchases.html",  "المشتريات",         "📥", true, 50, false),
            new MenuPreferenceDto.Item("/returns.html",    "المرتجعات",         "↩️", true, 60, false),
            new MenuPreferenceDto.Item("/inventory.html",  "المخزون",           "📦", true, 70, false),
            new MenuPreferenceDto.Item("/customers.html",  "العملاء",           "👥", true, 80, false),
            new MenuPreferenceDto.Item("/suppliers.html",  "الموردون",          "🚚", true, 90, false),
            new MenuPreferenceDto.Item("/cash.html",       "الصندوق والخزينة",   "💰", true, 100, false),
            new MenuPreferenceDto.Item("/expenses.html",   "المصروفات",         "💸", true, 110, false),
            new MenuPreferenceDto.Item("/accounting.html", "المحاسبة العامة",   "🏛️", true, 120, true),
            new MenuPreferenceDto.Item("/commercial-registers.html", "السجلات التجارية", "🏢", true, 130, true),
            new MenuPreferenceDto.Item("/reports.html",    "التقارير",          "📊", true, 140, false),
            new MenuPreferenceDto.Item("/zakat.html",      "الزكاة",            "🕌", true, 150, false),
            new MenuPreferenceDto.Item("/audit.html",      "سجل النشاط",        "📋", true, 160, true),
            new MenuPreferenceDto.Item("/settings.html",   "الإعدادات",         "⚙️", true, 170, false)
    );

    public MenuPreferenceService(UserMenuPreferenceRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<MenuPreferenceDto.Item> getMenuForUser(Long userId) {
        return getMenuForUser(userId, false);
    }

    @Transactional(readOnly = true)
    public List<MenuPreferenceDto.Item> getMenuForUser(Long userId, boolean isAdmin) {
        List<UserMenuPreference> prefs = repository.findByUserIdOrderBySortOrderAsc(userId);

        List<MenuPreferenceDto.Item> result = new ArrayList<>();

        if (prefs.isEmpty()) {
            // Return defaults, filtered by role
            for (MenuPreferenceDto.Item def : DEFAULT_MENU) {
                if (def.adminOnly() && !isAdmin) continue;
                result.add(def);
            }
            return result;
        }

        // Merge: use stored prefs + any new defaults not yet stored
        java.util.Set<String> covered = new java.util.HashSet<>();

        for (UserMenuPreference p : prefs) {
            MenuPreferenceDto.Item def = findDefault(p.getPageHref());
            if (def == null) continue;
            // SECURITY: skip admin-only pages for non-admin users
            if (def.adminOnly() && !isAdmin) continue;
            result.add(new MenuPreferenceDto.Item(
                    def.pageHref(), def.label(), def.icon(),
                    p.getVisible(), p.getSortOrder(), def.adminOnly()));
            covered.add(p.getPageHref());
        }

        // Append any default items not yet stored (only non-admin or admin)
        for (MenuPreferenceDto.Item def : DEFAULT_MENU) {
            if (covered.contains(def.pageHref())) continue;
            if (def.adminOnly() && !isAdmin) continue;
            result.add(def);
        }

        result.sort(Comparator.comparingInt(MenuPreferenceDto.Item::sortOrder));
        return result;
    }

    public List<MenuPreferenceDto.Item> saveMenuForUser(Long userId, List<MenuPreferenceDto.Item> items) {
        repository.deleteByUserId(userId);

        List<UserMenuPreference> toSave = new ArrayList<>();
        int order = 10;
        for (MenuPreferenceDto.Item it : items) {
            UserMenuPreference p = UserMenuPreference.builder()
                    .userId(userId)
                    .pageHref(it.pageHref())
                    .visible(it.visible() != null ? it.visible() : true)
                    .sortOrder(it.sortOrder() != null ? it.sortOrder() : order)
                    .build();
            toSave.add(p);
            order += 10;
        }
        repository.saveAll(toSave);
        return getMenuForUser(userId);
    }

    public void resetMenuForUser(Long userId) {
        repository.deleteByUserId(userId);
    }

    private MenuPreferenceDto.Item findDefault(String href) {
        return DEFAULT_MENU.stream()
                .filter(d -> d.pageHref().equals(href))
                .findFirst().orElse(null);
    }
}



