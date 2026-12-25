package com.librairiepro.inventory;

import com.librairiepro.export.XlsxGenerator;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class InventoryService {

    private final ProductRepository productRepository;
    private final StockMovementRepository movementRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductWarehouseStockRepository warehouseStockRepository;

    public InventoryService(ProductRepository productRepository,
                            StockMovementRepository movementRepository,
                            WarehouseRepository warehouseRepository,
                            ProductWarehouseStockRepository warehouseStockRepository) {
        this.productRepository = productRepository;
        this.movementRepository = movementRepository;
        this.warehouseRepository = warehouseRepository;
        this.warehouseStockRepository = warehouseStockRepository;
    }

    /** Set absolute quantity for a specific warehouse */
    public InventoryDto.MovementResponse adjustTo(InventoryDto.AdjustRequest req, Long userId) {
        Product p = findProduct(req.productId());
        Long targetWarehouseId = resolveWarehouseId(req.warehouseId(), p);
        Warehouse wh = warehouseRepository.findById(targetWarehouseId).orElse(null);

        ProductWarehouseStock pws = warehouseStockRepository
                .findByProductIdAndWarehouseId(p.getId(), targetWarehouseId)
                .orElseGet(() -> ProductWarehouseStock.builder()
                        .productId(p.getId())
                        .warehouseId(targetWarehouseId)
                        .quantity(BigDecimal.ZERO)
                        .minStock(p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock())
                        .build());

        BigDecimal before = pws.getQuantity() == null ? BigDecimal.ZERO : pws.getQuantity();
        BigDecimal after  = req.newQuantity();

        if (after.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("لا يمكن أن تكون كمية المخزون سالبة");
        }

        BigDecimal delta = after.subtract(before);
        MovementType type = delta.signum() >= 0
                ? MovementType.ADJUSTMENT_UP
                : MovementType.ADJUSTMENT_DOWN;

        pws.setQuantity(after);
        warehouseStockRepository.save(pws);

        // Update total product stock across all warehouses
        BigDecimal totalStock = warehouseStockRepository.sumQuantityByProductId(p.getId());
        p.setCurrentStock(totalStock);
        productRepository.save(p);

        StockMovement mv = StockMovement.builder()
                .productId(p.getId())
                .warehouseId(targetWarehouseId)
                .movementType(type)
                .quantity(delta.abs())
                .stockBefore(before)
                .stockAfter(after)
                .unitCost(p.getCostPrice())
                .reference(req.reason())
                .notes(req.notes())
                .createdBy(userId)
                .build();

        return toResponse(movementRepository.save(mv), p, wh);
    }

    /** Apply delta (+/-) for a specific warehouse */
    public InventoryDto.MovementResponse adjustBy(InventoryDto.AdjustDeltaRequest req, Long userId) {
        Product p = findProduct(req.productId());
        Long targetWarehouseId = resolveWarehouseId(req.warehouseId(), p);
        Warehouse wh = warehouseRepository.findById(targetWarehouseId).orElse(null);

        ProductWarehouseStock pws = warehouseStockRepository
                .findByProductIdAndWarehouseId(p.getId(), targetWarehouseId)
                .orElseGet(() -> ProductWarehouseStock.builder()
                        .productId(p.getId())
                        .warehouseId(targetWarehouseId)
                        .quantity(BigDecimal.ZERO)
                        .minStock(p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock())
                        .build());

        BigDecimal before = pws.getQuantity() == null ? BigDecimal.ZERO : pws.getQuantity();
        BigDecimal after  = before.add(req.delta());

        if (after.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("لا يمكن أن يصبح المخزون سالباً: " + after);
        }

        MovementType type = req.delta().signum() >= 0
                ? MovementType.ADJUSTMENT_UP
                : MovementType.ADJUSTMENT_DOWN;

        pws.setQuantity(after);
        warehouseStockRepository.save(pws);

        BigDecimal totalStock = warehouseStockRepository.sumQuantityByProductId(p.getId());
        p.setCurrentStock(totalStock);
        productRepository.save(p);

        StockMovement mv = StockMovement.builder()
                .productId(p.getId())
                .warehouseId(targetWarehouseId)
                .movementType(type)
                .quantity(req.delta().abs())
                .stockBefore(before)
                .stockAfter(after)
                .unitCost(p.getCostPrice())
                .reference(req.reason())
                .notes(req.notes())
                .createdBy(userId)
                .build();

        return toResponse(movementRepository.save(mv), p, wh);
    }

    @Transactional(readOnly = true)
    public Page<InventoryDto.MovementResponse> listMovements(Long productId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<StockMovement> movements = (productId == null)
                ? movementRepository.findAllByOrderByCreatedAtDesc(pageable)
                : movementRepository.findByProductIdOrderByCreatedAtDesc(productId, pageable);

        return movements.map(mv -> {
            Product p = productRepository.findById(mv.getProductId()).orElse(null);
            Warehouse wh = mv.getWarehouseId() == null ? null : warehouseRepository.findById(mv.getWarehouseId()).orElse(null);
            return toResponse(mv, p, wh);
        });
    }

    @Transactional(readOnly = true)
    public InventoryDto.InventorySummaryResponse getSummary(Long warehouseId, String q) {
        String query = (q == null || q.isBlank()) ? "" : q.trim();
        Page<Product> page = productRepository.search(query, null, null, warehouseId, null, PageRequest.of(0, 10000));
        List<Product> products = page.getContent();

        long totalItems = products.size();
        BigDecimal totalQty = BigDecimal.ZERO;
        BigDecimal totalCostVal = BigDecimal.ZERO;
        BigDecimal totalSaleVal = BigDecimal.ZERO;

        for (Product p : products) {
            BigDecimal qty = p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock();
            if (warehouseId != null) {
                var pws = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), warehouseId);
                qty = pws.map(ProductWarehouseStock::getQuantity).orElse(BigDecimal.ZERO);
            }
            totalQty = totalQty.add(qty);
            BigDecimal cost = p.getCostPrice() == null ? BigDecimal.ZERO : p.getCostPrice();
            BigDecimal sale = p.getSalePrice() == null ? BigDecimal.ZERO : p.getSalePrice();
            totalCostVal = totalCostVal.add(qty.multiply(cost));
            totalSaleVal = totalSaleVal.add(qty.multiply(sale));
        }

        String whName = "جميع المستودعات";
        if (warehouseId != null) {
            whName = warehouseRepository.findById(warehouseId).map(Warehouse::getName).orElse("مستودع #" + warehouseId);
        }

        return new InventoryDto.InventorySummaryResponse(
                totalItems,
                totalQty.setScale(3, RoundingMode.HALF_UP),
                totalCostVal.setScale(2, RoundingMode.HALF_UP),
                totalSaleVal.setScale(2, RoundingMode.HALF_UP),
                warehouseId,
                whName
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(Long warehouseId, String q) throws IOException {
        String query = (q == null || q.isBlank()) ? "" : q.trim();
        Page<Product> page = productRepository.search(query, null, null, warehouseId, null, PageRequest.of(0, 50000));
        List<Product> products = page.getContent();

        String whName = "جميع المستودعات";
        if (warehouseId != null) {
            whName = warehouseRepository.findById(warehouseId).map(Warehouse::getName).orElse("مستودع #" + warehouseId);
        }

        List<XlsxGenerator.InventoryRow> rows = new ArrayList<>();
        for (Product p : products) {
            BigDecimal qty = p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock();
            BigDecimal minStock = p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock();
            if (warehouseId != null) {
                var pws = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), warehouseId);
                if (pws.isPresent()) {
                    qty = pws.get().getQuantity();
                    minStock = pws.get().getMinStock();
                } else {
                    qty = BigDecimal.ZERO;
                }
            }

            double qVal = qty.doubleValue();
            double minVal = minStock.doubleValue();
            double cost = p.getCostPrice() == null ? 0.0 : p.getCostPrice().doubleValue();
            double sale = p.getSalePrice() == null ? 0.0 : p.getSalePrice().doubleValue();

            String status = "متوفر";
            if (qVal <= 0) {
                status = "نافد";
            } else if (qVal <= minVal) {
                status = "منخفض";
            }

            String catName = p.getCategory() == null ? "—" : p.getCategory().getName();
            String pWhName = p.getWarehouse() == null ? whName : p.getWarehouse().getName();

            rows.add(new XlsxGenerator.InventoryRow(
                    p.getSku(),
                    p.getBarcode(),
                    p.getName(),
                    catName,
                    pWhName,
                    qVal,
                    minVal,
                    cost,
                    sale,
                    qVal * cost,
                    qVal * sale,
                    status
            ));
        }

        return XlsxGenerator.generateInventoryXlsx(whName, query, rows);
    }

    private Long resolveWarehouseId(Long requestedId, Product p) {
        if (requestedId != null) return requestedId;
        if (p.getWarehouse() != null) return p.getWarehouse().getId();
        return warehouseRepository.findByIsDefaultTrue()
                .map(Warehouse::getId)
                .orElseThrow(() -> new IllegalStateException("لم يتم العثور على مستودع افتراضي"));
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
    }

    private InventoryDto.MovementResponse toResponse(StockMovement mv, Product p, Warehouse wh) {
        return new InventoryDto.MovementResponse(
                mv.getId(),
                mv.getProductId(),
                p == null ? null : p.getName(),
                p == null ? null : p.getSku(),
                wh == null ? null : wh.getId(),
                wh == null ? null : wh.getName(),
                mv.getMovementType(),
                mv.getQuantity(),
                mv.getStockBefore(),
                mv.getStockAfter(),
                mv.getUnitCost(),
                mv.getReference(),
                mv.getNotes(),
                mv.getCreatedAt()
        );
    }
}
