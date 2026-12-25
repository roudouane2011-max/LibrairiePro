package com.librairiepro.products;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;

/**
 * Generates valid EAN-13 barcodes for internal use.
 * Uses prefix 200-299 (reserved for internal/company use per GS1).
 */
@Service
public class BarcodeGeneratorService {

    private static final SecureRandom RNG = new SecureRandom();
    private static final String INTERNAL_PREFIX = "200";

    private final ProductRepository productRepository;

    public BarcodeGeneratorService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    /**
     * Generates a unique EAN-13 barcode.
     * Format: 200 + 9 random digits + 1 checksum digit
     */
    @Transactional(readOnly = true)
    public String generateEan13() {
        for (int attempt = 0; attempt < 100; attempt++) {
            StringBuilder sb = new StringBuilder(INTERNAL_PREFIX);
            for (int i = 0; i < 9; i++) {
                sb.append(RNG.nextInt(10));
            }
            String base12 = sb.toString();
            String checksum = computeEan13Checksum(base12);
            String fullCode = base12 + checksum;

            if (!productRepository.existsByBarcode(fullCode)) {
                return fullCode;
            }
        }
        throw new IllegalStateException("Failed to generate unique barcode after 100 attempts");
    }

    /**
     * Generates a barcode from SKU.
     * Uses hash of SKU to make it deterministic (same SKU always = same barcode).
     */
    @Transactional(readOnly = true)
    public String generateFromSku(String sku) {
        if (sku == null || sku.isBlank()) {
            throw new IllegalArgumentException("SKU is required");
        }

        // Clean SKU to digits only (hash if needed)
        String clean = sku.trim().toUpperCase();
        long hash = 0;
        for (char c : clean.toCharArray()) {
            hash = (hash * 31 + c) % 1000000000L;
        }

        String base12 = INTERNAL_PREFIX + String.format("%09d", hash);
        String checksum = computeEan13Checksum(base12);
        String fullCode = base12 + checksum;

        // If collision (unlikely), append a suffix and regenerate
        if (productRepository.existsByBarcode(fullCode)) {
            for (int i = 1; i < 100; i++) {
                String alt = INTERNAL_PREFIX + String.format("%09d", (hash + i) % 1000000000L);
                String altFull = alt + computeEan13Checksum(alt);
                if (!productRepository.existsByBarcode(altFull)) {
                    return altFull;
                }
            }
        }
        return fullCode;
    }

    /**
     * Computes the EAN-13 checksum for a 12-digit base.
     */
    public String computeEan13Checksum(String base12) {
        if (base12 == null || base12.length() != 12) {
            throw new IllegalArgumentException("Base must be 12 digits");
        }
        int sum = 0;
        for (int i = 0; i < 12; i++) {
            int digit = Character.getNumericValue(base12.charAt(i));
            sum += (i % 2 == 0) ? digit : digit * 3;
        }
        int checksum = (10 - (sum % 10)) % 10;
        return String.valueOf(checksum);
    }

    /** Returns true if the code is a valid EAN-13. */
    public boolean isValidEan13(String code) {
        if (code == null || code.length() != 13) return false;
        try {
            String base = code.substring(0, 12);
            String expectedCheck = computeEan13Checksum(base);
            return expectedCheck.equals(code.substring(12));
        } catch (Exception e) {
            return false;
        }
    }
}
