package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.Account;
import com.librairiepro.accounting.domain.AccountingPeriod;
import com.librairiepro.accounting.domain.AccountingSetting;
import com.librairiepro.accounting.domain.FiscalYear;
import com.librairiepro.accounting.repository.AccountRepository;
import com.librairiepro.accounting.repository.AccountingPeriodRepository;
import com.librairiepro.accounting.repository.AccountingSettingRepository;
import com.librairiepro.accounting.repository.FiscalYearRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Component
@Order(10)
public class AccountingDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AccountingDataInitializer.class);

    private final AccountRepository accountRepository;
    private final FiscalYearRepository fiscalYearRepository;
    private final AccountingPeriodRepository periodRepository;
    private final AccountingSettingRepository settingRepository;
    private final com.librairiepro.registers.CommercialRegisterRepository registerRepository;
    private final com.librairiepro.inventory.WarehouseRepository warehouseRepository;

    public AccountingDataInitializer(AccountRepository accountRepository,
                                     FiscalYearRepository fiscalYearRepository,
                                     AccountingPeriodRepository periodRepository,
                                     AccountingSettingRepository settingRepository,
                                     com.librairiepro.registers.CommercialRegisterRepository registerRepository,
                                     com.librairiepro.inventory.WarehouseRepository warehouseRepository) {
        this.accountRepository = accountRepository;
        this.fiscalYearRepository = fiscalYearRepository;
        this.periodRepository = periodRepository;
        this.settingRepository = settingRepository;
        this.registerRepository = registerRepository;
        this.warehouseRepository = warehouseRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ensureAccounts();
        ensureCommercialRegisters();
        ensureWarehouses();
        ensureFiscalYear();
        ensureSettings();
    }

    private void ensureAccounts() {
        if (accountRepository.count() > 0) return;

        log.info("AccountingDataInitializer: Seeding core SCF Chart of Accounts...");
        List<Account> defaults = List.of(
                // Class 1
                Account.builder().accountCode("101000").nameAr("رأس مال المؤسسة").nameFr("Capital de l'entreprise").accountClass(1).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("120000").nameAr("نتيجة الدورة المالية (ربح)").nameFr("Résultat de l'exercice (Bénéfice)").accountClass(1).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("129000").nameAr("نتيجة الدورة المالية (خسارة)").nameFr("Résultat de l'exercice (Perte)").accountClass(1).normalBalance("DEBIT").active(true).build(),

                // Class 2
                Account.builder().accountCode("218200").nameAr("معدات الإعلام الآلي والطابعات").nameFr("Matériel informatique et imprimantes").accountClass(2).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("218300").nameAr("آلات النسخ والطباعة والتجليد").nameFr("Photocopieurs et matériel de reliure").accountClass(2).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("281820").nameAr("اهتلاك معدات الإعلام الآلي").nameFr("Amortissement matériel informatique").accountClass(2).normalBalance("CREDIT").active(true).build(),

                // Class 3
                Account.builder().accountCode("301000").nameAr("مخزون الكتب والمراجع").nameFr("Stocks de livres et manuels").accountClass(3).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("302000").nameAr("مخزون الأدوات المدرسية والقرطاسية").nameFr("Stocks de fournitures et papeterie").accountClass(3).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("322000").nameAr("مخزون لوازم الطباعة والورق").nameFr("Consommables d'impression et papier").accountClass(3).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("380000").nameAr("مشتريات البضائع المخزنة (وسيط)").nameFr("Achats de marchandises stockées").accountClass(3).normalBalance("DEBIT").active(true).build(),

                // Class 4
                Account.builder().accountCode("401000").nameAr("الموردون (بضائع وخدمات)").nameFr("Fournisseurs de stocks et services").accountClass(4).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("411000").nameAr("الزبائن والعملاء").nameFr("Clients").accountClass(4).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("419000").nameAr("الزبائن الدائنون والتسبيقات").nameFr("Clients créditeurs et avances").accountClass(4).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("421000").nameAr("المستخدمون - الأجور المستحقة").nameFr("Personnel - Rémunérations dues").accountClass(4).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("444000").nameAr("الدولة - الضرائب والرسوم / IFU").nameFr("Etat - Impôts et taxes / IFU").accountClass(4).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("445600").nameAr("الرسم على القيمة المضافة المسترجع").nameFr("TVA déductible sur achats").accountClass(4).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("445700").nameAr("الرسم على القيمة المضافة المحصل").nameFr("TVA collectée sur ventes").accountClass(4).normalBalance("CREDIT").active(true).build(),

                // Class 5
                Account.builder().accountCode("512000").nameAr("البنك (حساب جاري)").nameFr("Banque (Compte courant)").accountClass(5).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("531000").nameAr("الصندوق الرئيسي").nameFr("Caisse principale").accountClass(5).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("531100").nameAr("صندوق نقطة البيع (POS)").nameFr("Caisse POS").accountClass(5).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("581000").nameAr("التحويلات المالية الداخلية").nameFr("Virements internes").accountClass(5).normalBalance("DEBIT").active(true).build(),

                // Class 6
                Account.builder().accountCode("600100").nameAr("مشتريات الكتب المباعة (تكلفة المبيعات)").nameFr("Achats vendus de livres").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("600200").nameAr("مشتريات القرطاسية المباعة (تكلفة المبيعات)").nameFr("Achats vendus de papeterie").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("602000").nameAr("مستهلكات الطباعة والتصوير المستعملة").nameFr("Consommables utilisés (Papier, Toner)").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("613000").nameAr("إيجار المحل التجاري").nameFr("Locations immobilières").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("615000").nameAr("الصيانة والإصلاحات للعتاد").nameFr("Entretien et réparations du matériel").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("626000").nameAr("مصاريف الاتصالات والإنترنت").nameFr("Frais de télécommunications").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("627000").nameAr("العمولات والمصاريف المصرفية").nameFr("Services bancaires et assimilés").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("635000").nameAr("الرسوم والضرائب التشغيلية").nameFr("Impôts, taxes et versements assimilés").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("641000").nameAr("أجور ورواتب المستخدمين").nameFr("Rémunérations du personnel").accountClass(6).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("681000").nameAr("مخصصات الاهتلاكات والمؤونات").nameFr("Dotations aux amortissements").accountClass(6).normalBalance("DEBIT").active(true).build(),

                // Class 7
                Account.builder().accountCode("700100").nameAr("مبيعات الكتب والمراجع").nameFr("Ventes de livres et manuels").accountClass(7).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("700200").nameAr("مبيعات القرطاسية والأدوات").nameFr("Ventes de fournitures et papeterie").accountClass(7).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("704100").nameAr("خدمات النسخ والتصوير (فوتوكوبي)").nameFr("Prestations de photocopie").accountClass(7).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("704200").nameAr("خدمات الطباعة والمسح الضوئي").nameFr("Prestations d'impression et scan").accountClass(7).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("704300").nameAr("خدمات التجليد والتغليف والتنسيق").nameFr("Prestations de reliure et finition").accountClass(7).normalBalance("CREDIT").active(true).build(),
                Account.builder().accountCode("709000").nameAr("التخفيضات والخصومات الممنوحة للزبائن").nameFr("Rabais, remises et ristournes accordés").accountClass(7).normalBalance("DEBIT").active(true).build(),
                Account.builder().accountCode("758000").nameAr("إيرادات تسيير جارية أخرى").nameFr("Autres produits de gestion courante").accountClass(7).normalBalance("CREDIT").active(true).build()
        );
        accountRepository.saveAll(defaults);
    }

    private void ensureFiscalYear() {
        int year = LocalDate.now().getYear();
        String yearName = "السنة المالية " + year;
        if (fiscalYearRepository.findByName(yearName).isPresent()) return;

        FiscalYear fy = FiscalYear.builder()
                .name(yearName)
                .startDate(LocalDate.of(year, 1, 1))
                .endDate(LocalDate.of(year, 12, 31))
                .closed(false)
                .build();
        FiscalYear savedFy = fiscalYearRepository.save(fy);

        String[] monthsAr = {"يناير", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"};
        for (int m = 1; m <= 12; m++) {
            LocalDate start = LocalDate.of(year, m, 1);
            LocalDate end = start.plusMonths(1).minusDays(1);
            String name = monthsAr[m - 1] + " " + year;

            AccountingPeriod p = AccountingPeriod.builder()
                    .fiscalYear(savedFy)
                    .periodNumber(m)
                    .name(name)
                    .startDate(start)
                    .endDate(end)
                    .closed(false)
                    .build();
            periodRepository.save(p);
        }
    }

    private void ensureSettings() {
        ensureSetting("account.sales.default", "700200", "حساب مبيعات القرطاسية والأدوات الافتراضي");
        ensureSetting("account.sales.books", "700100", "حساب مبيعات الكتب والمراجع");
        ensureSetting("account.sales.services", "704100", "حساب إيرادات خدمات الطباعة والتصوير");
        ensureSetting("account.discount.granted", "709000", "حساب الخصومات والتخفيضات الممنوحة");
        ensureSetting("account.cogs.default", "600200", "حساب تكلفة البضاعة المباعة (القرطاسية)");
        ensureSetting("account.cogs.books", "600100", "حساب تكلفة البضاعة المباعة (الكتب)");
        ensureSetting("account.inventory.default", "302000", "حساب مخزون القرطاسية والأدوات");
        ensureSetting("account.inventory.books", "301000", "حساب مخزون الكتب والمراجع");
        ensureSetting("account.purchases.default", "380000", "حساب مشتريات البضائع المخزنة الوسيط");
        ensureSetting("account.customer.default", "411000", "حساب الزبائن والعملاء");
        ensureSetting("account.supplier.default", "401000", "حساب الموردين");
        ensureSetting("account.cash.default", "531100", "حساب صندوق نقطة البيع");
        ensureSetting("account.bank.default", "512000", "حساب البنك الرئيسي");
        ensureSetting("account.vat.collected", "445700", "حساب رسم القيمة المضافة المحصل على المبيعات");
        ensureSetting("account.vat.deductible", "445600", "حساب رسم القيمة المضافة المسترجع على المشتريات");
        ensureSetting("accounting.auto_post", "true", "تفعيل الترحيل المحاسبي الآلي عند إنشاء الفواتير");
    }

    private void ensureSetting(String key, String value, String desc) {
        if (settingRepository.findBySettingKey(key).isEmpty()) {
            settingRepository.save(new AccountingSetting(key, value, desc));
        }
    }

    private void ensureCommercialRegisters() {
        if (registerRepository.count() > 0) return;
        log.info("AccountingDataInitializer: Seeding 8 Algerian Commercial Registers...");

        var defaults = List.of(
            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-01").tradeName("مكتبة ومطبعة النجاح").rcNumber("16/00-1234567A20")
                .nifNumber("002016012345678").nisNumber("123456789012345").aiNumber("16012345678")
                .address("حي المستقبل، المنيعة، الجزائر").phone("0542562194").email("contact@elnadjah.dz")
                .activityDescription("بيع الكتب المدرسية، الأدوات واللوازم المدرسية والمكتبية، وخدمات الطباعة الورقية والتجليد")
                .invoicePrefix("R1")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(true).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-02").tradeName("مكتبة النور للطباعة والنشر").rcNumber("16/00-2345678B20")
                .nifNumber("002016023456789").nisNumber("234567890123456").aiNumber("16023456789")
                .address("شارع الأمير عبد القادر، المنيعة").phone("0542562195")
                .activityDescription("طباعة ونشر وتوزيع المطبوعات واللافتات والوسائط الإشهارية")
                .invoicePrefix("R2")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-03").tradeName("مؤسسة الأمل للخدمات الرقمية والإعلام الآلي").rcNumber("16/00-3456789C20")
                .nifNumber("002016034567890").nisNumber("345678901234567").aiNumber("16034567890")
                .address("وسط المدينة، المنيعة").phone("0542562196")
                .activityDescription("بيع عتاد ولوازم الإعلام الآلي، صيانة أجهزة الحاسوب والشبكات، بيع البرمجيات")
                .invoicePrefix("R3")
                .taxRegime("REEL").tvaSubject(true).defaultTvaRate(new java.math.BigDecimal("19.00")).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-04").tradeName("دار الضياء للكتاب والتوزيع").rcNumber("16/00-4567890D20")
                .nifNumber("002016045678901").nisNumber("456789012345678").aiNumber("16045678901")
                .address("حي النصر، المنيعة").phone("0542562197")
                .activityDescription("تجارة الجملة للكتب والمطبوعات والمراجع الجامعية والعلمية")
                .invoicePrefix("R4")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-05").tradeName("مكتبة الفلاح للقرطاسية المدرسية").rcNumber("16/00-5678901E20")
                .nifNumber("002016056789012").nisNumber("567890123456789").aiNumber("16056789012")
                .address("حي الهدى، المنيعة").phone("0542562198")
                .activityDescription("تجارة التجزئة في الأدوات المدرسية واللوازم المكتبية والوراقة")
                .invoicePrefix("R5")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-06").tradeName("مركز الإشعاع للتصوير والسحب السريع").rcNumber("16/00-6789012F20")
                .nifNumber("002016067890123").nisNumber("678901234567890").aiNumber("16067890123")
                .address("قرب المركز الجامعي، المنيعة").phone("0542562199")
                .activityDescription("النسخ السريع، سحب وتكبير المخططات، خدمات التصوير الفوتوغرافي والرقمي")
                .invoicePrefix("R6")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-07").tradeName("مؤسسة الترقية للمكتبيات وتجهيز المكاتب").rcNumber("16/00-7890123G20")
                .nifNumber("002016078901234").nisNumber("789012345678901").aiNumber("16078901234")
                .address("المنطقة الحرفية، المنيعة").phone("0542562190")
                .activityDescription("تجارة أثاث المكاتب والمعدات الإدارية وتجهيزات قاعات المؤتمرات")
                .invoicePrefix("R7")
                .taxRegime("REEL").tvaSubject(true).defaultTvaRate(new java.math.BigDecimal("19.00")).active(true).defaultRegister(false).build(),

            com.librairiepro.registers.CommercialRegister.builder()
                .code("CR-08").tradeName("مكتبة المستقبل والوسائط المتعددة").rcNumber("16/00-8901234H20")
                .nifNumber("002016089012345").nisNumber("890123456789012").aiNumber("16089012345")
                .address("حي الزهور، المنيعة").phone("0542562191")
                .activityDescription("بيع الألعاب التعليمية والوسائط المتعددة والكتب الإلكترونية والمستلزمات الفنية")
                .invoicePrefix("R8")
                .taxRegime("IFU").tvaSubject(false).active(true).defaultRegister(false).build()
        );

        registerRepository.saveAll(defaults);
    }

    private void ensureWarehouses() {
        if (warehouseRepository.count() > 0) return;
        log.info("AccountingDataInitializer: Seeding default warehouses...");
        com.librairiepro.inventory.Warehouse main = com.librairiepro.inventory.Warehouse.builder()
                .name("المستودع الرئيسي")
                .code("WH-MAIN")
                .address("المقر الرئيسي للمؤسسة")
                .isDefault(true)
                .active(true)
                .build();
        warehouseRepository.save(main);

        com.librairiepro.inventory.Warehouse store1 = com.librairiepro.inventory.Warehouse.builder()
                .name("المحل رقم 1")
                .code("STORE-01")
                .address("نقطة البيع رقم 1")
                .isDefault(false)
                .active(true)
                .build();
        warehouseRepository.save(store1);
    }
}

