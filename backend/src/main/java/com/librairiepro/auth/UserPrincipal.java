package com.librairiepro.auth;

import com.librairiepro.users.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

public class UserPrincipal implements UserDetails {

    private final User user;

    public UserPrincipal(User user) {
        this.user = user;
    }

    public User getUser() {
        return user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        List<GrantedAuthority> authorities = user.getRoles().stream()
                .map(r -> new SimpleGrantedAuthority(r.getName()))
                .collect(Collectors.toList());
        java.util.Set<String> perms = (user.getPermissions() != null && !user.getPermissions().isEmpty())
                ? user.getPermissions()
                : com.librairiepro.users.UserService.resolveDefaultPermissions(user.getRoles());
        if (perms != null) {
            perms.stream()
                    .map(SimpleGrantedAuthority::new)
                    .forEach(authorities::add);
        }
        return authorities;
    }

    @Override
    public String getPassword() {
        return user.getPassword();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return Boolean.TRUE.equals(user.getEnabled()); }

    public List<String> getRoleNames() {
        return user.getRoles().stream().map(r -> r.getName()).collect(Collectors.toList());
    }

    public List<String> getPermissionNames() {
        java.util.Set<String> perms = (user.getPermissions() != null && !user.getPermissions().isEmpty())
                ? user.getPermissions()
                : com.librairiepro.users.UserService.resolveDefaultPermissions(user.getRoles());
        if (perms == null) return List.of();
        return perms.stream().sorted().collect(Collectors.toList());
    }
}
