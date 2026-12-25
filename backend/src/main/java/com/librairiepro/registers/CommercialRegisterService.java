package com.librairiepro.registers;

import com.librairiepro.accounting.domain.Expense;
import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.repository.ExpenseRepository;
import com.librairiepro.accounting.repository.JournalEntryRepository;
import com.librairiepro.audit.AuditService;
import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.purchases.PurchaseOrder;
import com.librairiepro.purchases.PurchaseOrderRepository;
import com.librairiepro.purchases.SupplierPayment;
import com.librairiepro.purchases.SupplierPaymentRepository;
import com.librairiepro.returns.CustomerPayment;
import com.librairiepro.returns.CustomerPaymentRepository;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class CommercialRegisterService {

    private final CommercialRegisterRepository registerRepository;
    private final HistoricalDataAssignmentRepository assignmentRepository;
    private final SaleRepository saleRepository;
    private final PurchaseOrderRepository poRepository;
    private final CustomerPaymentRepository customerPaymentRepository;
    private final SupplierPaymentRepository supplierPaymentRepository;
    private final ExpenseRepository expenseRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final AuditService auditService;

    public CommercialRegisterService(
            CommercialRegisterRepository registerRepository,
            HistoricalDataAssignmentRepository assignmentRepository,
            SaleRepository saleRepository,
            PurchaseOrderRepository poRepository,
            CustomerPaymentRepository customerPaymentRepository,
            SupplierPaymentRepository supplierPaymentRepository,
            ExpenseRepository expenseRepository,
            JournalEntryRepository journalEntryRepository,
            CustomerRepository customerRepository,
            SupplierRepository supplierRepository,
            AuditService auditService
    ) {
        this.registerRepository = registerRepository;
        this.assignmentRepository = assignmentRepository;
        this.saleRepository = saleRepository;
        this.poRepository = poRepository;
        this.customerPaymentRepository = customerPaymentRepository;
        this.supplierPaymentRepository = supplierPaymentRepository;
        this.expenseRepository = expenseRepository;
        this.journalEntryRepository = journalEntryRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<CommercialRegisterDto.Response> listAll(boolean activeOnly) {
        List<CommercialRegister> list = activeOnly
                ? registerRepository.findByActiveTrueOrderByCodeAsc()
                : registerRepository.findAllByOrderByCodeAsc();

        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CommercialRegisterDto.Response get(Long id) {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public CommercialRegisterDto.Response getDefault() {
        return registerRepository.findFirstByDefaultRegisterTrue()
                .map(this::toResponse)
                .orElseGet(() -> {
                    List<CommercialRegister> all = registerRepository.findAllByOrderByCodeAsc();
                    return all.isEmpty() ? null : toResponse(all.get(0));
                });
    }

    public CommercialRegisterDto.Response create(CommercialRegisterDto.Request req, Long userId) {
        if (registerRepository.existsByCode(req.code().trim())) {
            throw new IllegalArgumentException("رمز السجل التجاري موجود مسبقاً: " + req.code());
        }

        if (req.invoicePrefix() != null && !req.invoicePrefix().isBlank()) {
            String pfx = req.invoicePrefix().trim().toUpperCase();
            if (registerRepository.existsByInvoicePrefix(pfx)) {
                throw new IllegalArgumentException("بادئة ترقيم الفواتير مستخدمة مسبقاً لسجل آخر: " + pfx);
            }
        }

        String prefix = (req.invoicePrefix() != null && !req.invoicePrefix().isBlank())
                ? req.invoicePrefix().trim().toUpperCase()
                : (req.code().trim().startsWith("CR-") ? "R" + Integer.parseInt(req.code().trim().replace("CR-", "")) : req.code().trim());

        CommercialRegister r = CommercialRegister.builder()
                .code(req.code().trim())
                .tradeName(req.tradeName().trim())
                .tradeNameFr(trimToNull(req.tradeNameFr()))
                .rcNumber(trimToNull(req.rcNumber()))
                .nifNumber(trimToNull(req.nifNumber()))
                .nisNumber(trimToNull(req.nisNumber()))
                .aiNumber(trimToNull(req.aiNumber()))
                .address(trimToNull(req.address()))
                .city(req.city() != null && !req.city().isBlank() ? req.city().trim() : "المنيعة")
                .phone(trimToNull(req.phone()))
                .email(trimToNull(req.email()))
                .activityDescription(trimToNull(req.activityDescription()))
                .taxRegime(req.taxRegime() != null ? req.taxRegime() : "IFU")
                .tvaSubject(req.tvaSubject() != null ? req.tvaSubject() : false)
                .defaultTvaRate(req.defaultTvaRate() != null ? req.defaultTvaRate() : new BigDecimal("19.00"))
                .invoiceHeaderText(trimToNull(req.invoiceHeaderText()))
                .invoiceFooterText(trimToNull(req.invoiceFooterText()))
                .invoicePrefix(prefix)
                .defaultTemplateId(req.defaultTemplateId())
                .logoUrl(trimToNull(req.logoUrl()))
                .stampUrl(trimToNull(req.stampUrl()))
                .defaultThermalPrinter(trimToNull(req.defaultThermalPrinter()))
                .defaultA4Printer(trimToNull(req.defaultA4Printer()))
                .bankDetails(trimToNull(req.bankDetails()))
                .designConfigJson(trimToNull(req.designConfigJson()))
                .active(req.active() != null ? req.active() : true)
                .defaultRegister(req.defaultRegister() != null ? req.defaultRegister() : false)
                .build();

        CommercialRegister saved = registerRepository.save(r);

        if (Boolean.TRUE.equals(saved.getDefaultRegister())) {
            registerRepository.clearOtherDefaults(saved.getId());
        }

        auditService.log("CREATE", "COMMERCIAL_REGISTER", saved.getId(),
                "إضافة سجل تجاري جديد: " + saved.getTradeName() + " (" + saved.getCode() + ")");

        return toResponse(saved);
    }

    public CommercialRegisterDto.Response update(Long id, CommercialRegisterDto.Request req, Long userId) {
        CommercialRegister r = find(id);

        if (!r.getCode().equalsIgnoreCase(req.code().trim()) && registerRepository.existsByCode(req.code().trim())) {
            throw new IllegalArgumentException("رمز السجل التجاري مستخدم بالفعل: " + req.code());
        }

        if (req.invoicePrefix() != null && !req.invoicePrefix().isBlank()) {
            String pfx = req.invoicePrefix().trim().toUpperCase();
            if (!pfx.equalsIgnoreCase(r.getInvoicePrefix()) && registerRepository.existsByInvoicePrefix(pfx)) {
                throw new IllegalArgumentException("بادئة ترقيم الفواتير مستخدمة مسبقاً لسجل آخر: " + pfx);
            }
            r.setInvoicePrefix(pfx);
        }

        r.setCode(req.code().trim());
        r.setTradeName(req.tradeName().trim());
        r.setTradeNameFr(trimToNull(req.tradeNameFr()));
        r.setRcNumber(trimToNull(req.rcNumber()));
        r.setNifNumber(trimToNull(req.nifNumber()));
        r.setNisNumber(trimToNull(req.nisNumber()));
        r.setAiNumber(trimToNull(req.aiNumber()));
        r.setAddress(trimToNull(req.address()));
        r.setCity(req.city() != null && !req.city().isBlank() ? req.city().trim() : "المنيعة");
        r.setPhone(trimToNull(req.phone()));
        r.setEmail(trimToNull(req.email()));
        r.setActivityDescription(trimToNull(req.activityDescription()));
        r.setTaxRegime(req.taxRegime() != null ? req.taxRegime() : r.getTaxRegime());
        r.setTvaSubject(req.tvaSubject() != null ? req.tvaSubject() : r.getTvaSubject());
        if (req.defaultTvaRate() != null) r.setDefaultTvaRate(req.defaultTvaRate());
        r.setInvoiceHeaderText(trimToNull(req.invoiceHeaderText()));
        r.setInvoiceFooterText(trimToNull(req.invoiceFooterText()));
        if (req.defaultTemplateId() != null) r.setDefaultTemplateId(req.defaultTemplateId());
        if (req.logoUrl() != null) r.setLogoUrl(trimToNull(req.logoUrl()));
        if (req.stampUrl() != null) r.setStampUrl(trimToNull(req.stampUrl()));
        if (req.defaultThermalPrinter() != null) r.setDefaultThermalPrinter(trimToNull(req.defaultThermalPrinter()));
        if (req.defaultA4Printer() != null) r.setDefaultA4Printer(trimToNull(req.defaultA4Printer()));
        if (req.bankDetails() != null) r.setBankDetails(trimToNull(req.bankDetails()));
        if (req.designConfigJson() != null) r.setDesignConfigJson(trimToNull(req.designConfigJson()));
        if (req.active() != null) r.setActive(req.active());

        if (req.defaultRegister() != null) {
            r.setDefaultRegister(req.defaultRegister());
            if (req.defaultRegister()) {
                registerRepository.clearOtherDefaults(r.getId());
            }
        }

        CommercialRegister saved = registerRepository.save(r);
        auditService.log("UPDATE", "COMMERCIAL_REGISTER", saved.getId(),
                "تحديث بيانات السجل التجاري: " + saved.getTradeName());

        return toResponse(saved);
    }

    public void delete(Long id, Long userId) {
        CommercialRegister r = find(id);

        long txCount = countTransactionsForRegister(id);
        if (txCount > 0) {
            throw new IllegalStateException("لا يمكن حذف السجل التجاري [" + r.getTradeName() +
                    "] لأنه مرتبط بـ " + txCount + " عملية مالية وتجارية. يمكنك تعطيله بدلاً من حذفه.");
        }

        if (Boolean.TRUE.equals(r.getDefaultRegister())) {
            throw new IllegalStateException("لا يمكن حذف السجل التجاري الافتراضي النشط. قم بتعيين سجل آخر كافتراضي أولاً.");
        }

        auditService.log("DELETE", "COMMERCIAL_REGISTER", r.getId(),
                "حذف السجل التجاري: " + r.getTradeName() + " (" + r.getCode() + ")");

        registerRepository.delete(r);
    }

    public void setDefault(Long id, Long userId) {
        CommercialRegister r = find(id);
        r.setDefaultRegister(true);
        registerRepository.save(r);
        registerRepository.clearOtherDefaults(id);

        auditService.log("UPDATE", "COMMERCIAL_REGISTER", r.getId(),
                "تعيين السجل [" + r.getTradeName() + "] كمسجل افتراضي للعمليات الجديدة");
    }

    // === Historical Data Management ===

    @Transactional(readOnly = true)
    public CommercialRegisterDto.HistoricalSummary getHistoricalSummary() {
        long s = saleRepository.countByCommercialRegisterIdIsNull();
        long po = poRepository.countByCommercialRegisterIdIsNull();
        long cp = customerPaymentRepository.countByCommercialRegisterIdIsNull();
        long sp = supplierPaymentRepository.countByCommercialRegisterIdIsNull();
        long exp = expenseRepository.countByCommercialRegisterIdIsNull();
        long total = s + po + cp + sp + exp;

        return new CommercialRegisterDto.HistoricalSummary(s, po, cp, sp, exp, total);
    }

    @Transactional(readOnly = true)
    public Page<CommercialRegisterDto.UnassignedItem> listUnassigned(String entityType, int page, int size) {
        PageRequest pr = PageRequest.of(page, size);
        String type = entityType == null ? "SALE" : entityType.toUpperCase();

        if ("PURCHASE".equals(type) || "PO".equals(type)) {
            Page<PurchaseOrder> p = poRepository.findByCommercialRegisterIdIsNullOrderByCreatedAtDesc(pr);
            List<CommercialRegisterDto.UnassignedItem> items = p.getContent().stream().map(po -> {
                String supName = po.getSupplierId() != null
                        ? supplierRepository.findById(po.getSupplierId()).map(Supplier::getName).orElse("مورد")
                        : "مورد";
                return new CommercialRegisterDto.UnassignedItem(
                        "PURCHASE", po.getId(), po.getOrderNumber(),
                        po.getCreatedAt() != null ? po.getCreatedAt().toString().substring(0, 10) : "",
                        supName, po.getTotal(), "أمر شراء بضاعة"
                );
            }).toList();
            return new PageImpl<>(items, pr, p.getTotalElements());
        }

        if ("CUSTOMER_PAYMENT".equals(type)) {
            Page<CustomerPayment> p = customerPaymentRepository.findByCommercialRegisterIdIsNullOrderByPaidAtDesc(pr);
            List<CommercialRegisterDto.UnassignedItem> items = p.getContent().stream().map(cp -> {
                String cName = customerRepository.findById(cp.getCustomerId()).map(Customer::getName).orElse("عميل");
                return new CommercialRegisterDto.UnassignedItem(
                        "CUSTOMER_PAYMENT", cp.getId(), cp.getReference() != null ? cp.getReference() : "CP-" + cp.getId(),
                        cp.getPaidAt() != null ? cp.getPaidAt().toString().substring(0, 10) : "",
                        cName, cp.getAmount(), "تحصيل دين عميل"
                );
            }).toList();
            return new PageImpl<>(items, pr, p.getTotalElements());
        }

        if ("SUPPLIER_PAYMENT".equals(type)) {
            Page<SupplierPayment> p = supplierPaymentRepository.findByCommercialRegisterIdIsNullOrderByPaidAtDesc(pr);
            List<CommercialRegisterDto.UnassignedItem> items = p.getContent().stream().map(sp -> {
                String sName = supplierRepository.findById(sp.getSupplierId()).map(Supplier::getName).orElse("مورد");
                return new CommercialRegisterDto.UnassignedItem(
                        "SUPPLIER_PAYMENT", sp.getId(), sp.getReference() != null ? sp.getReference() : "SP-" + sp.getId(),
                        sp.getPaidAt() != null ? sp.getPaidAt().toString().substring(0, 10) : "",
                        sName, sp.getAmount(), "تسديد دفعة مورد"
                );
            }).toList();
            return new PageImpl<>(items, pr, p.getTotalElements());
        }

        if ("EXPENSE".equals(type)) {
            Page<Expense> p = expenseRepository.findByCommercialRegisterIdIsNullOrderByExpenseDateDesc(pr);
            List<CommercialRegisterDto.UnassignedItem> items = p.getContent().stream().map(exp ->
                    new CommercialRegisterDto.UnassignedItem(
                            "EXPENSE", exp.getId(), exp.getExpenseNumber(),
                            exp.getExpenseDate() != null ? exp.getExpenseDate().toString() : "",
                            exp.getBeneficiary() != null ? exp.getBeneficiary() : "مصروف تشغيلي",
                            exp.getAmount(), exp.getDescription()
                    )
            ).toList();
            return new PageImpl<>(items, pr, p.getTotalElements());
        }

        // Default: SALE
        Page<Sale> p = saleRepository.findByCommercialRegisterIdIsNullOrderByCreatedAtDesc(pr);
        List<CommercialRegisterDto.UnassignedItem> items = p.getContent().stream().map(s -> {
            String cName = s.getCustomerId() != null
                    ? customerRepository.findById(s.getCustomerId()).map(Customer::getName).orElse("عميل نقدي")
                    : "عميل نقدي";
            return new CommercialRegisterDto.UnassignedItem(
                    "SALE", s.getId(), s.getSaleNumber(),
                    s.getCreatedAt() != null ? s.getCreatedAt().toString().substring(0, 10) : "",
                    cName, s.getTotal(), "فاتورة بيع"
            );
        }).toList();

        return new PageImpl<>(items, pr, p.getTotalElements());
    }

    public void assignHistorical(CommercialRegisterDto.AssignHistoricalRequest req, Long userId) {
        CommercialRegister reg = find(req.registerId());
        String type = req.entityType().toUpperCase();

        if ("SALE".equals(type)) {
            Sale s = saleRepository.findById(req.entityId())
                    .orElseThrow(() -> new IllegalArgumentException("Sale not found: " + req.entityId()));
            Long prev = s.getCommercialRegisterId();
            s.setCommercialRegisterId(reg.getId());
            saleRepository.save(s);

            if (s.getJournalEntryId() != null) {
                journalEntryRepository.findById(s.getJournalEntryId()).ifPresent(je -> {
                    je.setCommercialRegisterId(reg.getId());
                    journalEntryRepository.save(je);
                });
            }

            logAssignment("SALE", s.getId(), s.getSaleNumber(), prev, reg.getId(), userId, req.notes());
        } else if ("PURCHASE".equals(type) || "PO".equals(type)) {
            PurchaseOrder po = poRepository.findById(req.entityId())
                    .orElseThrow(() -> new IllegalArgumentException("Purchase order not found: " + req.entityId()));
            Long prev = po.getCommercialRegisterId();
            po.setCommercialRegisterId(reg.getId());
            poRepository.save(po);

            if (po.getJournalEntryId() != null) {
                journalEntryRepository.findById(po.getJournalEntryId()).ifPresent(je -> {
                    je.setCommercialRegisterId(reg.getId());
                    journalEntryRepository.save(je);
                });
            }

            logAssignment("PURCHASE", po.getId(), po.getOrderNumber(), prev, reg.getId(), userId, req.notes());
        } else if ("CUSTOMER_PAYMENT".equals(type)) {
            CustomerPayment cp = customerPaymentRepository.findById(req.entityId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer payment not found: " + req.entityId()));
            Long prev = cp.getCommercialRegisterId();
            cp.setCommercialRegisterId(reg.getId());
            customerPaymentRepository.save(cp);

            if (cp.getJournalEntryId() != null) {
                journalEntryRepository.findById(cp.getJournalEntryId()).ifPresent(je -> {
                    je.setCommercialRegisterId(reg.getId());
                    journalEntryRepository.save(je);
                });
            }

            logAssignment("CUSTOMER_PAYMENT", cp.getId(), cp.getReference(), prev, reg.getId(), userId, req.notes());
        } else if ("SUPPLIER_PAYMENT".equals(type)) {
            SupplierPayment sp = supplierPaymentRepository.findById(req.entityId())
                    .orElseThrow(() -> new IllegalArgumentException("Supplier payment not found: " + req.entityId()));
            Long prev = sp.getCommercialRegisterId();
            sp.setCommercialRegisterId(reg.getId());
            supplierPaymentRepository.save(sp);

            if (sp.getJournalEntryId() != null) {
                journalEntryRepository.findById(sp.getJournalEntryId()).ifPresent(je -> {
                    je.setCommercialRegisterId(reg.getId());
                    journalEntryRepository.save(je);
                });
            }

            logAssignment("SUPPLIER_PAYMENT", sp.getId(), sp.getReference(), prev, reg.getId(), userId, req.notes());
        } else if ("EXPENSE".equals(type)) {
            Expense exp = expenseRepository.findById(req.entityId())
                    .orElseThrow(() -> new IllegalArgumentException("Expense not found: " + req.entityId()));
            Long prev = exp.getCommercialRegisterId();
            exp.setCommercialRegisterId(reg.getId());
            expenseRepository.save(exp);

            if (exp.getJournalEntryId() != null) {
                journalEntryRepository.findById(exp.getJournalEntryId()).ifPresent(je -> {
                    je.setCommercialRegisterId(reg.getId());
                    journalEntryRepository.save(je);
                });
            }

            logAssignment("EXPENSE", exp.getId(), exp.getExpenseNumber(), prev, reg.getId(), userId, req.notes());
        } else {
            throw new IllegalArgumentException("نوع العملية غير معروف: " + type);
        }
    }

    public void batchAssignHistorical(CommercialRegisterDto.BatchAssignHistoricalRequest req, Long userId) {
        if (req.entityIds() == null || req.entityIds().isEmpty()) return;
        for (Long id : req.entityIds()) {
            assignHistorical(new CommercialRegisterDto.AssignHistoricalRequest(
                    req.entityType(), id, req.registerId(), req.notes()
            ), userId);
        }
    }

    private void logAssignment(String entityType, Long entityId, String ref, Long prevId, Long newId, Long userId, String notes) {
        HistoricalDataAssignment hda = HistoricalDataAssignment.builder()
                .entityType(entityType)
                .entityId(entityId)
                .entityReference(ref)
                .previousRegisterId(prevId)
                .newRegisterId(newId)
                .assignedBy(userId)
                .assignedAt(Instant.now())
                .notes(notes)
                .build();
        assignmentRepository.save(hda);

        auditService.log("ASSIGN_REGISTER", entityType, entityId,
                "إسناد العملية التاريخية [" + ref + "] للسجل التجاري ID: " + newId + (notes != null ? " (" + notes + ")" : ""));
    }

    private long countTransactionsForRegister(Long regId) {
        return saleRepository.countByCommercialRegisterId(regId)
                + poRepository.countByCommercialRegisterId(regId)
                + customerPaymentRepository.countByCommercialRegisterId(regId)
                + supplierPaymentRepository.countByCommercialRegisterId(regId)
                + expenseRepository.countByCommercialRegisterId(regId)
                + journalEntryRepository.countByCommercialRegisterId(regId);
    }

    private CommercialRegister find(Long id) {
        return registerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("السجل التجاري غير موجود: " + id));
    }

    private CommercialRegisterDto.Response toResponse(CommercialRegister r) {
        long count = countTransactionsForRegister(r.getId());
        return new CommercialRegisterDto.Response(
                r.getId(), r.getCode(), r.getTradeName(), r.getTradeNameFr(),
                r.getRcNumber(), r.getNifNumber(), r.getNisNumber(), r.getAiNumber(),
                r.getAddress(), r.getCity(), r.getPhone(), r.getEmail(),
                r.getActivityDescription(), r.getTaxRegime(), r.getTvaSubject(),
                r.getDefaultTvaRate(), r.getInvoiceHeaderText(), r.getInvoiceFooterText(),
                r.getInvoicePrefix(), r.getDefaultTemplateId(), r.getLogoUrl(), r.getStampUrl(),
                r.getDefaultThermalPrinter(), r.getDefaultA4Printer(), r.getBankDetails(),
                r.getDesignConfigJson(),
                r.getActive(), r.getDefaultRegister(), count, r.getCreatedAt(), r.getUpdatedAt()
        );
    }

    private String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
