package com.librairiepro;

import com.librairiepro.invoices.InvoiceNumberingService;
import com.librairiepro.invoices.InvoiceSequenceRepository;
import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class InvoiceNumberingTest {

    @Autowired private InvoiceNumberingService numberingService;
    @Autowired private CommercialRegisterRepository registerRepository;
    @Autowired private InvoiceSequenceRepository sequenceRepository;

    private CommercialRegister r1;
    private CommercialRegister r2;

    @BeforeEach
    void setUp() {
        r1 = registerRepository.findByCode("CR-01").orElseGet(() ->
                registerRepository.save(CommercialRegister.builder()
                        .code("CR-01")
                        .tradeName("مكتبة وقرطاسية LibrairiePro")
                        .invoicePrefix("R1")
                        .active(true)
                        .defaultRegister(true)
                        .build())
        );
        r1.setInvoicePrefix("R1");
        r1 = registerRepository.save(r1);

        r2 = registerRepository.findByCode("CR-02").orElseGet(() ->
                registerRepository.save(CommercialRegister.builder()
                        .code("CR-02")
                        .tradeName("خدمات الطباعة والنسخ")
                        .invoicePrefix("R2")
                        .active(true)
                        .defaultRegister(false)
                        .build())
        );
        r2.setInvoicePrefix("R2");
        r2 = registerRepository.save(r2);
    }

    @Test
    void testIndependentSequentialNumberingPerRegisterAndDocType() {
        int currentYear = LocalDate.now().getYear();

        // Register 1 - Facture Vente (FV)
        String n1 = numberingService.nextInvoiceNumber(r1.getId(), "FV", currentYear);
        String n2 = numberingService.nextInvoiceNumber(r1.getId(), "FV", currentYear);

        assertThat(n1).matches("^R1-FV-" + currentYear + "-\\d{4}$");
        assertThat(n2).matches("^R1-FV-" + currentYear + "-\\d{4}$");
        assertThat(n1).isNotEqualTo(n2);

        // Register 1 - Proforma (PF) has its own independent sequence
        String pf1 = numberingService.nextInvoiceNumber(r1.getId(), "PF", currentYear);
        assertThat(pf1).isEqualTo("R1-PF-" + currentYear + "-0001");

        // Register 2 has its own independent sequence starting with its prefix R2
        String r2_fv1 = numberingService.nextInvoiceNumber(r2.getId(), "FV", currentYear);
        assertThat(r2_fv1).isEqualTo("R2-FV-" + currentYear + "-0001");
    }

    @Test
    void testInactiveRegisterRejectsNewInvoiceNumbers() {
        CommercialRegister inactiveReg = registerRepository.save(CommercialRegister.builder()
                .code("CR-INACTIVE")
                .tradeName("سجل معطل للاختبار")
                .invoicePrefix("R99")
                .active(false)
                .build());

        assertThatThrownBy(() -> numberingService.nextInvoiceNumber(inactiveReg.getId(), "FV"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("معطل");
    }

    @Test
    void testConcurrentNumberingGeneration_NoDuplicates() throws InterruptedException {
        int threads = 10;
        int currentYear = 2026;

        // Pre-initialize sequence row so all threads race concurrently on atomic increment with pessimistic lock
        String initial = numberingService.nextInvoiceNumber(r1.getId(), "BL", currentYear);
        assertThat(initial).isEqualTo("R1-BL-2026-0001");

        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch latch = new CountDownLatch(threads);
        Set<String> generatedNumbers = Collections.synchronizedSet(new HashSet<>());

        List<Throwable> errors = Collections.synchronizedList(new ArrayList<>());

        for (int i = 0; i < threads; i++) {
            executor.submit(() -> {
                try {
                    String num = numberingService.nextInvoiceNumber(r1.getId(), "BL", currentYear);
                    generatedNumbers.add(num);
                } catch (Throwable t) {
                    errors.add(t);
                } finally {
                    latch.countDown();
                }
            });
        }

        boolean finished = latch.await(10, TimeUnit.SECONDS);
        executor.shutdown();

        assertThat(finished).isTrue();
        assertThat(errors).isEmpty();
        assertThat(generatedNumbers).hasSize(threads); // Every number is strictly unique!
    }
}
