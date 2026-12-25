package com.librairiepro.purchases;

import com.librairiepro.inventory.MovementType;
import com.librairiepro.inventory.StockMovement;
import com.librairiepro.inventory.StockMovementRepository;
import com.librairiepro.inventory.ProductWarehouseStock;
import com.librairiepro.inventory.ProductWarehouseStockRepository;
import com.librairiepro.inventory.Warehouse;
import com.librairiepro.inventory.WarehouseRepository;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class PurchaseService {

    private static final Logger log = LoggerFactory.getLogger(PurchaseService.class);

    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final PurchaseOrderRepository poRepository;
    private final PurchaseOrderLineRepository lineRepository;
    private final SupplierPaymentRepository paymentRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final StockMovementRepository movementRepository;
    private final ProductWarehouseStockRepository warehouseStockRepository;
    private final WarehouseRepository warehouseRepository;
    private final com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine;

    public PurchaseService(PurchaseOrderRepository poRepository,
                           PurchaseOrderLineRepository lineRepository,
                           SupplierPaymentRepository paymentRepository,
                           ProductRepository productRepository,
                           SupplierRepository supplierRepository,
                           StockMovementRepository movementRepository,
                           ProductWarehouseStockRepository warehouseStockRepository,
                           WarehouseRepository warehouseRepository,
                           com.librairiepro.accounting.service.CentralizedPostingEngine postingEngine) {
        this.poRepository = poRepository;
        this.lineRepository = lineRepository;
        this.paymentRepository = paymentRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.movementRepository = movementRepository;
        this.warehouseStockRepository = warehouseStockRepository;
        this.warehouseRepository = warehouseRepository;
        this.postingEngine = postingEngine;
    }

    public PurchaseDto.Response create(PurchaseDto.CreateRequest req, Long userId) {
        if (req.lines() == null || req.lines().isEmpty()) {
            throw new IllegalArgumentException("Purchase order must have at least one line");
        }
        Supplier supplier = supplierRepository.findById(req.supplierId())
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + req.supplierId()));

        String number = "PO-" + LocalDateTime.now().format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        PurchaseOrder po = PurchaseOrder.builder()
                .orderNumber(number)
                .supplierId(supplier.getId())
                .userId(userId)
                .status("DRAFT")
                .orderDate(req.orderDate() == null ? java.time.LocalDate.now() : req.orderDate())
                .expectedDate(req.expectedDate())
                .discountAmount(nz(req.discountAmount()))
                .notes(req.notes())
                .build();

        PurchaseOrder saved = poRepository.save(po);

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        List<PurchaseOrderLine> lines = new ArrayList<>();

        for (PurchaseDto.LineRequest lr : req.lines()) {
            BigDecimal qty = lr.quantityOrdered();
            BigDecimal cost = lr.unitCost();
            BigDecimal disc = nz(lr.discount());
            BigDecimal taxRate = nz(lr.taxRate());

            BigDecimal base = qty.multiply(cost).subtract(disc);
            BigDecimal tax = base.multiply(taxRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal lineTotal = base.add(tax);

            subtotal = subtotal.add(base);
            taxTotal = taxTotal.add(tax);

            PurchaseOrderLine line = PurchaseOrderLine.builder()
                    .purchaseOrderId(saved.getId())
                    .productId(lr.productId())
                    .productName(lr.productName() == null ? "?" : lr.productName())
                    .productSku(lr.productSku())
                    .quantityOrdered(qty)
                    .quantityReceived(BigDecimal.ZERO)
                    .unitCost(cost)
                    .discount(disc)
                    .taxRate(taxRate)
                    .lineTotal(lineTotal)
                    .build();
            lines.add(line);
        }

        lineRepository.saveAll(lines);

        BigDecimal discount = nz(req.discountAmount());
        BigDecimal total = subtotal.add(taxTotal).subtract(discount);

        saved.setSubtotal(subtotal);
        saved.setTaxAmount(taxTotal);
        saved.setTotal(total);
        saved.setPaidAmount(BigDecimal.ZERO);
        poRepository.save(saved);

        return toResponse(saved);
    }

    public PurchaseDto.Response receive(Long id, PurchaseDto.ReceiveRequest req, Long userId) {
        PurchaseOrder po = find(id);
        if ("RECEIVED".equals(po.getStatus())) {
            throw new IllegalStateException("Order already received");
        }

        List<PurchaseOrderLine> lines = lineRepository.findByPurchaseOrderId(id);

        for (PurchaseDto.ReceiveLineRequest rl : req.lines()) {
            PurchaseOrderLine line = lines.stream()
                    .filter(l -> l.getId().equals(rl.lineId()))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Line not found: " + rl.lineId()));

            BigDecimal newReceived = line.getQuantityReceived().add(rl.quantityReceived());
            if (newReceived.compareTo(line.getQuantityOrdered()) > 0) {
                throw new IllegalArgumentException("Received quantity exceeds ordered for: " + line.getProductName());
            }
            line.setQuantityReceived(newReceived);
            lineRepository.save(line);

            // Increase stock + log movement
            if (line.getProductId() != null && rl.quantityReceived().signum() > 0) {
                Product p = productRepository.findById(line.getProductId()).orElse(null);
                if (p != null && Boolean.TRUE.equals(p.getTrackStock())) {
                    BigDecimal before = p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock();
                    BigDecimal after = before.add(rl.quantityReceived());

                    // Update warehouse stock for product's warehouse or default warehouse
                    Long whId = (p.getWarehouse() != null) ? p.getWarehouse().getId() :
                            warehouseRepository.findByIsDefaultTrue().map(Warehouse::getId).orElse(1L);
                    var pwsOpt = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), whId);
                    ProductWarehouseStock pws = pwsOpt.orElseGet(() -> ProductWarehouseStock.builder()
                            .productId(p.getId())
                            .warehouseId(whId)
                            .quantity(BigDecimal.ZERO)
                            .minStock(p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock())
                            .build());
                    pws.setQuantity(pws.getQuantity().add(rl.quantityReceived()));
                    warehouseStockRepository.save(pws);

                    // Re-calculate total product stock across all warehouses
                    BigDecimal totalStock = warehouseStockRepository.sumQuantityByProductId(p.getId());
                    p.setCurrentStock(totalStock != null ? totalStock : after);

                    // WAC (Weighted Average Cost) — the correct Algerian accounting method
                    // for inventory valuation. Sales do NOT change WAC; only receipts do.
                    //
                    //   newWAC = (qtyBefore × costBefore + qtyReceived × costReceived)
                    //            ÷ (qtyBefore + qtyReceived)
                    //
                    // `before` is the quantity BEFORE this specific receipt line.
                    if (line.getUnitCost() != null && line.getUnitCost().signum() > 0) {
                        BigDecimal qtyBefore = before;
                        BigDecimal costBefore = nz(p.getCostPrice());
                        BigDecimal qtyRecv = rl.quantityReceived();
                        BigDecimal costRecv = line.getUnitCost();

                        BigDecimal newWac;
                        if (qtyBefore.signum() <= 0) {
                            // No existing stock → WAC = purchase price
                            newWac = costRecv;
                        } else {
                            BigDecimal oldValue = qtyBefore.multiply(costBefore);
                            BigDecimal newValue = qtyRecv.multiply(costRecv);
                            BigDecimal totalQty = qtyBefore.add(qtyRecv);
                            newWac = oldValue.add(newValue)
                                    .divide(totalQty, 4, java.math.RoundingMode.HALF_UP);
                        }
                        p.setCostPrice(newWac.setScale(2, java.math.RoundingMode.HALF_UP));
                        log.info("WAC updated for '{}': {} → {} (qtyBefore={}, qtyRecv={}, costRecv={})",
                                p.getName(), costBefore, p.getCostPrice(), qtyBefore, qtyRecv, costRecv);
                    }
                    productRepository.save(p);

                    StockMovement mv = StockMovement.builder()
                            .productId(p.getId())
                            .movementType(MovementType.PURCHASE)
                            .quantity(rl.quantityReceived())
                            .stockBefore(before)
                            .stockAfter(p.getCurrentStock())
                            .unitCost(line.getUnitCost())
                            .reference(po.getOrderNumber())
                            .notes("Purchase receipt")
                            .createdBy(userId)
                            .build();
                    movementRepository.save(mv);
                }
            }
        }

        // Check if all lines fully received
        boolean allReceived = lines.stream()
                .allMatch(l -> l.getQuantityReceived().compareTo(l.getQuantityOrdered()) >= 0);

        if (allReceived) {
            po.setStatus("RECEIVED");
            po.setReceivedDate(Instant.now());

            // Increase supplier debt by purchase total
            Supplier supplier = supplierRepository.findById(po.getSupplierId()).orElse(null);
            if (supplier != null) {
                supplier.setCurrentDebt(supplier.getCurrentDebt().add(po.getTotal()));
                supplierRepository.save(supplier);
            }
        } else {
            po.setStatus("PARTIAL");
        }

        // Payment
        BigDecimal paid = nz(req.paidAmount());
        if (paid.signum() > 0) {
            po.setPaidAmount(po.getPaidAmount().add(paid));
            recordSupplierPayment(po.getSupplierId(), po.getId(), paid,
                    req.paymentMethod(), null, "Payment on receipt", userId);
        }

        poRepository.save(po);

        // Post purchase receipt to accounting — on EVERY receive (partial or full).
        // Only the lines received in THIS call are posted to avoid double-counting.
        java.util.List<PurchaseOrderLine> receivedInThisCall = new java.util.ArrayList<>();
        for (PurchaseDto.ReceiveLineRequest rl : req.lines()) {
            if (rl.quantityReceived() != null && rl.quantityReceived().signum() > 0) {
                lines.stream()
                        .filter(l -> l.getId().equals(rl.lineId()))
                        .findFirst()
                        .ifPresent(receivedInThisCall::add);
            }
        }

        if (!receivedInThisCall.isEmpty()) {
            // Build a temporary PO with only the newly-received totals for posting
            java.math.BigDecimal receivedSubtotal = java.math.BigDecimal.ZERO;
            java.math.BigDecimal receivedTax = java.math.BigDecimal.ZERO;
            for (PurchaseOrderLine l : receivedInThisCall) {
                java.math.BigDecimal base = l.getUnitCost().multiply(
                        req.lines().stream().filter(x -> x.lineId().equals(l.getId()))
                                .findFirst().map(PurchaseDto.ReceiveLineRequest::quantityReceived)
                                .orElse(java.math.BigDecimal.ZERO));
                receivedSubtotal = receivedSubtotal.add(base);
                if (l.getTaxRate() != null && l.getTaxRate().signum() > 0) {
                    receivedTax = receivedTax.add(base.multiply(l.getTaxRate())
                            .divide(java.math.BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP));
                }
            }

            // Post using a clone to avoid changing original values
            PurchaseOrder postClone = PurchaseOrder.builder()
                    .id(po.getId())
                    .orderNumber(po.getOrderNumber())
                    .supplierId(po.getSupplierId())
                    .orderDate(po.getOrderDate())
                    .commercialRegisterId(po.getCommercialRegisterId())
                    .subtotal(receivedSubtotal)
                    .taxAmount(receivedTax)
                    .total(receivedSubtotal.add(receivedTax))
                    .paidAmount(java.math.BigDecimal.ZERO)
                    .accountingPosted(false)
                    .build();

            postingEngine.postPurchaseReceipt(postClone, receivedInThisCall, paid, userId);
        }

        return toResponse(po);
    }

    public PurchaseDto.PaymentResponse recordPayment(PurchaseDto.PaymentRequest req, Long userId) {
        Supplier supplier = supplierRepository.findById(req.supplierId())
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + req.supplierId()));

        java.math.BigDecimal amount = req.amount();
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("المبلغ يجب أن يكون موجباً");
        }

        // ─── 1. Prevent overpayment ───
        java.math.BigDecimal currentDebt = supplier.getCurrentDebt() == null
                ? java.math.BigDecimal.ZERO : supplier.getCurrentDebt();

        if (amount.compareTo(currentDebt) > 0) {
            throw new IllegalStateException(
                    "المبلغ المدفوع (" + amount + ") يتجاوز دين المورد الحالي (" + currentDebt + ")");
        }

        // ─── 2. If PO specified, also validate ───
        if (req.poId() != null) {
            PurchaseOrder po = find(req.poId());
            java.math.BigDecimal poBalance = po.getTotal().subtract(po.getPaidAmount());
            if (amount.compareTo(poBalance) > 0) {
                throw new IllegalStateException(
                        "المبلغ المدفوع (" + amount + ") يتجاوز المتبقي على الفاتورة (" + poBalance + ")");
            }
            po.setPaidAmount(po.getPaidAmount().add(amount));
            poRepository.save(po);
        }

        SupplierPayment payment = recordSupplierPayment(
                supplier.getId(), req.poId(), amount,
                req.paymentMethod(), req.reference(), req.notes(), userId);

        return toPaymentResponse(payment);
    }

    private SupplierPayment recordSupplierPayment(Long supplierId, Long poId, BigDecimal amount,
                                                    String method, String reference, String notes,
                                                    Long userId) {
        Supplier supplier = supplierRepository.findById(supplierId).orElse(null);
        if (supplier != null) {
            supplier.setCurrentDebt(supplier.getCurrentDebt().subtract(amount));
            supplierRepository.save(supplier);
        }

        SupplierPayment sp = paymentRepository.save(SupplierPayment.builder()
                .supplierId(supplierId)
                .poId(poId)
                .amount(amount)
                .paymentMethod(method == null ? "CASH" : method)
                .reference(reference)
                .notes(notes)
                .createdBy(userId)
                .build());

        // Post supplier payment to accounting
        postingEngine.postSupplierPayment(sp, userId);

        return sp;
    }

    public void cancel(Long id) {
        PurchaseOrder po = find(id);
        if ("RECEIVED".equals(po.getStatus())) {
            throw new IllegalStateException("Cannot cancel a received order");
        }
        po.setStatus("CANCELLED");
        poRepository.save(po);
    }

    public void delete(Long id) {
        PurchaseOrder po = find(id);
        if ("RECEIVED".equals(po.getStatus()) || "PARTIAL".equals(po.getStatus())) {
            throw new IllegalStateException("Cannot delete received/partial order");
        }
        lineRepository.deleteByPurchaseOrderId(id);
        poRepository.delete(po);
    }

    @Transactional(readOnly = true)
    public Page<PurchaseDto.Response> search(String q, Long supplierId, String status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return poRepository.search(
                (q == null || q.isBlank()) ? "" : q.trim(),
                supplierId,
                (status == null || status.isBlank()) ? "" : status,
                pageable
        ).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public PurchaseDto.Response get(Long id) {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public List<PurchaseDto.PaymentResponse> listPayments(Long supplierId) {
        List<SupplierPayment> payments = (supplierId == null)
                ? paymentRepository.findAllByOrderByPaidAtDesc(PageRequest.of(0, 200)).getContent()
                : paymentRepository.findBySupplierIdOrderByPaidAtDesc(supplierId);
        return payments.stream().map(this::toPaymentResponse).toList();
    }

    // helpers

    private PurchaseOrder find(Long id) {
        return poRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Purchase order not found: " + id));
    }
    private BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    private PurchaseDto.Response toResponse(PurchaseOrder po) {
        List<PurchaseOrderLine> lines = lineRepository.findByPurchaseOrderId(po.getId());
        List<PurchaseDto.LineResponse> lineResponses = lines.stream()
                .map(l -> new PurchaseDto.LineResponse(
                        l.getId(), l.getProductId(), l.getProductName(), l.getProductSku(),
                        l.getQuantityOrdered(), l.getQuantityReceived(),
                        l.getUnitCost(), l.getDiscount(), l.getTaxRate(), l.getLineTotal()))
                .toList();

        String supplierName = supplierRepository.findById(po.getSupplierId())
                .map(Supplier::getName).orElse(null);

        BigDecimal balance = po.getTotal().subtract(po.getPaidAmount());

        return new PurchaseDto.Response(
                po.getId(), po.getOrderNumber(),
                po.getSupplierId(), supplierName,
                po.getStatus(),
                po.getOrderDate(), po.getExpectedDate(), po.getReceivedDate(),
                po.getSubtotal(), po.getDiscountAmount(), po.getTaxAmount(),
                po.getTotal(), po.getPaidAmount(), balance,
                po.getNotes(),
                lineResponses,
                po.getCreatedAt(), po.getUpdatedAt()
        );
    }

    private PurchaseDto.PaymentResponse toPaymentResponse(SupplierPayment sp) {
        String supplierName = supplierRepository.findById(sp.getSupplierId())
                .map(Supplier::getName).orElse(null);
        String poNumber = null;
        if (sp.getPoId() != null) {
            poNumber = poRepository.findById(sp.getPoId()).map(PurchaseOrder::getOrderNumber).orElse(null);
        }
        return new PurchaseDto.PaymentResponse(
                sp.getId(), sp.getSupplierId(), supplierName,
                sp.getPoId(), poNumber,
                sp.getAmount(), sp.getPaymentMethod(),
                sp.getReference(), sp.getNotes(), sp.getPaidAt()
        );
    }
}


