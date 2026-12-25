package com.librairiepro;

import com.librairiepro.inventory.InventoryDto;
import com.librairiepro.inventory.InventoryService;
import com.librairiepro.products.ProductDto;
import com.librairiepro.products.ProductService;
import com.librairiepro.sales.SaleDto;
import com.librairiepro.sales.SalesService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class SalesServiceTest {

    @Autowired private ProductService productService;
    @Autowired private SalesService salesService;
    @Autowired private InventoryService inventoryService;

    private Long createProductWithStock(String sku, int stock) {
        var p = productService.create(new ProductDto.Request(
                sku, null, "Product " + sku, null, null,
                null, null, null,
                new BigDecimal("50"), new BigDecimal("100"),
                BigDecimal.ONE,
                BigDecimal.ZERO, BigDecimal.ZERO,
                true, BigDecimal.ZERO,
                null, null, null, null, null, null,
                null, true
        ));
        inventoryService.adjustBy(new InventoryDto.AdjustDeltaRequest(
                p.id(), new BigDecimal(stock), "test", null), null);
        return p.id();
    }

    @Test
    void createSale_shouldDecreaseStock() {
        Long productId = createProductWithStock("SALE-001", 10);

        var saleReq = new SaleDto.CreateRequest(
                null,
                List.of(new SaleDto.ItemRequest(
                        productId, "Product SALE-001", "SALE-001",
                        new BigDecimal("2"), new BigDecimal("100"),
                        BigDecimal.ZERO, BigDecimal.ZERO)),
                BigDecimal.ZERO,
                "CASH",
                new BigDecimal("200"),
                null
        );

        var sale = salesService.create(saleReq, null);
        assertThat(sale.total()).isEqualByComparingTo("200");
        assertThat(sale.items()).hasSize(1);

        var product = productService.get(productId);
        assertThat(product.currentStock()).isEqualByComparingTo("8");
    }

    @Test
    void createSale_insufficientStock_shouldFail() {
        Long productId = createProductWithStock("SALE-002", 1);

        var saleReq = new SaleDto.CreateRequest(
                null,
                List.of(new SaleDto.ItemRequest(
                        productId, "P", "SALE-002",
                        new BigDecimal("5"), new BigDecimal("100"),
                        BigDecimal.ZERO, BigDecimal.ZERO)),
                BigDecimal.ZERO, "CASH", BigDecimal.ZERO, null
        );

        assertThatThrownBy(() -> salesService.create(saleReq, null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    void createProforma_shouldNotDecreaseStock() {
        Long productId = createProductWithStock("SALE-PF-001", 10);

        var saleReq = new SaleDto.CreateRequest(
                null,
                List.of(new SaleDto.ItemRequest(
                        productId, "Product PF", "SALE-PF-001",
                        new BigDecimal("3"), new BigDecimal("100"),
                        BigDecimal.ZERO, BigDecimal.ZERO)),
                BigDecimal.ZERO, "CASH", BigDecimal.ZERO, "Proforma test",
                null, "PF", null
        );

        var proforma = salesService.create(saleReq, null);
        assertThat(proforma.docType()).isEqualTo("PF");
        assertThat(proforma.status()).isEqualTo("PROFORMA");

        // Verify stock is untouched!
        var product = productService.get(productId);
        assertThat(product.currentStock()).isEqualByComparingTo("10");

        // Convert proforma to final invoice
        var finalSale = salesService.convertProformaToFinal(proforma.id(), null);
        assertThat(finalSale.docType()).isEqualTo("FV");
        assertThat(finalSale.status()).isEqualTo("COMPLETED");

        // Now stock should be deducted
        product = productService.get(productId);
        assertThat(product.currentStock()).isEqualByComparingTo("7");
    }
}


