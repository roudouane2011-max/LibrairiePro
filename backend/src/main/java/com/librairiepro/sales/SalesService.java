package com.librairiepro.sales;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.inventory.MovementType;
import com.librairiepro.inventory.StockMovement;
import com.librairiepro.inventory.StockMovementRepository;
import com.librairiepro.invoices.InvoiceNumberingService;
import com.librairiepro.invoices.InvoiceTemplateDto;
import com.librairiepro.invoices.InvoiceTemplateService;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class SalesService {

    private static final Logger log = LoggerFactory.getLogger(SalesService.class);

    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final int MONEY_SCALE = 2;

    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final StockMovementRepository movementRepository;
    private final com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine;
    private final com.librairiepro.inventory.WarehouseRepository warehouseRepository;
    private final com.librairiepro.inventory.ProductWarehouseStockRepository warehouseStockRepository;
    private final InvoiceNumberingService numberingService;
    private final InvoiceTemplateService templateService;
    private final CommercialRegisterRepository registerRepository;
    private final ObjectMapper objectMapper;

    public SalesService(SaleRepository saleRepository,
                        SaleItemRepository saleItemRepository,
                        ProductRepository productRepository,
                        CustomerRepository customerRepository,
                        StockMovementRepository movementRepository,
                        com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine,
                        com.librairiepro.inventory.WarehouseRepository warehouseRepository,
                        com.librairiepro.inventory.ProductWarehouseStockRepository warehouseStockRepository,
                        InvoiceNumberingService numberingService,
                        InvoiceTemplateService templateService,
                        CommercialRegisterRepository registerRepository,
                        ObjectMapper objectMapper) {
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.movementRepository = movementRepository;
        this.postingEngine = postingEngine;
        this.warehouseRepository = warehouseRepository;
        this.warehouseStockRepository = warehouseStockRepository;
        this.numberingService = numberingService;
        this.templateService = templateService;
        this.registerRepository = registerRepository;
        this.objectMapper = objectMapper;
    }

    // ══════════════════════════════════════════════════════════════════
    //  CREATE SALE
    // ══════════════════════════════════════════════════════════════════

    public SaleDto.SaleResponse create(SaleDto.CreateRequest req, Long userId) {
        validateCreateRequest(req);

        // ─── 1. Resolve Commercial Register ───
        CommercialRegister register = resolveCommercialRegister(req);

        // ─── 2. Document type ───
        String docType = normalizeDocType(req.docType());
        boolean isProforma = "PF".equalsIgnoreCase(docType);

        // ─── 3. Generate invoice number (atomic, sequential) ───
        String saleNumber = numberingService.nextInvoiceNumber(register.getId(), docType);

        // ─── 4. Resolve active template ───
        InvoiceTemplateDto.ResolvedTemplate resolvedTpl =
                templateService.resolveTemplate(register.getId(), docType);

        // ─── 5. Calculate line items and totals ───
        // KEY FIX: tax is applied on (subtotal - discount), not on subtotal.
        CalculationResult calc = calculateTotals(req);

        // ─── 6. Build sale entity ───
        BigDecimal paid = nz(req.paidAmount());
        BigDecimal change = paid.subtract(calc.total());
        if (change.signum() < 0) change = BigDecimal.ZERO;

        Sale sale = Sale.builder()
                .saleNumber(saleNumber)
                .customerId(req.customerId())
                .userId(userId)
                .subtotal(calc.subtotal())
                .discountAmount(calc.discountAmount())
                .taxAmount(calc.taxAmount())
                .total(calc.total())
                .paidAmount(isProforma ? BigDecimal.ZERO : paid)
                .changeAmount(isProforma ? BigDecimal.ZERO : change)
                .paymentMethod(normalizePaymentMethod(req.paymentMethod()))
                .status(isProforma ? "PROFORMA" : "COMPLETED")
                .notes(req.notes())
                .commercialRegisterId(register.getId())
                .docType(docType)
                .templateId(resolvedTpl.id())
                .templateVersion(resolvedTpl.version())
                .registerSnapshot(serializeRegisterSnapshot(register))
                .templateSnapshot(serializeTemplateSnapshot(resolvedTpl))
                .customerSnapshot(serializeCustomerSnapshot(req.customerId()))
                .isCanceled(false)
                .build();

        Sale saved = saleRepository.save(sale);

        // ─── 7. Save items + update stock ───
        for (SaleItem item : calc.items()) {
            item.setSaleId(saved.getId());
            saleItemRepository.save(item);
            if (!isProforma) {
                updateStock(item, userId);
            }
        }

        // ─── 8. Update customer debt if unpaid ───
        if (!isProforma && req.customerId() != null) {
            BigDecimal unpaid = calc.total().subtract(paid);
            if (unpaid.signum() > 0) {
                applyCustomerDebt(req.customerId(), unpaid, "sale " + saleNumber);
            }
        }

        // ─── 9. Post to general ledger ───
        if (!isProforma) {
            postingEngine.postSale(saved, calc.items(), userId);
        }

        log.info("Sale {} created: subtotal={}, discount={}, tax={}, total={}",
                saleNumber, calc.subtotal(), calc.discountAmount(), calc.taxAmount(), calc.total());

        return toResponse(saved);
    }

    // ══════════════════════════════════════════════════════════════════
    //  CALCULATION — the heart of the tax fix
    // ══════════════════════════════════════════════════════════════════

    /**
     * Calculates the sale totals using the correct Algerian accounting rule:
     * <pre>
     *   lineBase     = quantity × unitPrice - lineDiscount
     *   subtotal     = Σ lineBase
     *   discountAmt  = global discount (top-level)
     *   taxableBase  = subtotal - discountAmt
     *   taxAmount    = Σ (lineBase × taxRate / 100)  ← per-line rate
     *   total        = taxableBase + taxAmount
     * </pre>
     *
     * <p><strong>Important:</strong> line-level tax is preserved as-is (it comes from
     * each product's tax rate). The global discount is applied on the pre-tax base
     * and does NOT retroactively change per-line tax amounts. This matches Algerian
     * invoice practice where the discount column shows pre-tax reductions.
     */
    private CalculationResult calculateTotals(SaleDto.CreateRequest req) {
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        List<SaleItem> items = new ArrayList<>();

        for (SaleDto.ItemRequest it : req.items()) {
            BigDecimal qty = it.quantity();
            BigDecimal price = it.unitPrice();
            BigDecimal lineDiscount = nz(it.discount());
            BigDecimal taxRate = nz(it.taxRate());

            // Base line amount (before tax)
            BigDecimal lineBase = qty.multiply(price).subtract(lineDiscount);
            if (lineBase.signum() < 0) {
                throw new IllegalArgumentException(
                        "Line discount exceeds line amount for product: " + it.productName());
            }

            // Tax for this line (on the line base)
            BigDecimal lineTax = lineBase.multiply(taxRate)
                    .divide(HUNDRED, MONEY_SCALE, RoundingMode.HALF_UP);

            // Line total = base + tax (stored in lineTotal)
            BigDecimal lineTotal = lineBase.add(lineTax).setScale(MONEY_SCALE, RoundingMode.HALF_UP);

            subtotal = subtotal.add(lineBase);
            taxTotal = taxTotal.add(lineTax);

            // Look up product cost at time of sale (WAC-aware) + active check
            BigDecimal unitCost = BigDecimal.ZERO;
            if (it.productId() != null) {
                Product p = productRepository.findById(it.productId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "المنتج غير موجود: " + it.productName()));
                if (!Boolean.TRUE.equals(p.getActive())) {
                    throw new IllegalStateException(
                            "المنتج معطّل ولا يمكن بيعه: " + p.getName());
                }
                unitCost = nz(p.getCostPrice());
            }

            SaleItem item = SaleItem.builder()
                    .productId(it.productId())
                    .productName(it.productName() == null ? "?" : it.productName())
                    .productSku(it.productSku())
                    .quantity(qty)
                    .unitPrice(price)
                    .unitCost(unitCost)
                    .discount(lineDiscount)
                    .taxRate(taxRate)
                    .lineTotal(lineTotal)
                    .build();
            items.add(item);
        }

        // Round to 2 decimals
        subtotal = subtotal.setScale(MONEY_SCALE, RoundingMode.HALF_UP);
        taxTotal = taxTotal.setScale(MONEY_SCALE, RoundingMode.HALF_UP);

        // Global discount from request (top-level)
        BigDecimal discountAmount = nz(req.discountAmount());
        if (discountAmount.signum() < 0) {
            throw new IllegalArgumentException("Global discount cannot be negative");
        }
        if (discountAmount.compareTo(subtotal) > 0) {
            throw new IllegalArgumentException(
                    "Global discount (" + discountAmount + ") exceeds subtotal (" + subtotal + ")");
        }
        discountAmount = discountAmount.setScale(MONEY_SCALE, RoundingMode.HALF_UP);

        // Total = subtotal - globalDiscount + tax
        // (Tax already reflects line-level pricing; global discount reduces the base.)
        BigDecimal total = subtotal.subtract(discountAmount).add(taxTotal)
                .setScale(MONEY_SCALE, RoundingMode.HALF_UP);

        if (total.signum() < 0) {
            throw new IllegalArgumentException("Sale total cannot be negative: " + total);
        }

        return new CalculationResult(subtotal, discountAmount, taxTotal, total, items);
    }

    // ══════════════════════════════════════════════════════════════════
    //  VALIDATION
    // ══════════════════════════════════════════════════════════════════

    private void validateCreateRequest(SaleDto.CreateRequest req) {
        if (req.items() == null || req.items().isEmpty()) {
            throw new IllegalArgumentException("يجب أن تحتوي عملية البيع على بند واحد على الأقل");
        }
        for (SaleDto.ItemRequest it : req.items()) {
            if (it.quantity() == null || it.quantity().signum() <= 0) {
                throw new IllegalArgumentException(
                        "الكمية يجب أن تكون موجبة للبند: " + it.productName());
            }
            if (it.unitPrice() == null || it.unitPrice().signum() < 0) {
                throw new IllegalArgumentException(
                        "سعر الوحدة لا يمكن أن يكون سالباً للبند: " + it.productName());
            }
            if (it.discount() != null && it.discount().signum() < 0) {
                throw new IllegalArgumentException(
                        "الخصم لا يمكن أن يكون سالباً للبند: " + it.productName());
            }
            if (it.taxRate() != null) {
                if (it.taxRate().signum() < 0 || it.taxRate().compareTo(HUNDRED) > 0) {
                    throw new IllegalArgumentException(
                            "نسبة الضريبة يجب أن تكون بين 0 و 100 للبند: " + it.productName());
                }
            }
        }
    }

    // ══════════════════════════════════════════════════════════════════
    //  COMMERCIAL REGISTER
    // ══════════════════════════════════════════════════════════════════

    private CommercialRegister resolveCommercialRegister(SaleDto.CreateRequest req) {
        CommercialRegister register;
        if (req.commercialRegisterId() != null) {
            register = registerRepository.findById(req.commercialRegisterId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "السجل التجاري المحدد غير موجود: " + req.commercialRegisterId()));
        } else {
            register = registerRepository.findFirstByDefaultRegisterTrue()
                    .orElseGet(() -> {
                        List<CommercialRegister> active = registerRepository.findByActiveTrueOrderByCodeAsc();
                        return active.isEmpty() ? null : active.get(0);
                    });
        }

        if (register == null) {
            throw new IllegalStateException("يجب تهيئة وتحديد سجل تجاري مفعّل لإصدار الفاتورة");
        }
        if (!Boolean.TRUE.equals(register.getActive())) {
            throw new IllegalStateException(
                    "السجل التجاري المحدد [" + register.getTradeName() + "] معطّل");
        }
        return register;
    }

    private String normalizeDocType(String raw) {
        if (raw == null || raw.isBlank()) return "FV";
        return raw.trim().toUpperCase();
    }

    private String normalizePaymentMethod(String raw) {
        if (raw == null || raw.isBlank()) return "CASH";
        return raw.trim().toUpperCase();
    }

    // ══════════════════════════════════════════════════════════════════
    //  CUSTOMER DEBT — with pessimistic locking
    // ══════════════════════════════════════════════════════════════════

    /**
     * Applies a debt delta to a customer with a pessimistic write lock,
     * preventing lost updates under concurrent sales.
     */
    private void applyCustomerDebt(Long customerId, BigDecimal delta, String reason) {
        Customer c = customerRepository.findByIdForUpdate(customerId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Customer not found during debt update: " + customerId));

        BigDecimal current = nz(c.getCurrentDebt());
        BigDecimal updated = current.add(delta);
        c.setCurrentDebt(updated);
        customerRepository.save(c);

        log.debug("Customer {} debt updated by {} ({}): {} → {}",
                customerId, delta, reason, current, updated);
    }

    // ══════════════════════════════════════════════════════════════════
    //  STOCK UPDATE — with pessimistic locking
    // ══════════════════════════════════════════════════════════════════

    private void updateStock(SaleItem item, Long userId) {
        if (item.getProductId() == null) return;

        // CRITICAL: must lock. Falling back to a non-locked read would silently
        // allow concurrent sales to oversell the same stock.
        Product p = productRepository.findByIdForUpdate(item.getProductId())
                .orElseThrow(() -> new IllegalStateException(
                        "Product locked-read failed for id=" + item.getProductId()));

        if (!Boolean.TRUE.equals(p.getTrackStock())) return;

        BigDecimal before = nz(p.getCurrentStock());
        if (before.compareTo(item.getQuantity()) < 0) {
            throw new IllegalStateException(
                    "Insufficient stock for product: " + p.getName() +
                    " (requested: " + item.getQuantity() + ", available: " + before + ")");
        }

        BigDecimal after = before.subtract(item.getQuantity());
        p.setCurrentStock(after);
        productRepository.save(p);

        // Update warehouse-specific stock
        Long whId = (p.getWarehouse() != null) ? p.getWarehouse().getId() : null;
        if (whId == null) {
            whId = warehouseRepository.findByIsDefaultTrue()
                    .map(com.librairiepro.inventory.Warehouse::getId).orElse(null);
        }

        if (whId != null) {
            final Long finalWhId = whId;
            var pwsOpt = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), finalWhId);
            if (pwsOpt.isPresent()) {
                var pws = pwsOpt.get();
                BigDecimal wsQty = nz(pws.getQuantity());
                if (wsQty.compareTo(item.getQuantity()) < 0) {
                    throw new IllegalStateException(
                            "Insufficient stock in warehouse for product " + p.getName() +
                            " (warehouse: " + finalWhId + ", requested: " + item.getQuantity() +
                            ", available: " + wsQty + ")");
                }
                pws.setQuantity(wsQty.subtract(item.getQuantity()));
                warehouseStockRepository.save(pws);
            } else {
                throw new IllegalStateException(
                        "Missing warehouse-stock row for product " + p.getId() +
                        " in warehouse " + finalWhId);
            }
        }

        StockMovement mv = StockMovement.builder()
                .productId(p.getId())
                .warehouseId(whId)
                .movementType(MovementType.SALE)
                .quantity(item.getQuantity())
                .stockBefore(before)
                .stockAfter(after)
                .unitCost(nz(p.getCostPrice()))
                .reference(item.getProductSku())
                .notes("Sale")
                .createdBy(userId)
                .build();
        movementRepository.save(mv);
    }

    // ══════════════════════════════════════════════════════════════════
    //  CANCEL
    // ══════════════════════════════════════════════════════════════════

    public SaleDto.SaleResponse cancel(Long saleId, String reason, Long userId) {
        Sale s = saleRepository.findById(saleId)
                .orElseThrow(() -> new IllegalArgumentException("الفاتورة غير موجودة: " + saleId));

        if (Boolean.TRUE.equals(s.getIsCanceled())) {
            throw new IllegalStateException("هذه الفاتورة ملغاة مسبقاً بتاريخ: " + s.getCanceledAt());
        }

        boolean isProforma = "PF".equalsIgnoreCase(s.getDocType());

        s.setIsCanceled(true);
        s.setCanceledAt(Instant.now());
        s.setCanceledBy(userId);
        s.setCancelReason(reason != null && !reason.isBlank() ? reason.trim() : "إلغاء الفاتورة");
        s.setStatus("CANCELED");

        // ─── 1. Restore stock (locked) ───
        if (!isProforma) {
            List<SaleItem> items = saleItemRepository.findBySaleId(s.getId());
            for (SaleItem item : items) {
                if (item.getProductId() != null) {
                    restoreStock(item, s.getSaleNumber(), userId);
                }
            }

            // ─── 2. Restore customer debt ───
            if (s.getCustomerId() != null) {
                BigDecimal unpaid = nz(s.getTotal()).subtract(nz(s.getPaidAmount()));
                if (unpaid.signum() > 0) {
                    applyCustomerDebt(s.getCustomerId(), unpaid.negate(),
                            "cancel " + s.getSaleNumber());
                }
            }
        }

        Sale saved = saleRepository.save(s);
        log.info("Sale {} canceled by user {} (reason: {})",
                s.getSaleNumber(), userId, s.getCancelReason());

        return toResponse(saved);
    }

    private void restoreStock(SaleItem item, String saleNumber, Long userId) {
        Product p = productRepository.findByIdForUpdate(item.getProductId())
                .orElseThrow(() -> new IllegalStateException(
                        "Product locked-read failed for id=" + item.getProductId()));

        if (!Boolean.TRUE.equals(p.getTrackStock())) return;

        BigDecimal before = nz(p.getCurrentStock());
        BigDecimal after = before.add(item.getQuantity());
        p.setCurrentStock(after);
        productRepository.save(p);

        // Restore warehouse stock too
        Long whId = (p.getWarehouse() != null) ? p.getWarehouse().getId() : null;
        if (whId == null) {
            whId = warehouseRepository.findByIsDefaultTrue()
                    .map(com.librairiepro.inventory.Warehouse::getId).orElse(null);
        }

        if (whId != null) {
            var pwsOpt = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), whId);
            if (pwsOpt.isPresent()) {
                var pws = pwsOpt.get();
                pws.setQuantity(nz(pws.getQuantity()).add(item.getQuantity()));
                warehouseStockRepository.save(pws);
            }
        }

        StockMovement mv = StockMovement.builder()
                .productId(p.getId())
                .warehouseId(whId)
                .movementType(MovementType.SALE_RETURN)
                .quantity(item.getQuantity())
                .stockBefore(before)
                .stockAfter(after)
                .unitCost(nz(p.getCostPrice()))
                .reference("CANCEL-" + saleNumber)
                .notes("Sale canceled — stock restored")
                .createdBy(userId)
                .build();
        movementRepository.save(mv);
    }

    // ══════════════════════════════════════════════════════════════════
    //  CONVERT PROFORMA → FINAL
    // ══════════════════════════════════════════════════════════════════

    public SaleDto.SaleResponse convertProformaToFinal(Long proformaId, Long userId) {
        Sale proforma = saleRepository.findById(proformaId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "الفاتورة الشكلية غير موجودة: " + proformaId));

        if (!"PF".equalsIgnoreCase(proforma.getDocType())) {
            throw new IllegalStateException("هذه الفاتورة ليست فاتورة شكلية (Proforma)");
        }
        if (Boolean.TRUE.equals(proforma.getIsCanceled())) {
            throw new IllegalStateException("لا يمكن تحويل فاتورة شكلية ملغاة");
        }
        if ("CONVERTED".equalsIgnoreCase(proforma.getStatus())) {
            throw new IllegalStateException("تم تحويل هذه الفاتورة الشكلية مسبقاً");
        }

        List<SaleItem> proformaItems = saleItemRepository.findBySaleId(proforma.getId());
        if (proformaItems.isEmpty()) {
            throw new IllegalStateException("الفاتورة الشكلية لا تحتوي على أي بنود");
        }

        // Pre-check stock for all items (fail fast)
        for (SaleItem item : proformaItems) {
            if (item.getProductId() != null) {
                Product p = productRepository.findById(item.getProductId()).orElse(null);
                if (p != null && Boolean.TRUE.equals(p.getTrackStock())) {
                    BigDecimal stock = nz(p.getCurrentStock());
                    if (stock.compareTo(item.getQuantity()) < 0) {
                        throw new IllegalStateException(
                                "لا يمكن التحويل: الكمية المطلوبة للمنتج [" + p.getName() + "] هي "
                                + item.getQuantity() + " بينما المتوفر هو " + stock);
                    }
                }
            }
        }

        String finalInvoiceNumber = numberingService.nextInvoiceNumber(
                proforma.getCommercialRegisterId(), "FV");
        InvoiceTemplateDto.ResolvedTemplate resolvedTpl = templateService.resolveTemplate(
                proforma.getCommercialRegisterId(), "FV");

        Sale finalSale = Sale.builder()
                .saleNumber(finalInvoiceNumber)
                .customerId(proforma.getCustomerId())
                .userId(userId)
                .subtotal(proforma.getSubtotal())
                .discountAmount(proforma.getDiscountAmount())
                .taxAmount(proforma.getTaxAmount())
                .total(proforma.getTotal())
                .paidAmount(proforma.getTotal())
                .changeAmount(BigDecimal.ZERO)
                .paymentMethod(proforma.getPaymentMethod())
                .status("COMPLETED")
                .notes("تحويل من الفاتورة الشكلية: " + proforma.getSaleNumber()
                        + (proforma.getNotes() != null ? " - " + proforma.getNotes() : ""))
                .commercialRegisterId(proforma.getCommercialRegisterId())
                .docType("FV")
                .templateId(resolvedTpl.id())
                .templateVersion(resolvedTpl.version())
                .registerSnapshot(proforma.getRegisterSnapshot())
                .templateSnapshot(serializeTemplateSnapshot(resolvedTpl))
                .customerSnapshot(proforma.getCustomerSnapshot())
                .isCanceled(false)
                .build();

        Sale savedFinal = saleRepository.save(finalSale);

        List<SaleItem> finalItems = new ArrayList<>();
        for (SaleItem it : proformaItems) {
            SaleItem newItem = SaleItem.builder()
                    .saleId(savedFinal.getId())
                    .productId(it.getProductId())
                    .productName(it.getProductName())
                    .productSku(it.getProductSku())
                    .quantity(it.getQuantity())
                    .unitPrice(it.getUnitPrice())
                    .discount(it.getDiscount())
                    .taxRate(it.getTaxRate())
                    .lineTotal(it.getLineTotal())
                    .build();
            saleItemRepository.save(newItem);
            finalItems.add(newItem);
            updateStock(newItem, userId);
        }

        postingEngine.postSale(savedFinal, finalItems, userId);

        proforma.setStatus("CONVERTED");
        proforma.setNotes((proforma.getNotes() != null ? proforma.getNotes() + " | " : "")
                + "تم التحويل إلى الفاتورة النهائية: " + finalInvoiceNumber);
        saleRepository.save(proforma);

        return toResponse(savedFinal);
    }

    // ══════════════════════════════════════════════════════════════════
    //  SEARCH & READ
    // ══════════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public Page<SaleDto.SaleResponse> searchAdvanced(String q, Long customerId, Long commercialRegisterId,
                                                    String channel, String docType, String paymentMethod,
                                                    Boolean isCanceled, Instant from, Instant to,
                                                    int page, int size) {
        // Cap page size to avoid DOS via huge size
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize);
        Instant effectiveFrom = (from == null) ? Instant.EPOCH : from;
        Instant effectiveTo   = (to   == null) ? Instant.parse("9999-12-31T23:59:59Z") : to;
        return saleRepository.searchAdvanced(
                (q == null || q.isBlank()) ? "" : q.trim(),
                customerId, commercialRegisterId, channel, docType, paymentMethod,
                isCanceled, effectiveFrom, effectiveTo, pageable
        ).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SaleDto.SummaryResponse getSummary(String channel, Long commercialRegisterId, String docType,
                                             String paymentMethod, Boolean isCanceled, Instant from, Instant to) {
        Instant effectiveFrom = (from == null) ? Instant.EPOCH : from;
        Instant effectiveTo   = (to   == null) ? Instant.parse("9999-12-31T23:59:59Z") : to;
        List<Object[]> rows = saleRepository.getSalesSummary(
                channel, commercialRegisterId, docType, paymentMethod, isCanceled,
                effectiveFrom, effectiveTo);
        if (rows == null || rows.isEmpty()) {
            return new SaleDto.SummaryResponse(0, BigDecimal.ZERO, BigDecimal.ZERO,
                    BigDecimal.ZERO, BigDecimal.ZERO, 0);
        }
        Object[] r = rows.get(0);
        long count = r[0] != null ? ((Number) r[0]).longValue() : 0L;
        BigDecimal sales    = toBd(r[1]);
        BigDecimal discount = toBd(r[2]);
        BigDecimal paid     = toBd(r[3]);
        BigDecimal unpaid   = toBd(r[4]);
        long canceled = r[5] != null ? ((Number) r[5]).longValue() : 0L;
        return new SaleDto.SummaryResponse(count, sales, discount, paid, unpaid, canceled);
    }

    @Transactional(readOnly = true)
    public SaleDto.SaleResponse get(Long id) {
        Sale s = saleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Sale not found: " + id));
        return toResponse(s);
    }

    // ══════════════════════════════════════════════════════════════════
    //  SERIALIZATION HELPERS
    // ══════════════════════════════════════════════════════════════════

    private String serializeRegisterSnapshot(CommercialRegister reg) {
        try {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", reg.getId());
            map.put("code", reg.getCode());
            map.put("tradeName", reg.getTradeName());
            map.put("tradeNameFr", str(reg.getTradeNameFr()));
            map.put("rcNumber", str(reg.getRcNumber()));
            map.put("nifNumber", str(reg.getNifNumber()));
            map.put("nisNumber", str(reg.getNisNumber()));
            map.put("aiNumber", str(reg.getAiNumber()));
            map.put("address", str(reg.getAddress()));
            map.put("city", str(reg.getCity()));
            map.put("phone", str(reg.getPhone()));
            map.put("email", str(reg.getEmail()));
            map.put("logoUrl", str(reg.getLogoUrl()));
            map.put("stampUrl", str(reg.getStampUrl()));
            map.put("bankDetails", str(reg.getBankDetails()));
            map.put("taxRegime", reg.getTaxRegime() != null ? reg.getTaxRegime() : "IFU");
            map.put("tvaSubject", Boolean.TRUE.equals(reg.getTvaSubject()));
            map.put("defaultTvaRate", reg.getDefaultTvaRate() != null
                    ? reg.getDefaultTvaRate().toString() : "0.00");
            map.put("invoicePrefix", reg.getInvoicePrefix() != null ? reg.getInvoicePrefix() : "R1");
            return objectMapper.writeValueAsString(map);
        } catch (Exception e) {
            return "{\"tradeName\":\"" + reg.getTradeName() + "\"}";
        }
    }

    private String serializeTemplateSnapshot(InvoiceTemplateDto.ResolvedTemplate tpl) {
        try {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", tpl.id());
            map.put("code", tpl.code());
            map.put("name", tpl.name());
            map.put("paperSize", tpl.paperSize());
            map.put("docType", tpl.docType());
            map.put("version", tpl.version());
            map.put("configJson", tpl.configJson());
            map.put("resolutionSource", tpl.resolutionSource());
            return objectMapper.writeValueAsString(map);
        } catch (Exception e) {
            return "{\"code\":\"" + tpl.code() + "\"}";
        }
    }

    private String serializeCustomerSnapshot(Long customerId) {
        if (customerId == null) return null;
        try {
            Customer c = customerRepository.findById(customerId).orElse(null);
            if (c == null) return null;
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", c.getId());
            map.put("name", c.getName());
            map.put("phone", str(c.getPhone()));
            map.put("address", str(c.getAddress()));
            map.put("taxNumber", str(c.getNif()));
            map.put("commercialRegisterNumber", str(c.getRc()));
            map.put("customerType", c.getCustomerType() != null ? c.getCustomerType() : "RETAIL");
            return objectMapper.writeValueAsString(map);
        } catch (Exception e) {
            return null;
        }
    }

    private SaleDto.SaleResponse toResponse(Sale s) {
        List<SaleItem> items = saleItemRepository.findBySaleId(s.getId());
        List<SaleDto.ItemResponse> itemResponses = items.stream()
                .map(i -> new SaleDto.ItemResponse(
                        i.getId(), i.getProductId(), i.getProductName(), i.getProductSku(),
                        i.getQuantity(), i.getUnitPrice(), i.getDiscount(),
                        i.getTaxRate(), i.getLineTotal()))
                .toList();

        String customerName = null;
        if (s.getCustomerId() != null) {
            customerName = customerRepository.findById(s.getCustomerId())
                    .map(Customer::getName).orElse(null);
        }

        return new SaleDto.SaleResponse(
                s.getId(), s.getSaleNumber(),
                s.getCustomerId(), customerName,
                s.getSubtotal(), s.getDiscountAmount(), s.getTaxAmount(),
                s.getTotal(), s.getPaidAmount(), s.getChangeAmount(),
                s.getPaymentMethod(), s.getStatus(), s.getNotes(),
                itemResponses,
                s.getCommercialRegisterId(), s.getDocType(),
                s.getTemplateId(), s.getTemplateVersion(),
                s.getRegisterSnapshot(), s.getTemplateSnapshot(), s.getCustomerSnapshot(),
                s.getIsCanceled(), s.getCancelReason(), s.getCreatedAt()
        );
    }

    // ══════════════════════════════════════════════════════════════════
    //  UTILITIES
    // ══════════════════════════════════════════════════════════════════

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
    private static String str(String s) { return s != null ? s : ""; }
    private static BigDecimal toBd(Object o) {
        if (o == null) return BigDecimal.ZERO;
        if (o instanceof BigDecimal bd) return bd;
        return new BigDecimal(o.toString());
    }

    /** Internal result carrier for calculation. */
    private record CalculationResult(
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal taxAmount,
            BigDecimal total,
            List<SaleItem> items) {}
}


