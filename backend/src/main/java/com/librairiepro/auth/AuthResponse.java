package com.librairiepro.auth;

import java.util.List;

public record AuthResponse(
        String token,
        String type,
        long expiresInMs,
        String username,
        String fullName,
        List<String> roles,
        List<String> permissions,
        boolean mustChangePassword
) {
    public static AuthResponse of(String token, long expiresInMs, UserPrincipal principal) {
        boolean mustChange = principal.getUser().getMustChangePassword() != null && principal.getUser().getMustChangePassword();
        return of(token, expiresInMs, principal, mustChange);
    }

    public static AuthResponse of(String token, long expiresInMs, UserPrincipal principal, boolean mustChangePassword) {
        return new AuthResponse(
                token,
                "Bearer",
                expiresInMs,
                principal.getUsername(),
                principal.getUser().getFullName(),
                principal.getRoleNames(),
                principal.getPermissionNames(),
                mustChangePassword
        );
    }
}
