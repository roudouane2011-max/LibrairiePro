package com.librairiepro;

import com.librairiepro.products.ProductDto;
import com.librairiepro.products.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ProductServiceTest {

    @Autowired
    private ProductService productService;

    private ProductDto.Request newReq(String sku, String name, BigDecimal sale) {
        return new ProductDto.Request(
                sku, null, name, null, null,
                null, null, null,
                BigDecimal.ONE,
                BigDecimal.ZERO, sale, BigDecimal.ZERO, BigDecimal.ZERO,
                true, BigDecimal.ZERO,
                null, null, null, null, null, null,
                null, true
        );
    }

    @Test
    void createProduct_shouldSucceed() {
        var created = productService.create(newReq("TEST-001", "Test Product", new BigDecimal("100")));
        assertThat(created.id()).isNotNull();
        assertThat(created.sku()).isEqualTo("TEST-001");
        assertThat(created.salePrice()).isEqualByComparingTo("100");
    }

    @Test
    void createProduct_duplicateSku_shouldFail() {
        productService.create(newReq("DUP-001", "Product A", BigDecimal.TEN));
        assertThatThrownBy(() ->
                productService.create(newReq("DUP-001", "Product B", BigDecimal.ONE)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SKU already exists");
    }

    @Test
    void updateProduct_shouldChangeFields() {
        var created = productService.create(newReq("UPD-001", "Original", BigDecimal.ONE));
        var updated = productService.update(created.id(),
                newReq("UPD-001", "Updated Name", new BigDecimal("50")));
        assertThat(updated.name()).isEqualTo("Updated Name");
        assertThat(updated.salePrice()).isEqualByComparingTo("50");
    }

    @Test
    void deleteProduct_shouldRemove() {
        var created = productService.create(newReq("DEL-001", "To Delete", BigDecimal.ONE));
        productService.delete(created.id());
        assertThatThrownBy(() -> productService.get(created.id()))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void pricingCalculations_markupAndMarginFormulas_shouldMatchRequirements() {
        BigDecimal cost = new BigDecimal("100.00");
        BigDecimal markupRate = new BigDecimal("20.00"); // 20%
        BigDecimal marginRate = new BigDecimal("20.00"); // 20%

        // Formula 1: Markup = Cost * (1 + Rate / 100) -> 100 * 1.20 = 120.00 DA
        BigDecimal priceWithMarkup = cost.multiply(BigDecimal.ONE.add(markupRate.divide(new BigDecimal("100"))));
        assertThat(priceWithMarkup).isEqualByComparingTo("120.00");

        // Formula 2: Margin = Cost / (1 - Rate / 100) -> 100 / 0.80 = 125.00 DA
        BigDecimal divisor = BigDecimal.ONE.subtract(marginRate.divide(new BigDecimal("100")));
        BigDecimal priceWithMargin = cost.divide(divisor, 2, java.math.RoundingMode.HALF_UP);
        assertThat(priceWithMargin).isEqualByComparingTo("125.00");
    }

    @Test
    void multiTierPricingAndHistoryAudit_shouldWorkCorrectly() {
        var req = new ProductDto.Request(
                "TIER-001", "613000000001", "Cahier 96p", "دفتر 96 صفحة", "Fournitures",
                null, null, null, null, new BigDecimal("10"),
                new BigDecimal("100.00"), // cost
                new BigDecimal("125.00"), // retail / unit
                new BigDecimal("115.00"), // wholesale
                new BigDecimal("110.00"), // super wholesale
                new BigDecimal("118.00"), // demi wholesale
                new BigDecimal("1200.00"), // box price
                "MARGIN", new BigDecimal("20.00"),
                "MARKUP", new BigDecimal("15.00"),
                "MARKUP", new BigDecimal("10.00"),
                "MARKUP", new BigDecimal("18.00"),
                "MANUAL", BigDecimal.ZERO,
                new BigDecimal("10.00"), // min profit margin rate
                BigDecimal.ZERO, true, BigDecimal.ZERO,
                null, null, null, null, null, null, null, true
        );

        var created = productService.create(req);
        assertThat(created.id()).isNotNull();
        assertThat(created.superWholesalePrice()).isEqualByComparingTo("110.00");
        assertThat(created.demiWholesalePrice()).isEqualByComparingTo("118.00");
        assertThat(created.boxPrice()).isEqualByComparingTo("1200.00");
        assertThat(created.retailPricingType()).isEqualTo("MARGIN");

        // Check history
        var historyInitial = productService.getPriceHistory(created.id());
        assertThat(historyInitial).isNotEmpty();
        assertThat(historyInitial.get(0).getNewCostPrice()).isEqualByComparingTo("100.00");

        // Now update price
        var updateReq = new ProductDto.Request(
                "TIER-001", "613000000001", "Cahier 96p", "دفتر 96 صفحة", "Fournitures",
                null, null, null, null, new BigDecimal("10"),
                new BigDecimal("120.00"), // new cost
                new BigDecimal("150.00"), // new retail
                new BigDecimal("135.00"),
                new BigDecimal("130.00"),
                new BigDecimal("140.00"),
                new BigDecimal("1450.00"),
                "MARGIN", new BigDecimal("20.00"),
                "MARKUP", new BigDecimal("15.00"),
                "MARKUP", new BigDecimal("10.00"),
                "MARKUP", new BigDecimal("18.00"),
                "MANUAL", BigDecimal.ZERO,
                new BigDecimal("10.00"),
                BigDecimal.ZERO, true, BigDecimal.ZERO,
                null, null, null, null, null, null, null, true
        );

        var updated = productService.update(created.id(), updateReq);
        assertThat(updated.costPrice()).isEqualByComparingTo("120.00");
        assertThat(updated.salePrice()).isEqualByComparingTo("150.00");

        var historyAfter = productService.getPriceHistory(created.id());
        assertThat(historyAfter.size()).isGreaterThanOrEqualTo(2);
        assertThat(historyAfter.get(0).getOldCostPrice()).isEqualByComparingTo("100.00");
        assertThat(historyAfter.get(0).getNewCostPrice()).isEqualByComparingTo("120.00");
    }
}



