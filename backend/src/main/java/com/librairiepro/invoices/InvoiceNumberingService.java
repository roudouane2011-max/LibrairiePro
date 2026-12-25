package com.librairiepro.invoices;

import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class InvoiceNumberingService {

    private final InvoiceSequenceRepository sequenceRepository;
    private final CommercialRegisterRepository registerRepository;

    public InvoiceNumberingService(
            InvoiceSequenceRepository sequenceRepository,
            CommercialRegisterRepository registerRepository
    ) {
        this.sequenceRepository = sequenceRepository;
        this.registerRepository = registerRepository;
    }

    /**
     * Atomically generates the next unique sequential invoice number for a given
     * Commercial Register, Document Type, and Year.
     * Uses pessimistic write locking to guarantee no duplicates even under heavy concurrency.
     *
     * @param registerId  ID of the commercial register
     * @param docType     Document type ("FV" for Facture Vente, "PF" for Proforma, "BL" for Bon de Livraison)
     * @param year        The target calendar year (e.g., 2026)
     * @return Formatted invoice number, e.g., "R1-FV-2026-0042"
     */
    @Transactional
    public synchronized String nextInvoiceNumber(Long registerId, String docType, int year) {
        if (registerId == null) {
            throw new IllegalArgumentException("يجب تحديد السجل التجاري لتوليد رقم الفاتورة");
        }

        String safeDocType = (docType == null || docType.isBlank()) ? "FV" : docType.trim().toUpperCase();

        CommercialRegister register = registerRepository.findById(registerId)
                .orElseThrow(() -> new IllegalArgumentException("السجل التجاري غير موجود: " + registerId));

        if (!Boolean.TRUE.equals(register.getActive())) {
            throw new IllegalStateException("السجل التجاري [" + register.getTradeName() + "] معطل ولا يمكن إصدار فواتير جديدة باستخدامه.");
        }

        String prefix = register.getInvoicePrefix();
        if (prefix == null || prefix.isBlank()) {
            prefix = "R" + register.getId();
        }
        prefix = prefix.trim().toUpperCase();

        final String finalPrefix = prefix;

        // Ensure sequence row exists to prevent concurrent insertion races
        ensureSequenceExists(registerId, safeDocType, year, finalPrefix);

        // Acquire row with pessimistic write lock (SELECT ... FOR UPDATE)
        InvoiceSequence sequence = sequenceRepository.findWithLock(registerId, safeDocType, year)
                .orElseThrow(() -> new IllegalStateException("تعذر قفل عداد الفواتير"));

        long nextVal = sequence.getLastNumber() + 1;
        sequence.setLastNumber(nextVal);
        sequence.setPrefix(finalPrefix);
        sequenceRepository.saveAndFlush(sequence);

        return String.format("%s-%s-%d-%04d", finalPrefix, safeDocType, year, nextVal);
    }

    private synchronized void ensureSequenceExists(Long registerId, String docType, int year, String prefix) {
        if (sequenceRepository.findByCommercialRegisterIdAndDocTypeAndYear(registerId, docType, year).isEmpty()) {
            try {
                sequenceRepository.saveAndFlush(new InvoiceSequence(registerId, docType, year, prefix));
            } catch (Exception ignored) {
                // Another thread inserted concurrently; sequence exists
            }
        }
    }

    /**
     * Helper to generate invoice number for the current calendar year.
     */
    @Transactional
    public String nextInvoiceNumber(Long registerId, String docType) {
        return nextInvoiceNumber(registerId, docType, LocalDate.now().getYear());
    }
}
