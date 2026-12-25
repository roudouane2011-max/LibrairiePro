package com.librairiepro.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Native OpenXML (.xlsx) Spreadsheet Generator.
 * Creates standard Microsoft Excel 2007-2024 (.xlsx) workbooks without external dependencies.
 * Includes RTL sheet orientation, column styling, numeric formats, and totals row.
 */
public class XlsxGenerator {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    public record InventoryRow(
            String sku,
            String barcode,
            String name,
            String category,
            String warehouse,
            double currentStock,
            double minStock,
            double costPrice,
            double salePrice,
            double totalCostValue,
            double totalSaleValue,
            String status
    ) {}

    public static byte[] generateInventoryXlsx(String warehouseName, String searchQuery, List<InventoryRow> rows) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {

            // 1. [Content_Types].xml
            addZipEntry(zos, "[Content_Types].xml", buildContentTypesXml());

            // 2. _rels/.rels
            addZipEntry(zos, "_rels/.rels", buildRootRelsXml());

            // 3. xl/_rels/workbook.xml.rels
            addZipEntry(zos, "xl/_rels/workbook.xml.rels", buildWorkbookRelsXml());

            // 4. xl/workbook.xml
            addZipEntry(zos, "xl/workbook.xml", buildWorkbookXml("Ø§Ù„Ù…Ø®Ø²ÙˆÙ†"));

            // 5. xl/styles.xml
            addZipEntry(zos, "xl/styles.xml", buildStylesXml());

            // 6. xl/worksheets/sheet1.xml
            addZipEntry(zos, "xl/worksheets/sheet1.xml", buildSheetXml(warehouseName, searchQuery, rows));
        }
        return baos.toByteArray();
    }

    public static byte[] generateTableXlsx(String sheetName, String title, String subtitle, List<String> headers, List<List<Object>> rows) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {
            addZipEntry(zos, "[Content_Types].xml", buildContentTypesXml());
            addZipEntry(zos, "_rels/.rels", buildRootRelsXml());
            addZipEntry(zos, "xl/_rels/workbook.xml.rels", buildWorkbookRelsXml());
            addZipEntry(zos, "xl/workbook.xml", buildWorkbookXml(sheetName != null && !sheetName.isBlank() ? sheetName : "Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª"));
            addZipEntry(zos, "xl/styles.xml", buildStylesXml());
            addZipEntry(zos, "xl/worksheets/sheet1.xml", buildGenericSheetXml(title, subtitle, headers, rows));
        }
        return baos.toByteArray();
    }

    private static void addZipEntry(ZipOutputStream zos, String path, String content) throws IOException {
        ZipEntry entry = new ZipEntry(path);
        zos.putNextEntry(entry);
        byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
        zos.write(bytes, 0, bytes.length);
        zos.closeEntry();
    }

    private static String buildContentTypesXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                  <Default Extension="xml" ContentType="application/xml"/>
                  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
                </Types>
                """;
    }

    private static String buildRootRelsXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
                </Relationships>
                """;
    }

    private static String buildWorkbookRelsXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
                  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
                </Relationships>
                """;
    }

    private static String buildWorkbookXml(String sheetName) {
        String name = escapeXml(sheetName != null && !sheetName.isBlank() ? sheetName : "Sheet1");
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n" +
                "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">\n" +
                "  <sheets>\n" +
                "    <sheet name=\"" + name + "\" sheetId=\"1\" r:id=\"rId1\"/>\n" +
                "  </sheets>\n" +
                "</workbook>\n";
    }

    private static String buildStylesXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                  <numFmts count="2">
                    <numFmt numFmtId="164" formatCode="#,##0.00"/>
                    <numFmt numFmtId="165" formatCode="#,##0.000"/>
                  </numFmts>
                  <fonts count="4">
                    <font><name val='Almarai'/><sz val="11"/><color rgb="FF0F172A"/></font>
                    <font><b/><name val='Almarai'/><sz val="14"/><color rgb="FF1E293B"/></font>
                    <font><b/><name val='Almarai'/><sz val="11"/><color rgb="FFFFFFFF"/></font>
                    <font><b/><name val='Almarai'/><sz val="11"/><color rgb="FF0F172A"/></font>
                  </fonts>
                  <fills count="4">
                    <fill><patternFill patternType="none"/></fill>
                    <fill><patternFill patternType="gray125"/></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FF1E40AF"/></patternFill></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
                  </fills>
                  <borders count="2">
                    <border><left/><right/><top/><bottom/><diagonal/></border>
                    <border>
                      <left style="thin"><color rgb="FFE2E8F0"/></left>
                      <right style="thin"><color rgb="FFE2E8F0"/></right>
                      <top style="thin"><color rgb="FFE2E8F0"/></top>
                      <bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
                    </border>
                  </borders>
                  <cellStyleXfs count="1">
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
                  </cellStyleXfs>
                  <cellXfs count="6">
                    <!-- 0: Regular text -->
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
                    <!-- 1: Title -->
                    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
                    <!-- 2: Header (blue fill, white bold text) -->
                    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
                      <alignment horizontal="center" vertical="center" wrapText="1"/>
                    </xf>
                    <!-- 3: Decimal 2 places (currency) -->
                    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">
                      <alignment horizontal="right"/>
                    </xf>
                    <!-- 4: Decimal 3 places (quantity) -->
                    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1">
                      <alignment horizontal="right"/>
                    </xf>
                    <!-- 5: Totals row (light gray fill, bold, 2 decimals) -->
                    <xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1">
                      <alignment horizontal="right"/>
                    </xf>
                  </cellXfs>
                </styleSheet>
                """;
    }

    private static String buildSheetXml(String warehouseName, String searchQuery, List<InventoryRow> rows) {
        StringBuilder sb = new StringBuilder();
        sb.append("""
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                  <sheetViews>
                    <sheetView tabSelected="1" workbookViewId="0" rightToLeft="1"/>
                  </sheetViews>
                  <sheetFormatPr defaultRowHeight="20"/>
                  <cols>
                    <col min="1" max="1" width="16" customWidth="1"/>
                    <col min="2" max="2" width="18" customWidth="1"/>
                    <col min="3" max="3" width="32" customWidth="1"/>
                    <col min="4" max="4" width="18" customWidth="1"/>
                    <col min="5" max="5" width="22" customWidth="1"/>
                    <col min="6" max="6" width="14" customWidth="1"/>
                    <col min="7" max="7" width="14" customWidth="1"/>
                    <col min="8" max="8" width="16" customWidth="1"/>
                    <col min="9" max="9" width="16" customWidth="1"/>
                    <col min="10" max="10" width="18" customWidth="1"/>
                    <col min="11" max="11" width="18" customWidth="1"/>
                    <col min="12" max="12" width="14" customWidth="1"/>
                  </cols>
                  <sheetData>
                """);

        // Row 1: Title
        String nowStr = LocalDateTime.now().format(DATE_FMT);
        sb.append("<row r=\"1\" ht=\"28\">")
                .append("<c r=\"A1\" s=\"1\" t=\"inlineStr\"><is><t>ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ù…Ø®Ø²ÙˆÙ† â€” LibrairiePro</t></is></c>")
                .append("</row>\n");

        // Row 2: Metadata / Filters
        String metaText = "Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹: " + (warehouseName == null || warehouseName.isBlank() ? "Ø¬Ù…ÙŠØ¹ Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹Ø§Øª" : warehouseName)
                + " | ØªØ§Ø±ÙŠØ® Ø§Ù„ØªÙ‚Ø±ÙŠØ±: " + nowStr
                + (searchQuery != null && !searchQuery.isBlank() ? " | Ø§Ù„Ø¨Ø­Ø«: " + searchQuery : "");
        sb.append("<row r=\"2\" ht=\"20\">")
                .append("<c r=\"A2\" s=\"0\" t=\"inlineStr\"><is><t>").append(escapeXml(metaText)).append("</t></is></c>")
                .append("</row>\n");

        // Row 4: Column Headers
        int rowIdx = 4;
        sb.append("<row r=\"").append(rowIdx).append("\" ht=\"26\">\n");
        String[] headers = {
                "Ø±Ù…Ø² Ø§Ù„Ù…Ù†ØªØ¬ (SKU)", "Ø§Ù„Ø¨Ø§Ø±ÙƒÙˆØ¯", "Ø§Ø³Ù… Ø§Ù„Ù…Ù†ØªØ¬", "Ø§Ù„ÙØ¦Ø©", "Ø§Ù„Ù…Ø³ØªÙˆØ¯Ø¹",
                "Ø§Ù„ÙƒÙ…ÙŠØ© Ø§Ù„Ø­Ø§Ù„ÙŠØ©", "Ø§Ù„Ø­Ø¯ Ø§Ù„Ø£Ø¯Ù†Ù‰", "Ø³Ø¹Ø± Ø§Ù„Ø´Ø±Ø§Ø¡ (Ø¯.Ø¬)", "Ø³Ø¹Ø± Ø§Ù„Ø¨ÙŠØ¹ (Ø¯.Ø¬)",
                "Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø´Ø±Ø§Ø¡ (Ø¯.Ø¬)", "Ù‚ÙŠÙ…Ø© Ø§Ù„Ù…Ø®Ø²ÙˆÙ† Ø¨ÙŠØ¹ (Ø¯.Ø¬)", "Ø§Ù„Ø­Ø§Ù„Ø©"
        };
        for (int c = 0; c < headers.length; c++) {
            String colRef = getColumnLetter(c + 1) + rowIdx;
            sb.append("<c r=\"").append(colRef).append("\" s=\"2\" t=\"inlineStr\"><is><t>")
                    .append(escapeXml(headers[c]))
                    .append("</t></is></c>");
        }
        sb.append("</row>\n");

        // Data Rows
        double totalQty = 0;
        double totalCostVal = 0;
        double totalSaleVal = 0;

        for (InventoryRow r : rows) {
            rowIdx++;
            totalQty += r.currentStock();
            totalCostVal += r.totalCostValue();
            totalSaleVal += r.totalSaleValue();

            sb.append("<row r=\"").append(rowIdx).append("\">\n");
            sb.append(cellStr("A" + rowIdx, r.sku(), 0));
            sb.append(cellStr("B" + rowIdx, r.barcode() == null ? "â€”" : r.barcode(), 0));
            sb.append(cellStr("C" + rowIdx, r.name(), 0));
            sb.append(cellStr("D" + rowIdx, r.category() == null ? "â€”" : r.category(), 0));
            sb.append(cellStr("E" + rowIdx, r.warehouse() == null ? "â€”" : r.warehouse(), 0));
            sb.append(cellNum("F" + rowIdx, r.currentStock(), 4)); // qty format
            sb.append(cellNum("G" + rowIdx, r.minStock(), 4));
            sb.append(cellNum("H" + rowIdx, r.costPrice(), 3)); // currency format
            sb.append(cellNum("I" + rowIdx, r.salePrice(), 3));
            sb.append(cellNum("J" + rowIdx, r.totalCostValue(), 3));
            sb.append(cellNum("K" + rowIdx, r.totalSaleValue(), 3));
            sb.append(cellStr("L" + rowIdx, r.status(), 0));
            sb.append("</row>\n");
        }

        // Totals Row
        rowIdx++;
        sb.append("<row r=\"").append(rowIdx).append("\" ht=\"24\">\n");
        sb.append("<c r=\"A").append(rowIdx).append("\" s=\"5\" t=\"inlineStr\"><is><t>Ø§Ù„Ù…Ø¬Ù…ÙˆØ¹ Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ</t></is></c>");
        sb.append("<c r=\"B").append(rowIdx).append("\" s=\"5\" t=\"inlineStr\"><is><t>").append(rows.size()).append(" Ù…Ø§Ø¯Ø©</t></is></c>");
        sb.append("<c r=\"C").append(rowIdx).append("\" s=\"5\"/>");
        sb.append("<c r=\"D").append(rowIdx).append("\" s=\"5\"/>");
        sb.append("<c r=\"E").append(rowIdx).append("\" s=\"5\"/>");
        sb.append(cellNum("F" + rowIdx, totalQty, 5));
        sb.append("<c r=\"G").append(rowIdx).append("\" s=\"5\"/>");
        sb.append("<c r=\"H").append(rowIdx).append("\" s=\"5\"/>");
        sb.append("<c r=\"I").append(rowIdx).append("\" s=\"5\"/>");
        sb.append(cellNum("J" + rowIdx, totalCostVal, 5));
        sb.append(cellNum("K" + rowIdx, totalSaleVal, 5));
        sb.append("<c r=\"L").append(rowIdx).append("\" s=\"5\"/>");
        sb.append("</row>\n");

        sb.append("  </sheetData>\n");
        sb.append("  <autoFilter ref=\"A4:L").append(rowIdx - 1).append("\"/>\n");
        sb.append("</worksheet>\n");

        return sb.toString();
    }

    private static String buildGenericSheetXml(String title, String subtitle, List<String> headers, List<List<Object>> rows) {
        StringBuilder sb = new StringBuilder();
        int colCount = headers != null ? headers.size() : 1;
        String nowStr = LocalDateTime.now().format(DATE_FMT);

        sb.append("""
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                  <sheetViews>
                    <sheetView tabSelected="1" workbookViewId="0" rightToLeft="1"/>
                  </sheetViews>
                  <sheetFormatPr defaultRowHeight="20"/>
                  <cols>
                """);

        for (int c = 1; c <= colCount; c++) {
            sb.append("    <col min=\"").append(c).append("\" max=\"").append(c)
                    .append("\" width=\"20\" customWidth=\"1\"/>\n");
        }
        sb.append("  </cols>\n  <sheetData>\n");

        // Row 1: Title
        sb.append("<row r=\"1\" ht=\"28\">")
                .append("<c r=\"A1\" s=\"1\" t=\"inlineStr\"><is><t>")
                .append(escapeXml(title != null && !title.isBlank() ? title : "LibrairiePro â€” ØªÙ‚Ø±ÙŠØ± Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª"))
                .append("</t></is></c></row>\n");

        // Row 2: Subtitle
        String metaText = (subtitle != null && !subtitle.isBlank() ? subtitle + " | " : "") + "ØªØ§Ø±ÙŠØ® Ø§Ù„ØªØµØ¯ÙŠØ±: " + nowStr + " | Ø¹Ø¯Ø¯ Ø§Ù„Ø³Ø¬Ù„Ø§Øª: " + (rows != null ? rows.size() : 0);
        sb.append("<row r=\"2\" ht=\"20\">")
                .append("<c r=\"A2\" s=\"0\" t=\"inlineStr\"><is><t>")
                .append(escapeXml(metaText))
                .append("</t></is></c></row>\n");

        // Row 4: Column Headers
        int rowIdx = 4;
        sb.append("<row r=\"").append(rowIdx).append("\" ht=\"26\">\n");
        for (int c = 0; c < colCount; c++) {
            String colRef = getColumnLetter(c + 1) + rowIdx;
            String h = (headers != null && c < headers.size()) ? headers.get(c) : ("Ø¹Ù…ÙˆØ¯ " + (c + 1));
            sb.append("<c r=\"").append(colRef).append("\" s=\"2\" t=\"inlineStr\"><is><t>")
                    .append(escapeXml(h))
                    .append("</t></is></c>");
        }
        sb.append("</row>\n");

        // Data Rows
        if (rows != null) {
            for (List<Object> row : rows) {
                rowIdx++;
                sb.append("<row r=\"").append(rowIdx).append("\">\n");
                for (int c = 0; c < colCount; c++) {
                    String colRef = getColumnLetter(c + 1) + rowIdx;
                    Object val = (row != null && c < row.size()) ? row.get(c) : null;
                    if (val == null) {
                        sb.append(cellStr(colRef, "â€”", 0));
                    } else if (val instanceof Number num) {
                        if (val instanceof Integer || val instanceof Long) {
                            sb.append("<c r=\"").append(colRef).append("\" s=\"0\"><v>").append(num.longValue()).append("</v></c>");
                        } else {
                            sb.append(cellNum(colRef, num.doubleValue(), 3));
                        }
                    } else if (val instanceof Boolean b) {
                        sb.append(cellStr(colRef, Boolean.TRUE.equals(b) ? "Ù†Ø¹Ù…" : "Ù„Ø§", 0));
                    } else {
                        sb.append(cellStr(colRef, val.toString(), 0));
                    }
                }
                sb.append("</row>\n");
            }
        }

        sb.append("  </sheetData>\n");
        if (colCount > 0 && rowIdx >= 4) {
            sb.append("  <autoFilter ref=\"A4:").append(getColumnLetter(colCount)).append(rowIdx).append("\"/>\n");
        }
        sb.append("</worksheet>\n");

        return sb.toString();
    }

    private static String cellStr(String ref, String text, int style) {
        return "<c r=\"" + ref + "\" s=\"" + style + "\" t=\"inlineStr\"><is><t>"
                + escapeXml(text == null ? "" : text)
                + "</t></is></c>";
    }

    private static String cellNum(String ref, double val, int style) {
        return "<c r=\"" + ref + "\" s=\"" + style + "\"><v>" + String.format(java.util.Locale.US, "%.3f", val) + "</v></c>";
    }

    private static String escapeXml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }

    private static String getColumnLetter(int colNum) {
        StringBuilder sb = new StringBuilder();
        while (colNum > 0) {
            int rem = (colNum - 1) % 26;
            sb.insert(0, (char) ('A' + rem));
            colNum = (colNum - 1) / 26;
        }
        return sb.toString();
    }
}

