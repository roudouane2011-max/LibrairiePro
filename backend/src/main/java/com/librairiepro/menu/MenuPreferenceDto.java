package com.librairiepro.menu;

import java.util.List;

public class MenuPreferenceDto {

    public record Item(
            String pageHref,
            String label,
            String icon,
            Boolean visible,
            Integer sortOrder,
            Boolean adminOnly
    ) {}

    public record UpdateRequest(
            List<Item> items
    ) {}
}
