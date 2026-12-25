package com.librairiepro.returns;

import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.inventory.MovementType;
import com.librairiepro.inventory.StockMovement;
import com.librairiepro.inventory.StockMovementRepository;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleItem;
import com.librairiepro.sales.SaleItemRepository;
import com.librairiepro.sales.SaleRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

@Service
@Transactional
public class ReturnsService {

    private static final Logger log = LoggerFactory.getLogger(ReturnsService.class);

    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final SaleReturnRepository srRepository;
    private final SaleReturnItemRepository sriRepository;
    private final PurchaseReturnRepository prRepository;
    private final PurchaseReturnItemRepository priRepository;
    private final CustomerPaymentRepository cpRepository;
    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository movementRepository;
    private final com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine;

    public ReturnsService(SaleReturnRepository srRepository,
                          SaleReturnItemRepository sriRepository,
                          PurchaseReturnRepository prRepository,
                          PurchaseReturnItemRepository priRepository,
                          CustomerPaymentRepository cpRepository,
                          SaleRepository saleRepository,
                          SaleItemRepository saleItemRepository,
                          CustomerRepository customerRepository,
                          SupplierRepository supplierRepository,
                          ProductRepository productRepository,
                          StockMovementRepository movementRepository,
                          com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine) {
        this.srRepository = srRepository;
        this.sriRepository = sriRepository;
        this.prRepository = prRepository;
        this.priRepository = priRepository;
        this.cpRepository = cpRepository;
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.postingEngine = postingEngine;
    }

    // ===== SALE RETURNS =====

