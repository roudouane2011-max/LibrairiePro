package com.librairiepro.categories;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class CategoryDto {

    /** Response DTO */
    public record Response(
            Long id,
            String name,
            String nameAr,
            String code,
            String description,
            Long parentId,
            String parentName,
            Integer sortOrder,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    /** Create / Update request */
    public record Request(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 100) String nameAr,
            @Size(max = 30)  String code,
            @Size(max = 500) String description,
            Long parentId,
            Integer sortOrder,
            Boolean active
    ) {}

    /** Tree node for hierarchical display */
    public record TreeNode(
            Long id,
            String name,
            String nameAr,
            String code,
            Boolean active,
            List<TreeNode> children
    ) {}
}
