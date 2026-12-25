package com.librairiepro;

import com.librairiepro.registers.*;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleRepository;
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
class CommercialRegisterTest {

    @Autowired private CommercialRegisterService registerService;
    @Autowired private CommercialRegisterRepository registerRepository;
    @Autowired private SaleRepository saleRepository;

    @Test
    void testSeed8RegistersExist() {
        List<CommercialRegisterDto.Response> list = registerService.listAll(false);
        assertThat(list).hasSizeGreaterThanOrEqualTo(8);

        boolean hasCr01 = list.stream().anyMatch(r -> "CR-01".equals(r.code()));
        boolean hasCr08 = list.stream().anyMatch(r -> "CR-08".equals(r.code()));
        assertThat(hasCr01).isTrue();
        assertThat(hasCr08).isTrue();

        CommercialRegisterDto.Response def = registerService.getDefault();
        assertThat(def).isNotNull();
        assertThat(def.defaultRegister()).isTrue();
    }

    @Test
    void testCreateNewRegister_AllowsExpansionBeyond8() {
        var req = new CommercialRegisterDto.Request(
                "CR-09",
                "مؤسسة الأفق الجديد للطباعة",
                "Entreprise Horizon",
                "16/00-9999999Z20",
                "002016099999999",
                "999999999999999",
                "16099999999",
                "المنيعة، حي النخيل",
                "المنيعة",
                "0542562199",
                "contact@horizon.dz",
                "خدمات الطباعة ثلاثية الأبعاد والتصميم الهندسي",
                "IFU",
                false,
                BigDecimal.ZERO,
                "فاتورة رسمية",
                "شكرًا لتعاملكم معنا",
                true,
                false
        );

        CommercialRegisterDto.Response created = registerService.create(req, 1L);
        assertThat(created).isNotNull();
        assertThat(created.id()).isNotNull();
        assertThat(created.code()).isEqualTo("CR-09");
        assertThat(created.tradeName()).isEqualTo("مؤسسة الأفق الجديد للطباعة");

        CommercialRegisterDto.Response found = registerService.get(created.id());
        assertThat(found.tradeName()).isEqualTo(created.tradeName());
    }

    @Test
    void testUpdateAndSetDefaultRegister() {
        CommercialRegister cr2 = registerRepository.findByCode("CR-02").orElseThrow();
        registerService.setDefault(cr2.getId(), 1L);

        CommercialRegisterDto.Response currentDef = registerService.getDefault();
        assertThat(currentDef.id()).isEqualTo(cr2.getId());
        assertThat(currentDef.code()).isEqualTo("CR-02");

        // Verify previous default is no longer default
        CommercialRegister cr1 = registerRepository.findByCode("CR-01").orElseThrow();
        assertThat(cr1.getDefaultRegister()).isFalse();
    }

    @Test
    void testPreventDeleteWhenLinkedToTransactions() {
        CommercialRegister cr = registerRepository.findByCode("CR-01").orElseThrow();

        // Create a test sale assigned to this register
        Sale sale = Sale.builder()
                .saleNumber("SALE-CR-TEST-001")
                .commercialRegisterId(cr.getId())
                .subtotal(new BigDecimal("100.00"))
                .taxAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .total(new BigDecimal("100.00"))
                .paidAmount(new BigDecimal("100.00"))
                .changeAmount(BigDecimal.ZERO)
                .paymentMethod("CASH")
                .status("COMPLETED")
                .build();
        saleRepository.save(sale);

        // Attempting to delete should fail with IllegalStateException
        assertThatThrownBy(() -> registerService.delete(cr.getId(), 1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("مرتبط بـ");
    }

    @Test
    void testHistoricalDataSummaryAndSafeAssignment() {
        CommercialRegister cr = registerRepository.findByCode("CR-01").orElseThrow();

        // Create an unassigned historical sale
        Sale unassignedSale = Sale.builder()
                .saleNumber("HIST-SALE-001")
                .commercialRegisterId(null)
                .subtotal(new BigDecimal("500.00"))
                .taxAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .total(new BigDecimal("500.00"))
                .paidAmount(new BigDecimal("500.00"))
                .changeAmount(BigDecimal.ZERO)
                .paymentMethod("CASH")
                .status("COMPLETED")
                .build();
        unassignedSale = saleRepository.save(unassignedSale);

        var summary = registerService.getHistoricalSummary();
        assertThat(summary.unassignedSales()).isGreaterThanOrEqualTo(1);

        // Assign to CR-01
        var assignReq = new CommercialRegisterDto.AssignHistoricalRequest(
                "SALE",
                unassignedSale.getId(),
                cr.getId(),
                "تدقيق محاسبي للبيانات التاريخية"
        );

        registerService.assignHistorical(assignReq, 1L);

        Sale updated = saleRepository.findById(unassignedSale.getId()).orElseThrow();
        assertThat(updated.getCommercialRegisterId()).isEqualTo(cr.getId());
        // Verify balance and total remained completely intact
        assertThat(updated.getTotal()).isEqualByComparingTo("500.00");
    }
}