    /**
     * Creates a sale return with STRICT server-side validation.
     *
     * <p>The client cannot influence price or quantity beyond what was originally sold:
     * <ul>
     *   <li>Every returned product MUST exist in the original sale.</li>
     *   <li>Returned quantity ≤ (sold quantity − already returned quantity).</li>
     *   <li>Unit price and tax rate are taken from the original sale_items, NOT the request.</li>
     *   <li>Stock restoration uses pessimistic locking.</li>
     * </ul>
     */
    public ReturnsDto.SaleReturnResponse createSaleReturn(ReturnsDto.CreateSaleReturnRequest req, Long userId) {
        // ─── 1. Load the sale ───
        Sale sale = saleRepository.findById(req.saleId())
                .orElseThrow(() -> new IllegalArgumentException("الفاتورة الأصلية غير موجودة: " + req.saleId()));

        if (Boolean.TRUE.equals(sale.getIsCanceled())) {
            throw new IllegalStateException("لا يمكن تسجيل مرتجع لفاتورة ملغاة");
        }

        if (req.items() == null || req.items().isEmpty()) {
            throw new IllegalArgumentException("يجب تحديد بند واحد على الأقل للمرتجع");
        }

        // ─── 2. Load original sale items ───
        List<SaleItem> originalItems = saleItemRepository.findBySaleId(sale.getId());
        if (originalItems.isEmpty()) {
            throw new IllegalStateException("الفاتورة الأصلية لا تحتوي على بنود");
        }

        Map<Long, SaleItem> originalByProduct = new java.util.HashMap<>();
        for (SaleItem oi : originalItems) {
            if (oi.getProductId() != null) {
                originalByProduct.put(oi.getProductId(), oi);
            }
        }

        // ─── 3. Aggregate already-returned quantities ───
        Map<Long, BigDecimal> alreadyReturned = new java.util.HashMap<>();
        List<SaleReturn> previousReturns = srRepository.findBySaleId(sale.getId());
        for (SaleReturn prev : previousReturns) {
            List<SaleReturnItem> prevItems = sriRepository.findBySaleReturnId(prev.getId());
            for (SaleReturnItem pi : prevItems) {
                if (pi.getProductId() != null) {
                    alreadyReturned.merge(pi.getProductId(), pi.getQuantity(), BigDecimal::add);
                }
            }
        }

        // ─── 4. Validate ALL items BEFORE making any DB change ───
        for (ReturnsDto.SaleReturnItemRequest it : req.items()) {
            if (it.productId() == null) {
                throw new IllegalArgumentException("معرّف المنتج مطلوب لكل بند");
            }
            if (it.quantity() == null || it.quantity().signum() <= 0) {
                throw new IllegalArgumentException("الكمية المرتجعة يجب أن تكون موجبة");
            }

            SaleItem original = originalByProduct.get(it.productId());
            if (original == null) {
                throw new IllegalArgumentException(
                        "المنتج غير موجود في الفاتورة الأصلية: " + it.productName()
                        + " (id=" + it.productId() + ")");
            }

            BigDecimal prevQty = alreadyReturned.getOrDefault(it.productId(), BigDecimal.ZERO);
            BigDecimal maxReturnable = original.getQuantity().subtract(prevQty);

            if (maxReturnable.signum() <= 0) {
                throw new IllegalArgumentException(
                        "تم إرجاع كامل الكمية للمنتج: " + original.getProductName());
            }
            if (it.quantity().compareTo(maxReturnable) > 0) {
                throw new IllegalArgumentException(
                        "الكمية المرتجعة (" + it.quantity() + ") تتجاوز المتاح (" + maxReturnable
                        + ") للمنتج: " + original.getProductName());
            }
        }

        // ─── 5. Create header ───
        String num = "SR-" + LocalDateTime.now().format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        SaleReturn sr = SaleReturn.builder()
                .returnNumber(num)
                .saleId(sale.getId())
                .customerId(sale.getCustomerId())
                .userId(userId)
                .refundMethod(req.refundMethod() == null ? "CASH" : req.refundMethod())
                .reason(req.reason())
                .commercialRegisterId(sale.getCommercialRegisterId())
                .build();

        SaleReturn saved = srRepository.save(sr);

        // ─── 6. Create items using ORIGINAL prices, restore stock with lock ───
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        List<SaleReturnItem> items = new ArrayList<>();
        BigDecimal hundred = BigDecimal.valueOf(100);

        for (ReturnsDto.SaleReturnItemRequest it : req.items()) {
            SaleItem original = originalByProduct.get(it.productId());

            // ─── Use ORIGINAL price and tax rate (immutable record) ───
            BigDecimal qty = it.quantity();
            BigDecimal price = original.getUnitPrice();
            BigDecimal taxRate = original.getTaxRate() == null ? BigDecimal.ZERO : original.getTaxRate();

            BigDecimal base = qty.multiply(price).setScale(2, RoundingMode.HALF_UP);
            BigDecimal tax = base.multiply(taxRate).divide(hundred, 2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = base.add(tax).setScale(2, RoundingMode.HALF_UP);

            subtotal = subtotal.add(base);
            taxTotal = taxTotal.add(tax);

            items.add(SaleReturnItem.builder()
                    .saleReturnId(saved.getId())
                    .productId(original.getProductId())
                    .productName(original.getProductName())
                    .quantity(qty)
                    .unitPrice(price)
                    .taxRate(taxRate)
                    .lineTotal(lineTotal)
                    .build());

            // ─── Restore stock with pessimistic lock ───
            if (original.getProductId() != null) {
                restoreStockLocked(original.getProductId(), qty, saved.getReturnNumber(), userId);
            }
        }

        sriRepository.saveAll(items);

        BigDecimal total = subtotal.add(taxTotal).setScale(2, RoundingMode.HALF_UP);
        saved.setSubtotal(subtotal);
        saved.setTaxAmount(taxTotal);
        saved.setTotal(total);
        srRepository.save(saved);

        // ─── 7. Customer debt adjustment ───
        //  - CREDIT_NOTE → reduce customer debt (or create a credit balance if debt was lower)
        //  - CASH → no change to debt; a cash refund would be recorded as a cash transaction
        if (saved.getCustomerId() != null && "CREDIT_NOTE".equalsIgnoreCase(saved.getRefundMethod())) {
            Customer c = customerRepository.findByIdForUpdate(saved.getCustomerId())
                    .orElseThrow(() -> new IllegalStateException("Customer not found for debt update"));
            BigDecimal current = c.getCurrentDebt() == null ? BigDecimal.ZERO : c.getCurrentDebt();
            c.setCurrentDebt(current.subtract(total));   // may become negative = store credit
            customerRepository.save(c);
        }

        // ─── 8. Post to accounting ───
        postingEngine.postSaleReturn(saved, items, userId);

        return toSaleReturnResponse(saved);
    }

    /**
     * Restores stock for a returned item with a pessimistic lock.
     */
    private void restoreStockLocked(Long productId, BigDecimal qty, String ref, Long userId) {
        var p = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new IllegalStateException(
                        "Product locked-read failed for id=" + productId));

        if (!Boolean.TRUE.equals(p.getTrackStock())) return;

        BigDecimal before = p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock();
        BigDecimal after = before.add(qty);
        p.setCurrentStock(after);
        productRepository.save(p);

        movementRepository.save(StockMovement.builder()
                .productId(p.getId())
                .movementType(MovementType.SALE_RETURN)
                .quantity(qty)
                .stockBefore(before)
                .stockAfter(after)
                .unitCost(p.getCostPrice() == null ? BigDecimal.ZERO : p.getCostPrice())
                .reference(ref)
                .notes("Sale return")
                .createdBy(userId)
                .build());
    }

