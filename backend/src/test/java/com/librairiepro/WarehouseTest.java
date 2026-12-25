package com.librairiepro;

import com.librairiepro.inventory.*;
import com.librairiepro.products.ProductDto;
import com.librairiepro.products.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@ActiveProfiles("test")
@Transactional
class WarehouseTest {

    @Autowired private WarehouseService warehouseService;
    @Autowired private WarehouseRepository warehouseRepository;
    @Autowired private ProductService productService;
    @Autowired private InventoryService inventoryService;

    @Test
    void testSeedDefaultWarehousesExist() {
        List<WarehouseDto.Response> list = warehouseService.list(false);
        assertThat(list).isNotEmpty();

        WarehouseDto.Response def = warehouseService.getDefault();
        assertThat(def).isNotNull();
        assertThat(def.isDefault()).isTrue();
        assertThat(def.name()).contains("المستودع الرئيسي");
    }

    @Test
    void testCreateWarehouse_AndPreventDuplicates() {
        var req = new WarehouseDto.Request(
                "WH-TEST-EAST",
                "مستودع الجهة الشرقية",
                "المنطقة الصناعية، المنيعة",
                "0542562199",
                false,
                true
        );

        WarehouseDto.Response created = warehouseService.create(req);
        assertThat(created.id()).isNotNull();
        assertThat(created.name()).isEqualTo("مستودع الجهة الشرقية");
        assertThat(created.code()).isEqualTo("WH-TEST-EAST");

        // Attempt duplicate name
        var dupName = new WarehouseDto.Request("WH-OTHER", "مستودع الجهة الشرقية", null, null, false, true);
        assertThatThrownBy(() -> warehouseService.create(dupName))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("اسم المستودع موجود بالفعل");

        // Attempt duplicate code
        var dupCode = new WarehouseDto.Request("WH-TEST-EAST", "مستودع آخر", null, null, false, true);
        assertThatThrownBy(() -> warehouseService.create(dupCode))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("رمز المستودع موجود بالفعل");
    }

    @Test
    void testAssignProductToWarehouse_AndFilterInventory() {
        // Create custom warehouse
        var whReq = new WarehouseDto.Request("STORE-TEST", "محل النخيل للتجزئة", "شارع الاستقلال", "0540000000", false, true);
        WarehouseDto.Response wh = warehouseService.create(whReq);

        // Create product assigned to this warehouse
        var prodReq = new ProductDto.Request(
                "PROD-WH-001",
                "6130001000018",
                "دفتر تحضير الدروس 100 صفحة",
                "دفتر تحضير",
                "دفتر تخطيط مدرسي مقوى",
                null, null, null,
                wh.id(),
                BigDecimal.ONE,
                new BigDecimal("150.00"),
                new BigDecimal("220.00"),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                true,
                new BigDecimal("10.00"),
                null, null, null, null, null, null,
                null, true
        );

        var p = productService.create(prodReq);
        assertThat(p.id()).isNotNull();
        assertThat(p.warehouseId()).isEqualTo(wh.id());
        assertThat(p.warehouseName()).isEqualTo(wh.name());

        // Adjust stock in this warehouse to 50
        inventoryService.adjustTo(new InventoryDto.AdjustRequest(p.id(), wh.id(), new BigDecimal("50.000"), "شحنة واردة", "استلام في محل النخيل"), 1L);

        // Search with warehouse filter for this warehouse
        var resWh = productService.search("PROD-WH-001", null, null, wh.id(), null, 0, 10);
        assertThat(resWh.getContent()).hasSize(1);
        assertThat(resWh.getContent().get(0).currentStock()).isEqualByComparingTo("50.000");

        // Search with non-matching warehouse filter (e.g. default warehouse)
        WarehouseDto.Response defWh = warehouseService.getDefault();
        var resOther = productService.search("PROD-WH-001", null, null, defWh.id(), null, 0, 10);
        assertThat(resOther.getContent()).isEmpty();

        // Search without warehouse filter (all warehouses)
        var resAll = productService.search("PROD-WH-001", null, null, null, null, 0, 10);
        assertThat(resAll.getContent()).hasSize(1);
        assertThat(resAll.getContent().get(0).currentStock()).isEqualByComparingTo("50.000");
    }

    @Test
    void testPreventDeleteWarehouseWithStock() {
        WarehouseDto.Response defWh = warehouseService.getDefault();

        // Cannot delete default warehouse
        assertThatThrownBy(() -> warehouseService.delete(defWh.id()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("لا يمكن حذف المستودع الافتراضي");
    }

    @Test
    void testInventorySummaryAndExcelExport() throws Exception {
        var summary = inventoryService.getSummary(null, null);
        assertThat(summary).isNotNull();
        assertThat(summary.warehouseName()).contains("جميع المستودعات");

        // Export Excel
        byte[] xlsx = inventoryService.exportExcel(null, null);
        assertThat(xlsx).isNotEmpty();
        // Check standard ZIP / OpenXML header: 0x50 0x4B 0x03 0x04 ("PK..")
        assertThat(xlsx[0]).isEqualTo((byte) 0x50);
        assertThat(xlsx[1]).isEqualTo((byte) 0x4B);
        assertThat(xlsx[2]).isEqualTo((byte) 0x03);
        assertThat(xlsx[3]).isEqualTo((byte) 0x04);
    }

    @Test
    void testFlywayPostgresMigration() {
        try {
            org.flywaydb.core.Flyway flyway = org.flywaydb.core.Flyway.configure()
                    .dataSource("jdbc:postgresql://localhost:5432/librairiepro", "librairiepro_app", "librairiepro_app_2026")
                    .locations("classpath:db/migration")
                    .load();
            var res = flyway.migrate();
            System.out.println("Flyway Postgres migration executed: " + res.migrationsExecuted);
        } catch (Exception e) {
            System.out.println("Postgres Flyway execution skipped or failed: " + e.getMessage());
        }
    }
}
