package com.librairiepro.zakat;

import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class ZakatService {

    private final ZakatSettingsRepository settingsRepo;
    private final ZakatRecordRepository recordRepo;
    private final ProductRepository productRepo;
    private final CustomerRepository customerRepo;
    private final SupplierRepository supplierRepo;

    public ZakatService(ZakatSettingsRepository settingsRepo,
                        ZakatRecordRepository recordRepo,
                        ProductRepository productRepo,
                        CustomerRepository customerRepo,
                        SupplierRepository supplierRepo) {
        this.settingsRepo = settingsRepo;
        this.recordRepo = recordRepo;
        this.productRepo = productRepo;
        this.customerRepo = customerRepo;
        this.supplierRepo = supplierRepo;
    }

    @Transactional(readOnly = true)
    public ZakatDtos.SettingsDto getSettings() {
        ZakatSettings s = settingsRepo.findById(1L).orElseGet(() ->
                settingsRepo.save(ZakatSettings.builder().id(1L).build()));
        return toSettingsDto(s);
    }

    public ZakatDtos.SettingsDto updateSettings(ZakatDtos.UpdateSettingsRequest req) {
        ZakatSettings s = settingsRepo.findById(1L).orElseGet(() ->
                ZakatSettings.builder().id(1L).build());

        if (req.nisabGoldGrams() != null) s.setNisabGoldGrams(req.nisabGoldGrams());
        if (req.goldPricePerGram() != null) s.setGoldPricePerGram(req.goldPricePerGram());
        if (req.silverPricePerGram() != null) s.setSilverPricePerGram(req.silverPricePerGram());
        if (req.nisabBasis() != null) s.setNisabBasis(req.nisabBasis());
        if (req.zakatRate() != null) s.setZakatRate(req.zakatRate());
        if (req.countInventory() != null) s.setCountInventory(req.countInventory());
        if (req.countReceivables() != null) s.setCountReceivables(req.countReceivables());
        if (req.countCash() != null) s.setCountCash(req.countCash());
        if (req.countSupplierDebts() != null) s.setCountSupplierDebts(req.countSupplierDebts());

        return toSettingsDto(settingsRepo.save(s));
    }

    @Transactional(readOnly = true)
    public ZakatDtos.EstimateDto estimate(BigDecimal cashValue) {
        if (cashValue == null) cashValue = BigDecimal.ZERO;

        ZakatSettings settings = settingsRepo.findById(1L).orElseGet(() ->
                ZakatSettings.builder().id(1L).build());

        // 1. Inventory value (at sale price)
        BigDecimal inventoryValue = BigDecimal.ZERO;
        List<ZakatDtos.InventoryItemDto> items = new ArrayList<>();
        if (Boolean.TRUE.equals(settings.getCountInventory())) {
            List<Product> products = productRepo.findAll();
            for (Product p : products) {
                if (!Boolean.TRUE.equals(p.getTrackStock())) continue;
                if (p.getCurrentStock() == null || p.getCurrentStock().signum() <= 0) continue;

                BigDecimal qty = p.getCurrentStock();
                BigDecimal cost = p.getCostPrice() != null ? p.getCostPrice() : BigDecimal.ZERO;
                BigDecimal sale = p.getSalePrice() != null ? p.getSalePrice() : BigDecimal.ZERO;
                BigDecimal costVal = qty.multiply(cost).setScale(2, RoundingMode.HALF_UP);
                BigDecimal saleVal = qty.multiply(sale).setScale(2, RoundingMode.HALF_UP);

                inventoryValue = inventoryValue.add(saleVal);
                items.add(new ZakatDtos.InventoryItemDto(
                        p.getId(), p.getName(), p.getSku(),
                        qty, cost, sale, costVal, saleVal));
            }
        }

        // 2. Receivables (customer debts)
        BigDecimal receivablesValue = BigDecimal.ZERO;
        if (Boolean.TRUE.equals(settings.getCountReceivables())) {
            for (Customer c : customerRepo.findAll()) {
                if (c.getCurrentDebt() != null && c.getCurrentDebt().signum() > 0) {
                    receivablesValue = receivablesValue.add(c.getCurrentDebt());
                }
            }
        }

        // 3. Cash value (user input)
        BigDecimal effectiveCash = Boolean.TRUE.equals(settings.getCountCash()) ? cashValue : BigDecimal.ZERO;

        BigDecimal totalAssets = inventoryValue.add(receivablesValue).add(effectiveCash);

        // 4. Liabilities
        BigDecimal supplierDebts = BigDecimal.ZERO;
        if (Boolean.TRUE.equals(settings.getCountSupplierDebts())) {
            for (Supplier s : supplierRepo.findAll()) {
                if (s.getCurrentDebt() != null && s.getCurrentDebt().signum() > 0) {
                    supplierDebts = supplierDebts.add(s.getCurrentDebt());
                }
            }
        }
        BigDecimal totalLiabilities = supplierDebts;

        // 5. Net wealth
        BigDecimal netWealth = totalAssets.subtract(totalLiabilities);
        if (netWealth.signum() < 0) netWealth = BigDecimal.ZERO;

        // 6. Nisab value
        BigDecimal nisabValue;
        if ("SILVER".equals(settings.getNisabBasis())) {
            nisabValue = new BigDecimal("595").multiply(settings.getSilverPricePerGram());
        } else {
            nisabValue = settings.getNisabGoldGrams().multiply(settings.getGoldPricePerGram());
        }
        nisabValue = nisabValue.setScale(2, RoundingMode.HALF_UP);

        // 7. Is above nisab?
        boolean above = netWealth.compareTo(nisabValue) >= 0;

        // 8. Zakat due
        BigDecimal zakatDue = BigDecimal.ZERO;
        if (above && nisabValue.signum() > 0) {
            zakatDue = netWealth.multiply(settings.getZakatRate()).setScale(2, RoundingMode.HALF_UP);
        }

        return new ZakatDtos.EstimateDto(
                inventoryValue, receivablesValue, effectiveCash, totalAssets,
                supplierDebts, totalLiabilities, netWealth, nisabValue,
                nisabValue, settings.getNisabBasis(), above, zakatDue,
                items, items.size());
    }

    public ZakatDtos.RecordDto createRecord(ZakatDtos.CreateRecordRequest req, Long userId) {
        ZakatDtos.EstimateDto est = estimate(req.cashValue());

        ZakatRecord r = ZakatRecord.builder()
                .recordYear(req.recordYear() != null ? req.recordYear() : String.valueOf(LocalDate.now().getYear()))
                .calculationDate(req.calculationDate() != null ? req.calculationDate() : LocalDate.now())
                .inventoryValue(est.inventoryValue())
                .receivablesValue(est.receivablesValue())
                .cashValue(est.cashValue())
                .totalAssets(est.totalAssets())
                .supplierDebts(est.supplierDebts())
                .totalLiabilities(est.totalLiabilities())
                .netWealth(est.netWealth())
                .nisabValue(est.nisabValue())
                .isAboveNisab(est.isAboveNisab())
                .zakatDue(est.zakatDue())
                .zakatPaid(BigDecimal.ZERO)
                .status("DRAFT")
                .createdBy(userId)
                .build();

        return toRecordDto(recordRepo.save(r));
    }

    public ZakatDtos.RecordDto recordPayment(Long id, ZakatDtos.PaymentRequest req) {
        ZakatRecord r = recordRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Zakat record not found"));
        r.setZakatPaid(req.amount());
        r.setPaymentDate(req.paymentDate() != null ? req.paymentDate() : LocalDate.now());
        r.setPaymentNotes(req.notes());
        r.setStatus(req.amount().compareTo(r.getZakatDue()) >= 0 ? "PAID" : "PARTIAL");
        return toRecordDto(recordRepo.save(r));
    }

    public void deleteRecord(Long id) {
        recordRepo.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Page<ZakatDtos.RecordDto> listRecords(int page, int size) {
        Pageable p = PageRequest.of(page, size);
        return recordRepo.findAllByOrderByCalculationDateDesc(p).map(this::toRecordDto);
    }

    private ZakatDtos.SettingsDto toSettingsDto(ZakatSettings s) {
        return new ZakatDtos.SettingsDto(
                s.getNisabGoldGrams(), s.getGoldPricePerGram(), s.getSilverPricePerGram(),
                s.getNisabBasis(), s.getZakatRate(),
                s.getCountInventory(), s.getCountReceivables(), s.getCountCash(), s.getCountSupplierDebts(),
                s.getUpdatedAt());
    }

    private ZakatDtos.RecordDto toRecordDto(ZakatRecord r) {
        return new ZakatDtos.RecordDto(
                r.getId(), r.getRecordYear(), r.getCalculationDate(),
                r.getInventoryValue(), r.getReceivablesValue(), r.getCashValue(),
                r.getTotalAssets(), r.getSupplierDebts(), r.getTotalLiabilities(),
                r.getNetWealth(), r.getNisabValue(), r.getIsAboveNisab(),
                r.getZakatDue(), r.getZakatPaid(), r.getPaymentDate(),
                r.getPaymentNotes(), r.getStatus(), r.getCreatedAt());
    }
}
