package com.librairiepro.categories;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class CategoryService {

    private final CategoryRepository repository;

    public CategoryService(CategoryRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto.Response> listAll() {
        return repository.findAll().stream()
                .sorted((a, b) -> {
                    int so = Integer.compare(
                            a.getSortOrder() == null ? 0 : a.getSortOrder(),
                            b.getSortOrder() == null ? 0 : b.getSortOrder());
                    return so != 0 ? so : a.getName().compareToIgnoreCase(b.getName());
                })
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryDto.Response> listActive() {
        return repository.findByActiveTrueOrderBySortOrderAscNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryDto.Response get(Long id) {
        return toResponse(find(id));
    }

    public CategoryDto.Response create(CategoryDto.Request req) {
        if (req.code() != null && !req.code().isBlank()
                && repository.existsByCode(req.code())) {
            throw new IllegalArgumentException("Category code already exists: " + req.code());
        }

        Category c = Category.builder()
                .name(req.name())
                .nameAr(req.nameAr())
                .code(blankToNull(req.code()))
                .description(req.description())
                .sortOrder(req.sortOrder() == null ? 0 : req.sortOrder())
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .build();

        if (req.parentId() != null) {
            c.setParent(find(req.parentId()));
        }

        return toResponse(repository.save(c));
    }

    public CategoryDto.Response update(Long id, CategoryDto.Request req) {
        Category c = find(id);

        if (req.code() != null && !req.code().isBlank()
                && !req.code().equals(c.getCode())
                && repository.existsByCode(req.code())) {
            throw new IllegalArgumentException("Category code already exists: " + req.code());
        }

        c.setName(req.name());
        c.setNameAr(req.nameAr());
        c.setCode(blankToNull(req.code()));
        c.setDescription(req.description());
        if (req.sortOrder() != null) c.setSortOrder(req.sortOrder());
        if (req.active() != null) c.setActive(req.active());

        if (req.parentId() == null) {
            c.setParent(null);
        } else {
            if (req.parentId().equals(id)) {
                throw new IllegalArgumentException("Category cannot be its own parent");
            }
            c.setParent(find(req.parentId()));
        }

        return toResponse(repository.save(c));
    }

    public void delete(Long id) {
        Category c = find(id);
        long children = repository.countByParentId(id);
        if (children > 0) {
            throw new IllegalStateException(
                    "Cannot delete category with " + children + " sub-categories. Delete or move them first.");
        }
        repository.delete(c);
    }

    @Transactional(readOnly = true)
    public List<CategoryDto.TreeNode> tree() {
        List<Category> all = repository.findAll();

        Map<Long, CategoryDto.TreeNode> nodes = new LinkedHashMap<>();
        for (Category c : all) {
            nodes.put(c.getId(), new CategoryDto.TreeNode(
                    c.getId(), c.getName(), c.getNameAr(), c.getCode(), c.getActive(),
                    new ArrayList<>()
            ));
        }

        List<CategoryDto.TreeNode> roots = new ArrayList<>();
        for (Category c : all) {
            CategoryDto.TreeNode node = nodes.get(c.getId());
            if (c.getParent() == null) {
                roots.add(node);
            } else {
                CategoryDto.TreeNode parentNode = nodes.get(c.getParent().getId());
                if (parentNode != null) parentNode.children().add(node);
            }
        }
        return roots;
    }

    // ---------- helpers ----------

    private Category find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private CategoryDto.Response toResponse(Category c) {
        return new CategoryDto.Response(
                c.getId(),
                c.getName(),
                c.getNameAr(),
                c.getCode(),
                c.getDescription(),
                c.getParent() == null ? null : c.getParent().getId(),
                c.getParent() == null ? null : c.getParent().getName(),
                c.getSortOrder(),
                c.getActive(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}
