package com.librairiepro.users;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public class UserDtos {

    public record UserResponse(
            Long id, String username, String fullName,
            String email, String phone, Boolean enabled,
            List<String> roles,
            Set<String> permissions,
            Instant createdAt, Instant updatedAt
    ) {}

    public record CreateRequest(
            @NotBlank @Size(min = 3, max = 50) String username,
            @NotBlank @Size(min = 4, max = 100) String password,
            @Size(max = 100) String fullName,
            @Email @Size(max = 100) String email,
            @Size(max = 30) String phone,
            Set<String> roles,
            Set<String> permissions,
            Boolean enabled
    ) {}

    public record UpdateRequest(
            @Size(max = 100) String fullName,
            @Email @Size(max = 100) String email,
            @Size(max = 30) String phone,
            Set<String> roles,
            Set<String> permissions,
            Boolean enabled
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 4, max = 100) String newPassword
    ) {}

    public record AdminResetPasswordRequest(
            @NotBlank @Size(min = 4, max = 100) String newPassword
    ) {}

    public record RoleResponse(Long id, String name, String description) {}
}