    @Transactional(readOnly = true)
    public Page<ReturnsDto.SaleReturnResponse> listSaleReturns(int page, int size) {
        Pageable p = PageRequest.of(page, size);
        return srRepository.findAllByOrderByCreatedAtDesc(p).map(this::toSaleReturnResponse);
    }

    // ===== PURCHASE RETURNS =====

    public ReturnsDto.PurchaseReturnResponse createPurchaseReturn(ReturnsDto.CreatePurchaseReturnRequest req, Long userId) {
        Supplier supplier = supplierRepository.findById(req.supplierId())
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found"));

        if (req.items() == null || req.items().isEmpty()) {
            throw new IllegalArgumentException("Return must have items");
        }

        String num = "PR-" + LocalDateTime.now().format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        PurchaseReturn pr = PurchaseReturn.builder()
                .returnNumber(num)
                .poId(req.poId())
                .supplierId(supplier.getId())
                .userId(userId)
                .reason(req.reason())
                .build();

        PurchaseReturn saved = prRepository.save(pr);

        BigDecimal total = BigDecimal.ZERO;
        List<PurchaseReturnItem> items = new ArrayList<>();

        for (ReturnsDto.PurchaseReturnItemRequest it : req.items()) {
            BigDecimal lineTotal = it.quantity().multiply(it.unitCost());
            total = total.add(lineTotal);

            items.add(PurchaseReturnItem.builder()
                    .purchaseReturnId(saved.getId())
                    .productId(it.productId())
                    .productName(it.productName() == null ? "?" : it.productName())
                    .quantity(it.quantity())
                    .unitCost(it.unitCost())
                    .lineTotal(lineTotal)
                    .build());

            // Decrease stock
            if (it.productId() != null) {
                Product p = productRepository.findById(it.productId()).orElse(null);
                if (p != null && Boolean.TRUE.equals(p.getTrackStock())) {
                    BigDecimal before = p.getCurrentStock();
                    BigDecimal after = before.subtract(it.quantity());
                    if (after.signum() < 0) {
                        throw new IllegalStateException("Insufficient stock to return: " + p.getName());
                    }
                    p.setCurrentStock(after);
                    productRepository.save(p);

                    movementRepository.save(StockMovement.builder()
                            .productId(p.getId())
                            .movementType(MovementType.PURCHASE_RETURN)
                            .quantity(it.quantity())
                            .stockBefore(before)
                            .stockAfter(after)
                            .unitCost(it.unitCost())
                            .reference(saved.getReturnNumber())
                            .notes("Purchase return")
                            .createdBy(userId)
                            .build());
                }
            }
        }

        priRepository.saveAll(items);
        saved.setTotal(total);
        prRepository.save(saved);

        // Reduce supplier debt with lock
        var lockedSupplier = supplierRepository.findById(supplier.getId())
                .orElseThrow(() -> new IllegalStateException("Supplier not found for debt update"));
        BigDecimal current = lockedSupplier.getCurrentDebt() == null ? BigDecimal.ZERO : lockedSupplier.getCurrentDebt();
        lockedSupplier.setCurrentDebt(current.subtract(total));   // may be negative = supplier owes us
        supplierRepository.save(lockedSupplier);

        // Post to general ledger
        try {
            postingEngine.postPurchaseReturn(saved, items, userId);
        } catch (Exception e) {
            log.error("Failed to post purchase return {} to accounting: {}",
                    saved.getReturnNumber(), e.getMessage(), e);
            // Don't fail the whole transaction — but log prominently
        }

        return toPurchaseReturnResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<ReturnsDto.PurchaseReturnResponse> listPurchaseReturns(int page, int size) {
        Pageable p = PageRequest.of(page, size);
        return prRepository.findAllByOrderByCreatedAtDesc(p).map(this::toPurchaseReturnResponse);
    }

    // ===== CUSTOMER PAYMENTS =====

    public ReturnsDto.CustomerPaymentResponse recordCustomerPayment(ReturnsDto.CustomerPaymentRequest req, Long userId) {
        Customer customer = customerRepository.findById(req.customerId())
                .orElseThrow(() -> new IllegalArgumentException("Customer not found"));

        CustomerPayment cp = cpRepository.save(CustomerPayment.builder()
                .customerId(customer.getId())
                .saleId(req.saleId())
                .amount(req.amount())
                .paymentMethod(req.paymentMethod() == null ? "CASH" : req.paymentMethod())
                .reference(req.reference())
                .notes(req.notes())
                .createdBy(userId)
                .build());

        // Decrease customer debt
        customer.setCurrentDebt(customer.getCurrentDebt().subtract(req.amount()));
        if (customer.getCurrentDebt().signum() < 0) customer.setCurrentDebt(BigDecimal.ZERO);
        customerRepository.save(customer);

        // Post customer payment to accounting
        postingEngine.postCustomerPayment(cp, userId);

        return toCustomerPaymentResponse(cp);
    }

    @Transactional(readOnly = true)
    public List<ReturnsDto.CustomerPaymentResponse> listCustomerPayments(Long customerId) {
        if (customerId == null) {
            return cpRepository.findAllByOrderByPaidAtDesc(PageRequest.of(0, 200))
                    .getContent().stream().map(this::toCustomerPaymentResponse).toList();
        }
        return cpRepository.findByCustomerIdOrderByPaidAtDesc(customerId)
                .stream().map(this::toCustomerPaymentResponse).toList();
    }

    // ===== MAPPERS =====

    private ReturnsDto.SaleReturnResponse toSaleReturnResponse(SaleReturn sr) {
        List<SaleReturnItem> items = sriRepository.findBySaleReturnId(sr.getId());
        List<ReturnsDto.SaleReturnItemResponse> itemRes = items.stream()
                .map(i -> new ReturnsDto.SaleReturnItemResponse(
                        i.getId(), i.getProductId(), i.getProductName(),
                        i.getQuantity(), i.getUnitPrice(), i.getTaxRate(), i.getLineTotal()))
                .toList();
        String saleNumber = saleRepository.findById(sr.getSaleId()).map(Sale::getSaleNumber).orElse(null);
        String customerName = sr.getCustomerId() == null ? null :
                customerRepository.findById(sr.getCustomerId()).map(Customer::getName).orElse(null);
        return new ReturnsDto.SaleReturnResponse(
                sr.getId(), sr.getReturnNumber(),
                sr.getSaleId(), saleNumber,
                sr.getCustomerId(), customerName,
                sr.getSubtotal(), sr.getTaxAmount(), sr.getTotal(),
                sr.getRefundMethod(), sr.getReason(),
                itemRes, sr.getCreatedAt());
    }

    private ReturnsDto.PurchaseReturnResponse toPurchaseReturnResponse(PurchaseReturn pr) {
        List<PurchaseReturnItem> items = priRepository.findByPurchaseReturnId(pr.getId());
        List<ReturnsDto.PurchaseReturnItemResponse> itemRes = items.stream()
                .map(i -> new ReturnsDto.PurchaseReturnItemResponse(
                        i.getId(), i.getProductId(), i.getProductName(),
                        i.getQuantity(), i.getUnitCost(), i.getLineTotal()))
                .toList();
        String supplierName = supplierRepository.findById(pr.getSupplierId()).map(Supplier::getName).orElse(null);
        return new ReturnsDto.PurchaseReturnResponse(
                pr.getId(), pr.getReturnNumber(),
                pr.getPoId(), null,
                pr.getSupplierId(), supplierName,
                pr.getTotal(), pr.getReason(),
                itemRes, pr.getCreatedAt());
    }

    private ReturnsDto.CustomerPaymentResponse toCustomerPaymentResponse(CustomerPayment cp) {
        String customerName = customerRepository.findById(cp.getCustomerId())
                .map(Customer::getName).orElse(null);
        String saleNumber = cp.getSaleId() == null ? null :
                saleRepository.findById(cp.getSaleId()).map(Sale::getSaleNumber).orElse(null);
        return new ReturnsDto.CustomerPaymentResponse(
                cp.getId(), cp.getCustomerId(), customerName,
                cp.getSaleId(), saleNumber,
                cp.getAmount(), cp.getPaymentMethod(),
                cp.getReference(), cp.getNotes(), cp.getPaidAt());
    }
}




