package com.librairiepro.menu;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "user_menu_preferences")
@IdClass(UserMenuPreferenceId.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserMenuPreference {

    @Id
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Id
    @Column(name = "page_href", nullable = false, length = 100)
    private String pageHref;

    @Column(nullable = false)
    private Boolean visible;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;
}
