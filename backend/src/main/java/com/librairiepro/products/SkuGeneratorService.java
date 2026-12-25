package com.librairiepro.products;

import com.librairiepro.categories.Category;
import com.librairiepro.categories.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Generates sequential SKUs per category.
 * Example: Category BOOKS → BOOKS-001, BOOKS-002, BOOKS-003...
 *
 * <p>Uses a targeted SQL query (findSkusByPrefix) instead of loading every product.
 * Reuses freed numbers when products are soft-deleted (SKU uniqueness is preserved
 * because soft-deleted products still occupy their SKU).
 */
@Service
public class SkuGeneratorService {

    private static final Pattern SKU_PATTERN = Pattern.compile("^([A-Z0-9_]+)-(\\d+)$");

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public SkuGeneratorService(ProductRepository productRepository,
                                CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    /**
     * Generates the next available SKU for the given category.
     * Strategy: find smallest positive integer not used for this prefix.
     */
    @Transactional(readOnly = true)
    public String nextSku(Long categoryId) {
        Category cat = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + categoryId));

        String prefix = resolvePrefix(cat);

        // Targeted query — only fetches SKUs matching this prefix (e.g. "BOOKS-%")
        List<String> matchingSkus = productRepository.findSkusByPrefix(prefix + "-");
        Set<Integer> used = new HashSet<>(matchingSkus.size());

        for (String sku : matchingSkus) {
            if (sku == null) continue;
            Matcher m = SKU_PATTERN.matcher(sku.toUpperCase());
            if (m.matches() && m.group(1).equals(prefix)) {
                try {
                    used.add(Integer.parseInt(m.group(2)));
                } catch (NumberFormatException ignored) {}
            }
        }

        // Find smallest free number starting from 1
        int next = 1;
        while (used.contains(next)) next++;

        return prefix + "-" + String.format("%03d", next);
    }

    /**
     * Resolves a prefix from the category.
     * Priority: code (if 3-10 chars) → first 4 letters of name.
     */
    private String resolvePrefix(Category cat) {
        String code = cat.getCode();
        if (code != null && !code.isBlank()) {
            String clean = code.trim().toUpperCase().replaceAll("[^A-Z0-9]", "");
            if (clean.length() >= 2 && clean.length() <= 10) {
                return clean;
            }
        }
        String name = cat.getName();
        if (name != null && !name.isBlank()) {
            String clean = name.trim().toUpperCase().replaceAll("[^A-Z0-9]", "");
            if (clean.length() >= 2) {
                return clean.substring(0, Math.min(4, clean.length()));
            }
        }
        return "PROD";
    }

    /** Validates a SKU format. */
    public boolean isValidSku(String sku) {
        if (sku == null || sku.isBlank()) return false;
        return SKU_PATTERN.matcher(sku.toUpperCase()).matches()
                || sku.matches("^[A-Z0-9_-]{3,50}$");
    }
}
