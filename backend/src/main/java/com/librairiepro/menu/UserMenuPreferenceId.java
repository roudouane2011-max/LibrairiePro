package com.librairiepro.menu;

import java.io.Serializable;
import java.util.Objects;

public class UserMenuPreferenceId implements Serializable {
    private Long userId;
    private String pageHref;

    public UserMenuPreferenceId() {}
    public UserMenuPreferenceId(Long userId, String pageHref) {
        this.userId = userId;
        this.pageHref = pageHref;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof UserMenuPreferenceId)) return false;
        UserMenuPreferenceId that = (UserMenuPreferenceId) o;
        return Objects.equals(userId, that.userId) && Objects.equals(pageHref, that.pageHref);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, pageHref);
    }
}
