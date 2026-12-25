package com.librairiepro.export;

import com.librairiepro.common.csv.CsvUtils;
import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/export")
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'EXPORT_DATA', 'MANAGE_SETTINGS', 'SETTINGS_MANAGE', 'REPORTS_MANAGEMENT_VIEW')")
public class ExportController {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;
    private final SaleRepository saleRepository;

    public ExportController(ProductRepository productRepository,
                            CustomerRepository customerRepository,
                            SupplierRepository supplierRepository,
                            SaleRepository saleRepository) {
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
        this.saleRepository = saleRepository;
    }

    @GetMapping("/products.csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> products() {
        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.row("ID", "SKU", "Barcode", "Name", "NameAr", "Category",
                "Brand", "Unit", "CostPrice", "SalePrice", "WholesalePrice",
                "TaxRate", "Stock", "MinStock", "ISBN", "Author", "Publisher",
                "Language", "Pages", "Year", "Active"));
        for (Product p : productRepository.findAll()) {
            // Force-initialize lazy proxies
            String cat = p.getCategory() != null ? p.getCategory().getName() : "";
            String brand = p.getBrand() != null ? p.getBrand().getName() : "";
            String unit = p.getUnit() != null ? p.getUnit().getName() : "";
            sb.append(CsvUtils.row(
                    p.getId(), p.getSku(), p.getBarcode(), p.getName(), p.getNameAr(),
                    cat, brand, unit,
                    p.getCostPrice(), p.getSalePrice(), p.getWholesalePrice(),
                    p.getTaxRate(), p.getCurrentStock(), p.getMinStock(),
                    p.getIsbn(), p.getAuthor(), p.getPublisher(),
                    p.getLanguage(), p.getPages(), p.getPublicationYear(),
                    p.getActive()
            ));
        }
        return csvResponse("products.csv", sb.toString());
    }

    @GetMapping("/customers.csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> customers() {
        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.row("ID", "Code", "Name", "NameAr", "Phone", "Email",
                "Address", "City", "NIF", "RC", "Type", "CreditLimit", "Debt", "Active"));
        for (Customer c : customerRepository.findAll()) {
            sb.append(CsvUtils.row(
                    c.getId(), c.getCode(), c.getName(), c.getNameAr(),
                    c.getPhone(), c.getEmail(), c.getAddress(), c.getCity(),
                    c.getNif(), c.getRc(), c.getCustomerType(),
                    c.getCreditLimit(), c.getCurrentDebt(), c.getActive()
            ));
        }
        return csvResponse("customers.csv", sb.toString());
    }

    @GetMapping("/suppliers.csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> suppliers() {
        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.row("ID", "Code", "Name", "NameAr", "Phone", "Email",
                "Address", "City", "NIF", "RC", "Debt", "Active"));
        for (Supplier s : supplierRepository.findAll()) {
            sb.append(CsvUtils.row(
                    s.getId(), s.getCode(), s.getName(), s.getNameAr(),
                    s.getPhone(), s.getEmail(), s.getAddress(), s.getCity(),
                    s.getNif(), s.getRc(), s.getCurrentDebt(), s.getActive()
            ));
        }
        return csvResponse("suppliers.csv", sb.toString());
    }

    @GetMapping("/sales.csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> sales() {
        StringBuilder sb = new StringBuilder();
        sb.append(CsvUtils.row("ID", "SaleNumber", "Date", "Customer",
                "Subtotal", "Discount", "Tax", "Total", "Paid", "Change", "Method", "Status"));
        for (Sale s : saleRepository.findAll()) {
            String custName = s.getCustomerId() == null ? "" :
                    customerRepository.findById(s.getCustomerId())
                            .map(Customer::getName).orElse("");
            sb.append(CsvUtils.row(
                    s.getId(), s.getSaleNumber(),
                    s.getCreatedAt() == null ? "" : DATE_FMT.format(s.getCreatedAt().atZone(java.time.ZoneId.systemDefault())),
                    custName,
                    s.getSubtotal(), s.getDiscountAmount(), s.getTaxAmount(),
                    s.getTotal(), s.getPaidAmount(), s.getChangeAmount(),
                    s.getPaymentMethod(), s.getStatus()
            ));
        }
        return csvResponse("sales.csv", sb.toString());
    }

    @GetMapping(value = {"/products.xlsx", "/products"})
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> productsXlsx() throws IOException {
        List<String> headers = Arrays.asList(
                "المعرف", "الرمز (SKU)", "الباركود", "اسم المنتج", "الاسم بالعربية",
                "التصنيف", "العلامة التجارية", "الوحدة", "سعر التكلفة", "سعر البيع",
                "سعر الجملة", "نسبة الضريبة %", "المخزون الحالي", "الحد الأدنى",
                "ISBN", "المؤلف", "دار النشر", "اللغة", "عدد الصفحات", "سنة النشر", "الحالة"
        );
        List<List<Object>> rows = new ArrayList<>();
        for (Product p : productRepository.findAll()) {
            String cat = p.getCategory() != null ? p.getCategory().getName() : "—";
            String brand = p.getBrand() != null ? p.getBrand().getName() : "—";
            String unit = p.getUnit() != null ? p.getUnit().getName() : "—";
            rows.add(Arrays.asList(
                    p.getId(),
                    p.getSku() != null ? p.getSku() : "—",
                    p.getBarcode() != null ? p.getBarcode() : "—",
                    p.getName() != null ? p.getName() : "—",
                    p.getNameAr() != null ? p.getNameAr() : "—",
                    cat, brand, unit,
                    p.getCostPrice() != null ? p.getCostPrice() : 0.0,
                    p.getSalePrice() != null ? p.getSalePrice() : 0.0,
                    p.getWholesalePrice() != null ? p.getWholesalePrice() : 0.0,
                    p.getTaxRate() != null ? p.getTaxRate() : 0.0,
                    p.getCurrentStock() != null ? p.getCurrentStock() : 0.0,
                    p.getMinStock() != null ? p.getMinStock() : 0.0,
                    p.getIsbn() != null ? p.getIsbn() : "—",
                    p.getAuthor() != null ? p.getAuthor() : "—",
                    p.getPublisher() != null ? p.getPublisher() : "—",
                    p.getLanguage() != null ? p.getLanguage() : "—",
                    p.getPages() != null ? p.getPages() : 0,
                    p.getPublicationYear() != null ? p.getPublicationYear() : 0,
                    Boolean.TRUE.equals(p.getActive()) ? "نشط" : "معطل"
            ));
        }
        byte[] bytes = XlsxGenerator.generateTableXlsx("المنتجات", "قائمة المنتجات والمواد المخزنية", "تصدير أصلي لنظام LibrairiePro", headers, rows);
        return xlsxResponse("products.xlsx", bytes);
    }

    @GetMapping(value = {"/customers.xlsx", "/customers"})
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> customersXlsx() throws IOException {
        List<String> headers = Arrays.asList(
                "المعرف", "رمز العميل", "الاسم الكامل", "الاسم بالعربية", "الهاتف",
                "البريد الإلكتروني", "العنوان", "المدينة", "رقم التعريف الجبائي (NIF)",
                "السجل التجاري (RC)", "نوع العميل", "سقف الائتمان (د.ج)", "الرصيد / الذمة الحالية (د.ج)", "الحالة"
        );
        List<List<Object>> rows = new ArrayList<>();
        for (Customer c : customerRepository.findAll()) {
            rows.add(Arrays.asList(
                    c.getId(),
                    c.getCode() != null ? c.getCode() : "—",
                    c.getName() != null ? c.getName() : "—",
                    c.getNameAr() != null ? c.getNameAr() : "—",
                    c.getPhone() != null ? c.getPhone() : "—",
                    c.getEmail() != null ? c.getEmail() : "—",
                    c.getAddress() != null ? c.getAddress() : "—",
                    c.getCity() != null ? c.getCity() : "—",
                    c.getNif() != null ? c.getNif() : "—",
                    c.getRc() != null ? c.getRc() : "—",
                    c.getCustomerType() != null ? c.getCustomerType() : "—",
                    c.getCreditLimit() != null ? c.getCreditLimit() : 0.0,
                    c.getCurrentDebt() != null ? c.getCurrentDebt() : 0.0,
                    Boolean.TRUE.equals(c.getActive()) ? "نشط" : "معطل"
            ));
        }
        byte[] bytes = XlsxGenerator.generateTableXlsx("العملاء", "سجل العملاء والزبائن", "تصدير أصلي لنظام LibrairiePro", headers, rows);
        return xlsxResponse("customers.xlsx", bytes);
    }

    @GetMapping(value = {"/suppliers.xlsx", "/suppliers"})
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> suppliersXlsx() throws IOException {
        List<String> headers = Arrays.asList(
                "المعرف", "رمز المورد", "اسم المورد / الشركة", "الاسم بالعربية", "الهاتف",
                "البريد الإلكتروني", "العنوان", "المدينة", "رقم التعريف الجبائي (NIF)",
                "السجل التجاري (RC)", "الرصيد / الذمة المستحقة (د.ج)", "الحالة"
        );
        List<List<Object>> rows = new ArrayList<>();
        for (Supplier s : supplierRepository.findAll()) {
            rows.add(Arrays.asList(
                    s.getId(),
                    s.getCode() != null ? s.getCode() : "—",
                    s.getName() != null ? s.getName() : "—",
                    s.getNameAr() != null ? s.getNameAr() : "—",
                    s.getPhone() != null ? s.getPhone() : "—",
                    s.getEmail() != null ? s.getEmail() : "—",
                    s.getAddress() != null ? s.getAddress() : "—",
                    s.getCity() != null ? s.getCity() : "—",
                    s.getNif() != null ? s.getNif() : "—",
                    s.getRc() != null ? s.getRc() : "—",
                    s.getCurrentDebt() != null ? s.getCurrentDebt() : 0.0,
                    Boolean.TRUE.equals(s.getActive()) ? "نشط" : "معطل"
            ));
        }
        byte[] bytes = XlsxGenerator.generateTableXlsx("الموردون", "سجل الموردين ودور النشر", "تصدير أصلي لنظام LibrairiePro", headers, rows);
        return xlsxResponse("suppliers.xlsx", bytes);
    }

    @GetMapping(value = {"/sales.xlsx", "/sales"})
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> salesXlsx() throws IOException {
        List<String> headers = Arrays.asList(
                "المعرف", "رقم الفاتورة", "التاريخ والوقت", "العميل",
                "المجموع الصافي HT (د.ج)", "الخصم التجاري (د.ج)", "الرسم TVA (د.ج)",
                "الإجمالي العام TTC (د.ج)", "المبلغ المدفوع (د.ج)", "المتبقي / الفكة (د.ج)",
                "طريقة الدفع", "حالة الفاتورة"
        );
        List<List<Object>> rows = new ArrayList<>();
        for (Sale s : saleRepository.findAll()) {
            String custName = s.getCustomerId() == null ? "عميل نقدي" :
                    customerRepository.findById(s.getCustomerId())
                            .map(Customer::getName).orElse("عميل نقدي");
            rows.add(Arrays.asList(
                    s.getId(),
                    s.getSaleNumber() != null ? s.getSaleNumber() : "—",
                    s.getCreatedAt() == null ? "" : DATE_FMT.format(s.getCreatedAt().atZone(java.time.ZoneId.systemDefault())),
                    custName,
                    s.getSubtotal() != null ? s.getSubtotal() : 0.0,
                    s.getDiscountAmount() != null ? s.getDiscountAmount() : 0.0,
                    s.getTaxAmount() != null ? s.getTaxAmount() : 0.0,
                    s.getTotal() != null ? s.getTotal() : 0.0,
                    s.getPaidAmount() != null ? s.getPaidAmount() : 0.0,
                    s.getChangeAmount() != null ? s.getChangeAmount() : 0.0,
                    s.getPaymentMethod() != null ? s.getPaymentMethod() : "نقدي",
                    s.getStatus() != null ? s.getStatus() : "—"
            ));
        }
        byte[] bytes = XlsxGenerator.generateTableXlsx("المبيعات", "سجل المبيعات وفواتير الصندوق", "تصدير أصلي لنظام LibrairiePro", headers, rows);
        return xlsxResponse("sales.xlsx", bytes);
    }

    private ResponseEntity<byte[]> xlsxResponse(String filename, byte[] bytes) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"");
        return ResponseEntity.ok().headers(headers).body(bytes);
    }

    private ResponseEntity<byte[]> csvResponse(String filename, String content) {
        byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
        headers.set(HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"" + filename + "\"");
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
