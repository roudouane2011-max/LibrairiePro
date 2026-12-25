package com.librairiepro.returns;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "sale_return_items")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SaleReturnItem {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sale_return_id", nullable = false) private Long saleReturnId;
    @Column(name = "product_id") private Long productId;
    @Column(name = "product_name", nullable = false, length = 200) private String productName;
    @Column(nullable = false, precision = 12, scale = 3) private BigDecimal quantity;
    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2) private BigDecimal unitPrice;
    @Column(name = "tax_rate", nullable = false, precision = 5, scale = 2) private BigDecimal taxRate;
    @Column(name = "line_total", nullable = false, precision = 12, scale = 2) private BigDecimal lineTotal;
}
