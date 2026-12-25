package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.AccountingSetting;
import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.AccountingSettingRepository;
import com.librairiepro.categories.Category;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.purchases.PurchaseOrder;
import com.librairiepro.purchases.PurchaseOrderLine;
import com.librairiepro.purchases.SupplierPayment;
import com.librairiepro.returns.CustomerPayment;
import com.librairiepro.returns.PurchaseReturn;
import com.librairiepro.returns.PurchaseReturnItem;
import com.librairiepro.returns.SaleReturn;
import com.librairiepro.returns.SaleReturnItem;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleItem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class CentralizedPostingEngine {

    private static final Logger log = LoggerFactory.getLogger(CentralizedPostingEngine.class);
    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final PostingService postingService;
    private final AccountingSettingRepository settingRepository;
    private final ProductRepository productRepository;

    public CentralizedPostingEngine(PostingService postingService,
                                    AccountingSettingRepository settingRepository,
                                    ProductRepository productRepository) {
        this.postingService = postingService;
        this.settingRepository = settingRepository;
        this.productRepository = productRepository;
    }

    // ═══════════════════════════════════════════════════════════════
    //  HELPERS
    // ═══════════════════════════════════════════════════════════════

    private String getSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(AccountingSetting::getSettingValue)
                .orElse(fallback);
    }

    private boolean isAutoPostEnabled() {
        return "true".equalsIgnoreCase(getSetting("accounting.auto_post", "true"));
    }

    private LocalDate toLocalDate(java.time.Instant instant) {
        return instant != null
                ? instant.atZone(ZoneId.systemDefault()).toLocalDate()
                : LocalDate.now();
    }

    /**
     * Classifies a product into an accounting category based on its category code/name.
     *
     * <p>Detection uses BOTH the code and the display name, plus the Arabic name.
     * Priority: SERVICES > BOOKS > STATIONERY (default).
     *
     * <p>Matched codes observed in production:
     * <pre>
     *   BOOKS       → BOOKS
     *   CAT-NOVEL   → BOOKS   (novels)
     *   CAT-CHILD   → BOOKS   (children's books)
     *   CAT-SCHOOL  → BOOKS   (school books)
     *   PRINT, COPY → SERVICES
     *   STAT, SCHOOL, CAT-NOTE, CAT-PEN → STATIONERY (default)
     * </pre>
     */
    private ProductClass classifyProduct(Product p) {
        if (p == null) return ProductClass.STATIONERY;
        Category cat = p.getCategory();
        if (cat == null) return ProductClass.STATIONERY;

        String code = cat.getCode() == null ? "" : cat.getCode().toUpperCase();
        String name = cat.getName() == null ? "" : cat.getName().toLowerCase();
        String nameAr = cat.getNameAr() == null ? "" : cat.getNameAr();

        // ─── SERVICES first (to avoid "Copy Center" matching "book" by mistake) ───
        if (code.contains("SERVICE") || code.contains("SRV")
                || code.contains("PRINT") || code.contains("COPY")
                || name.contains("service") || name.contains("impression")
                || name.contains("printing") || name.contains("photocopie")
                || name.contains("copy center") || name.contains("reliure")
                || nameAr.contains("خدمة") || nameAr.contains("خدمات")
                || nameAr.contains("طباعة") || nameAr.contains("نسخ")
                || nameAr.contains("تجليد") || nameAr.contains("تصوير")) {
            return ProductClass.SERVICES;
        }

        // ─── BOOKS (broad detection) ───
        if (code.contains("BOOK") || code.contains("LIVRE") || code.contains("KTB")
                || code.contains("NOVEL") || code.contains("ROMAN")
                || code.contains("CHILD") || code.contains("KIDS")
                || name.contains("livre") || name.contains("book")
                || name.contains("novel") || name.contains("roman")
                || name.contains("children") || name.contains("manuel")
                || nameAr.contains("كتاب") || nameAr.contains("كتب")
                || nameAr.contains("رواي") || nameAr.contains("مذكر")
                || nameAr.contains("قصص") || nameAr.contains("أطفال")) {
            return ProductClass.BOOKS;
        }

        // ─── Default: STATIONERY ───
        return ProductClass.STATIONERY;
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? ZERO : v; }

    // ═══════════════════════════════════════════════════════════════
    //  POST SALE
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postSale(Sale sale, List<SaleItem> items, Long userId) {
        if (!isAutoPostEnabled() || Boolean.TRUE.equals(sale.getAccountingPosted())) {
            return null;
        }

        LocalDate date = toLocalDate(sale.getCreatedAt());

        // ─── Accounts ───
        String cashAccount              = getSetting("account.cash.default", "531100");
        String customerAccount          = getSetting("account.customer.default", "411000");
        String booksSalesAccount        = getSetting("account.sales.books", "700100");
        String defaultSalesAccount      = getSetting("account.sales.default", "700200");
        String servicesSalesAccount     = getSetting("account.sales.services", "704100");
        String discountGrantedAccount   = getSetting("account.discount.granted", "709000");
        String vatCollectedAccount      = getSetting("account.vat.collected", "445700");
        String booksCogsAccount         = getSetting("account.cogs.books", "600100");
        String defaultCogsAccount       = getSetting("account.cogs.default", "600200");
        String booksInvAccount          = getSetting("account.inventory.books", "301000");
        String defaultInvAccount        = getSetting("account.inventory.default", "302000");

        List<AccountingDtos.CreateJournalEntryLineRequest> lines = new ArrayList<>();

        // ─── 1. Debit cash and/or customer receivables ───
        BigDecimal paid = nz(sale.getPaidAmount());
        BigDecimal total = nz(sale.getTotal());
        BigDecimal effectiveCash = paid.min(total);
        BigDecimal unpaid = total.subtract(effectiveCash);

        if (effectiveCash.signum() > 0) {
            lines.add(line(cashAccount,
                    "تحصيل نقدي - فاتورة بيع " + sale.getSaleNumber(),
                    effectiveCash, ZERO, sale.getCustomerId(), null));
        }
        if (unpaid.signum() > 0) {
            lines.add(line(customerAccount,
                    "مبيعات على الحساب - فاتورة " + sale.getSaleNumber(),
                    unpaid, ZERO, sale.getCustomerId(), null));
        }

        // ─── 2. Loop items: classify, aggregate revenue + COGS by class ───
        BigDecimal booksRevenue = ZERO;
        BigDecimal stationeryRevenue = ZERO;
        BigDecimal servicesRevenue = ZERO;
        BigDecimal booksCogs = ZERO;
        BigDecimal stationeryCogs = ZERO;

        Map<Long, Product> productCache = new HashMap<>();

        for (SaleItem item : items) {
            BigDecimal qty = nz(item.getQuantity());
            BigDecimal price = nz(item.getUnitPrice());
            BigDecimal lineDisc = nz(item.getDiscount());
            BigDecimal lineBase = qty.multiply(price).subtract(lineDisc);

            Product p = null;
            if (item.getProductId() != null) {
                p = productCache.computeIfAbsent(item.getProductId(),
                        id -> productRepository.findById(id).orElse(null));
            }

            ProductClass pClass = classifyProduct(p);

            switch (pClass) {
                case BOOKS -> booksRevenue = booksRevenue.add(lineBase);
                case SERVICES -> servicesRevenue = servicesRevenue.add(lineBase);
                default -> stationeryRevenue = stationeryRevenue.add(lineBase);
            }

            // COGS — use frozen unit_cost
            BigDecimal unitCost = nz(item.getUnitCost());
            if (unitCost.signum() == 0 && p != null) {
                unitCost = nz(p.getCostPrice());
            }
            if (unitCost.signum() > 0) {
                BigDecimal lineCost = qty.multiply(unitCost);
                if (pClass == ProductClass.BOOKS) {
                    booksCogs = booksCogs.add(lineCost);
                } else if (pClass == ProductClass.STATIONERY) {
                    stationeryCogs = stationeryCogs.add(lineCost);
                }
                // SERVICES: no COGS (no inventory)
            }
        }

        // ─── 3. Credit gross revenue by class ───
        if (booksRevenue.signum() > 0) {
            lines.add(line(booksSalesAccount,
                    "إيراد مبيعات كتب - فاتورة " + sale.getSaleNumber(),
                    ZERO, booksRevenue.setScale(2, RoundingMode.HALF_UP), sale.getCustomerId(), null));
        }
        if (stationeryRevenue.signum() > 0) {
            lines.add(line(defaultSalesAccount,
                    "إيراد مبيعات قرطاسية - فاتورة " + sale.getSaleNumber(),
                    ZERO, stationeryRevenue.setScale(2, RoundingMode.HALF_UP), sale.getCustomerId(), null));
        }
        if (servicesRevenue.signum() > 0) {
            lines.add(line(servicesSalesAccount,
                    "إيراد خدمات - فاتورة " + sale.getSaleNumber(),
                    ZERO, servicesRevenue.setScale(2, RoundingMode.HALF_UP), sale.getCustomerId(), null));
        }

        // ─── 4. Debit discount granted (contra-revenue) ───
        BigDecimal discountAmount = nz(sale.getDiscountAmount());
        if (discountAmount.signum() > 0) {
            lines.add(line(discountGrantedAccount,
                    "خصم ممنوح للعميل - فاتورة " + sale.getSaleNumber(),
                    discountAmount.setScale(2, RoundingMode.HALF_UP), ZERO, sale.getCustomerId(), null));
        }

        // ─── 5. Credit VAT collected ───
        BigDecimal tax = nz(sale.getTaxAmount());
        if (tax.signum() > 0) {
            lines.add(line(vatCollectedAccount,
                    "رسم القيمة المضافة المحصل - فاتورة " + sale.getSaleNumber(),
                    ZERO, tax.setScale(2, RoundingMode.HALF_UP), sale.getCustomerId(), null));
        }

        // ─── 6. COGS entries by class ───
        if (booksCogs.signum() > 0) {
            BigDecimal bc = booksCogs.setScale(2, RoundingMode.HALF_UP);
            lines.add(line(booksCogsAccount,
                    "تكلفة الكتب المباعة - فاتورة " + sale.getSaleNumber(),
                    bc, ZERO, null, null));
            lines.add(line(booksInvAccount,
                    "تخفيض مخزون الكتب - فاتورة " + sale.getSaleNumber(),
                    ZERO, bc, null, null));
        }
        if (stationeryCogs.signum() > 0) {
            BigDecimal sc = stationeryCogs.setScale(2, RoundingMode.HALF_UP);
            lines.add(line(defaultCogsAccount,
                    "تكلفة القرطاسية المباعة - فاتورة " + sale.getSaleNumber(),
                    sc, ZERO, null, null));
            lines.add(line(defaultInvAccount,
                    "تخفيض مخزون القرطاسية - فاتورة " + sale.getSaleNumber(),
                    ZERO, sc, null, null));
        }

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "SALE", sale.getSaleNumber(),
                "فاتورة بيع رقم " + sale.getSaleNumber(),
                sale.getCommercialRegisterId(),
                "SALE-" + sale.getId(),
                lines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        sale.setAccountingPosted(true);
        sale.setJournalEntryId(entry.getId());

        log.info("Posted sale {} — booksRev={}, stationeryRev={}, servicesRev={}, discount={}, vat={}, booksCogs={}, stationeryCogs={}",
                sale.getSaleNumber(), booksRevenue, stationeryRevenue, servicesRevenue,
                discountAmount, tax, booksCogs, stationeryCogs);

        return entry;
    }

    // ═══════════════════════════════════════════════════════════════
    //  POST PURCHASE RECEIPT
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postPurchaseReceipt(PurchaseOrder po, List<PurchaseOrderLine> lines, BigDecimal paidAmount, Long userId) {
        if (!isAutoPostEnabled() || Boolean.TRUE.equals(po.getAccountingPosted())) {
            return null;
        }

        LocalDate date = po.getOrderDate() != null ? po.getOrderDate() : LocalDate.now();

        String supplierAccount         = getSetting("account.supplier.default", "401000");
        String booksInvAccount         = getSetting("account.inventory.books", "301000");
        String defaultInvAccount       = getSetting("account.inventory.default", "302000");
        String vatDeductibleAccount    = getSetting("account.vat.deductible", "445600");

        // ─── Split inventory by class ───
        BigDecimal booksInv = ZERO;
        BigDecimal stationeryInv = ZERO;

        Map<Long, Product> productCache = new HashMap<>();

        for (PurchaseOrderLine line : lines) {
            BigDecimal qty = nz(line.getQuantityReceived());
            if (qty.signum() == 0) qty = nz(line.getQuantityOrdered());
            BigDecimal cost = nz(line.getUnitCost());
            BigDecimal lineDisc = nz(line.getDiscount());
            BigDecimal lineBase = qty.multiply(cost).subtract(lineDisc);

            Product p = null;
            if (line.getProductId() != null) {
                p = productCache.computeIfAbsent(line.getProductId(),
                        id -> productRepository.findById(id).orElse(null));
            }
            ProductClass pClass = classifyProduct(p);

            if (pClass == ProductClass.BOOKS) {
                booksInv = booksInv.add(lineBase);
            } else {
                stationeryInv = stationeryInv.add(lineBase);
            }
        }

        List<AccountingDtos.CreateJournalEntryLineRequest> jeLines = new ArrayList<>();

        // 1. Debit inventory by class
        if (booksInv.signum() > 0) {
            jeLines.add(line(booksInvAccount,
                    "شراء كتب وإدخال مخزون - فاتورة مورد " + po.getOrderNumber(),
                    booksInv.setScale(2, RoundingMode.HALF_UP), ZERO, null, po.getSupplierId()));
        }
        if (stationeryInv.signum() > 0) {
            jeLines.add(line(defaultInvAccount,
                    "شراء بضاعة وإدخال مخزون - فاتورة مورد " + po.getOrderNumber(),
                    stationeryInv.setScale(2, RoundingMode.HALF_UP), ZERO, null, po.getSupplierId()));
        }

        // 2. Debit VAT deductible
        BigDecimal tax = nz(po.getTaxAmount());
        if (tax.signum() > 0) {
            jeLines.add(line(vatDeductibleAccount,
                    "رسم القيمة المضافة المسترجع - فاتورة شراء " + po.getOrderNumber(),
                    tax.setScale(2, RoundingMode.HALF_UP), ZERO, null, po.getSupplierId()));
        }

        // 3. Credit supplier liability
        BigDecimal total = nz(po.getTotal());
        jeLines.add(line(supplierAccount,
                "استحقاق ذمة المورد - فاتورة شراء " + po.getOrderNumber(),
                ZERO, total.setScale(2, RoundingMode.HALF_UP), null, po.getSupplierId()));

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "PURCHASE", po.getOrderNumber(),
                "استلام بضاعة وفاتورة شراء " + po.getOrderNumber(),
                po.getCommercialRegisterId(),
                "PO-" + po.getId(),
                jeLines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        po.setAccountingPosted(true);
        po.setJournalEntryId(entry.getId());
        return entry;
    }

    // ═══════════════════════════════════════════════════════════════
    //  POST CUSTOMER PAYMENT (unchanged behavior)
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postCustomerPayment(CustomerPayment cp, Long userId) {
        String cashAccount = getSetting("account.cash.default", "531100");
        String customerAccount = getSetting("account.customer.default", "411000");
        LocalDate date = toLocalDate(cp.getPaidAt());

        List<AccountingDtos.CreateJournalEntryLineRequest> lines = List.of(
                line(cashAccount,
                        "تحصيل سند قبض من العميل - " + (cp.getReference() != null ? cp.getReference() : ""),
                        nz(cp.getAmount()), ZERO, cp.getCustomerId(), null),
                line(customerAccount,
                        "تسوية وتخفيض ذمة العميل",
                        ZERO, nz(cp.getAmount()), cp.getCustomerId(), null)
        );

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "RECEIPT", "CP-" + cp.getId(),
                "سند تحصيل وقبض دين زبون",
                cp.getCommercialRegisterId(), "CP-" + cp.getId(), lines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        cp.setJournalEntryId(entry.getId());
        return entry;
    }

    // ═══════════════════════════════════════════════════════════════
    //  POST SUPPLIER PAYMENT (unchanged behavior)
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postSupplierPayment(SupplierPayment sp, Long userId) {
        String cashAccount = getSetting("account.cash.default", "531100");
        String supplierAccount = getSetting("account.supplier.default", "401000");
        LocalDate date = toLocalDate(sp.getPaidAt());

        List<AccountingDtos.CreateJournalEntryLineRequest> lines = List.of(
                line(supplierAccount,
                        "سند دفع وتسوية ذمة المورد - " + (sp.getReference() != null ? sp.getReference() : ""),
                        nz(sp.getAmount()), ZERO, null, sp.getSupplierId()),
                line(cashAccount,
                        "صرف نقدية لسداد مورد",
                        ZERO, nz(sp.getAmount()), null, sp.getSupplierId())
        );

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "PAYMENT", "SP-" + sp.getId(),
                "سند دفع وتسديد مورد",
                sp.getCommercialRegisterId(), "SP-" + sp.getId(), lines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        sp.setJournalEntryId(entry.getId());
        return entry;
    }

    // ═══════════════════════════════════════════════════════════════
    //  POST SALE RETURN
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postSaleReturn(SaleReturn sr, List<SaleReturnItem> items, Long userId) {
        if (!isAutoPostEnabled() || Boolean.TRUE.equals(sr.getAccountingPosted())) {
            return null;
        }

        LocalDate date = toLocalDate(sr.getCreatedAt());

        String cashAccount          = getSetting("account.cash.default", "531100");
        String customerAccount      = getSetting("account.customer.default", "411000");
        String booksSalesAccount    = getSetting("account.sales.books", "700100");
        String defaultSalesAccount  = getSetting("account.sales.default", "700200");
        String servicesSalesAccount = getSetting("account.sales.services", "704100");
        String vatAccount           = getSetting("account.vat.collected", "445700");
        String booksCogsAccount     = getSetting("account.cogs.books", "600100");
        String defaultCogsAccount   = getSetting("account.cogs.default", "600200");
        String booksInvAccount      = getSetting("account.inventory.books", "301000");
        String defaultInvAccount    = getSetting("account.inventory.default", "302000");

        List<AccountingDtos.CreateJournalEntryLineRequest> lines = new ArrayList<>();

        BigDecimal subtotal = nz(sr.getSubtotal());
        BigDecimal tax = nz(sr.getTaxAmount());
        BigDecimal total = nz(sr.getTotal());

        // 1. Debit revenue (per class) — reverse the sale
        Map<Long, Product> productCache = new HashMap<>();
        BigDecimal booksRev = ZERO, stationeryRev = ZERO, servicesRev = ZERO;
        BigDecimal booksCogs = ZERO, stationeryCogs = ZERO;

        for (SaleReturnItem item : items) {
            BigDecimal qty = nz(item.getQuantity());
            BigDecimal price = nz(item.getUnitPrice());
            BigDecimal lineBase = qty.multiply(price);

            Product p = null;
            if (item.getProductId() != null) {
                p = productCache.computeIfAbsent(item.getProductId(),
                        id -> productRepository.findById(id).orElse(null));
            }
            ProductClass pClass = classifyProduct(p);

            switch (pClass) {
                case BOOKS -> booksRev = booksRev.add(lineBase);
                case SERVICES -> servicesRev = servicesRev.add(lineBase);
                default -> stationeryRev = stationeryRev.add(lineBase);
            }

            if (p != null && p.getCostPrice() != null) {
                BigDecimal lineCost = qty.multiply(p.getCostPrice());
                if (pClass == ProductClass.BOOKS) booksCogs = booksCogs.add(lineCost);
                else if (pClass == ProductClass.STATIONERY) stationeryCogs = stationeryCogs.add(lineCost);
            }
        }

        if (booksRev.signum() > 0) {
            lines.add(line(booksSalesAccount,
                    "مردودات مبيعات كتب - " + sr.getReturnNumber(),
                    booksRev.setScale(2, RoundingMode.HALF_UP), ZERO, sr.getCustomerId(), null));
        }
        if (stationeryRev.signum() > 0) {
            lines.add(line(defaultSalesAccount,
                    "مردودات مبيعات قرطاسية - " + sr.getReturnNumber(),
                    stationeryRev.setScale(2, RoundingMode.HALF_UP), ZERO, sr.getCustomerId(), null));
        }
        if (servicesRev.signum() > 0) {
            lines.add(line(servicesSalesAccount,
                    "مردودات خدمات - " + sr.getReturnNumber(),
                    servicesRev.setScale(2, RoundingMode.HALF_UP), ZERO, sr.getCustomerId(), null));
        }
        if (tax.signum() > 0) {
            lines.add(line(vatAccount,
                    "تخفيض TVA لمرتجع - " + sr.getReturnNumber(),
                    tax.setScale(2, RoundingMode.HALF_UP), ZERO, sr.getCustomerId(), null));
        }

        // 2. Credit refund (cash or customer credit note)
        if ("CREDIT_NOTE".equalsIgnoreCase(sr.getRefundMethod())) {
            lines.add(line(customerAccount,
                    "تخفيض ذمة العميل بإشعار دائن - " + sr.getReturnNumber(),
                    ZERO, total.setScale(2, RoundingMode.HALF_UP), sr.getCustomerId(), null));
        } else {
            lines.add(line(cashAccount,
                    "صرف نقدي لاسترداد مبيعات - " + sr.getReturnNumber(),
                    ZERO, total.setScale(2, RoundingMode.HALF_UP), sr.getCustomerId(), null));
        }

        // 3. Restore inventory
        if (booksCogs.signum() > 0) {
            BigDecimal bc = booksCogs.setScale(2, RoundingMode.HALF_UP);
            lines.add(line(booksInvAccount,
                    "إرجاع كتب للمخزن - " + sr.getReturnNumber(),
                    bc, ZERO, null, null));
            lines.add(line(booksCogsAccount,
                    "تخفيض COGS كتب - " + sr.getReturnNumber(),
                    ZERO, bc, null, null));
        }
        if (stationeryCogs.signum() > 0) {
            BigDecimal sc = stationeryCogs.setScale(2, RoundingMode.HALF_UP);
            lines.add(line(defaultInvAccount,
                    "إرجاع قرطاسية للمخزن - " + sr.getReturnNumber(),
                    sc, ZERO, null, null));
            lines.add(line(defaultCogsAccount,
                    "تخفيض COGS قرطاسية - " + sr.getReturnNumber(),
                    ZERO, sc, null, null));
        }

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "RETURN", sr.getReturnNumber(),
                "مرتجع مبيعات رقم " + sr.getReturnNumber(),
                sr.getCommercialRegisterId(),
                "SR-" + sr.getId(),
                lines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        sr.setAccountingPosted(true);
        sr.setJournalEntryId(entry.getId());
        return entry;
    }

    // ═══════════════════════════════════════════════════════════════
    //  POST PURCHASE RETURN (Avoir fournisseur)
    // ═══════════════════════════════════════════════════════════════

    public JournalEntry postPurchaseReturn(PurchaseReturn pr, java.util.List<PurchaseReturnItem> items, Long userId) {
        if (!isAutoPostEnabled()) {
            return null;
        }

        LocalDate date = toLocalDate(pr.getCreatedAt());

        String supplierAccount        = getSetting("account.supplier.default", "401000");
        String booksInvAccount        = getSetting("account.inventory.books", "301000");
        String defaultInvAccount      = getSetting("account.inventory.default", "302000");
        String vatDeductibleAccount   = getSetting("account.vat.deductible", "445600");

        // Split inventory by class
        java.math.BigDecimal booksInv = java.math.BigDecimal.ZERO;
        java.math.BigDecimal stationeryInv = java.math.BigDecimal.ZERO;

        java.util.Map<Long, Product> productCache = new java.util.HashMap<>();

        for (PurchaseReturnItem item : items) {
            java.math.BigDecimal qty = nz(item.getQuantity());
            java.math.BigDecimal cost = nz(item.getUnitCost());
            java.math.BigDecimal lineBase = qty.multiply(cost);

            Product p = null;
            if (item.getProductId() != null) {
                p = productCache.computeIfAbsent(item.getProductId(),
                        id -> productRepository.findById(id).orElse(null));
            }
            ProductClass pClass = classifyProduct(p);

            if (pClass == ProductClass.BOOKS) {
                booksInv = booksInv.add(lineBase);
            } else {
                stationeryInv = stationeryInv.add(lineBase);
            }
        }

        java.util.List<AccountingDtos.CreateJournalEntryLineRequest> lines = new java.util.ArrayList<>();

        // 1. Credit inventory (reduce stock value)
        if (booksInv.signum() > 0) {
            lines.add(line(booksInvAccount,
                    "إرجاع كتب للمورد - " + pr.getReturnNumber(),
                    java.math.BigDecimal.ZERO,
                    booksInv.setScale(2, java.math.RoundingMode.HALF_UP),
                    null, pr.getSupplierId()));
        }
        if (stationeryInv.signum() > 0) {
            lines.add(line(defaultInvAccount,
                    "إرجاع بضاعة للمورد - " + pr.getReturnNumber(),
                    java.math.BigDecimal.ZERO,
                    stationeryInv.setScale(2, java.math.RoundingMode.HALF_UP),
                    null, pr.getSupplierId()));
        }

        // 2. Debit supplier liability (we owe less)
        java.math.BigDecimal total = nz(pr.getTotal());
        lines.add(line(supplierAccount,
                "تخفيض ذمة المورد - " + pr.getReturnNumber(),
                total.setScale(2, java.math.RoundingMode.HALF_UP),
                java.math.BigDecimal.ZERO,
                null, pr.getSupplierId()));

        AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                date, "PURCHASE_RETURN", pr.getReturnNumber(),
                "مرتجع شراء رقم " + pr.getReturnNumber(),
                pr.getCommercialRegisterId(),
                "PR-" + pr.getId(),
                lines
        );

        JournalEntry entry = postingService.postEntry(req, userId);
        log.info("Posted purchase return {} — booksInv={}, stationeryInv={}, supplierDebit={}",
                pr.getReturnNumber(), booksInv, stationeryInv, total);
        return entry;
    }
    // ═══════════════════════════════════════════════════════════════
    //  LINE BUILDER
    // ═══════════════════════════════════════════════════════════════

    private static AccountingDtos.CreateJournalEntryLineRequest line(
            String accountCode,
            String description,
            BigDecimal debit,
            BigDecimal credit,
            Long customerId,
            Long supplierId) {
        return new AccountingDtos.CreateJournalEntryLineRequest(
                accountCode, description, debit, credit, customerId, supplierId);
    }

    /** Product classification for accounting purposes. */
    private enum ProductClass {
        BOOKS, STATIONERY, SERVICES
    }
}


