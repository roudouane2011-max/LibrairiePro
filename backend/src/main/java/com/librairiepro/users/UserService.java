package com.librairiepro.users;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.librairiepro.audit.AuditService;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public Page<UserDtos.UserResponse> search(String q, Boolean enabled, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("username").ascending());
        String query = (q == null || q.isBlank()) ? "" : q.trim().toLowerCase();

        return userRepository.findAll(pageable)
                .map(this::toResponse)
                .map(r -> r);
    }

    @Transactional(readOnly = true)
    public List<UserDtos.UserResponse> listAll() {
        return userRepository.findAll(Sort.by("username").ascending())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse get(Long id) {
        return toResponse(find(id));
    }

    public static final Set<String> ALL_PERMISSIONS = Set.of(
            "SALES_POS_VIEW", "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT", "SALES_CANCEL_RETURN",
            "PRODUCTS_VIEW", "PRODUCTS_MANAGE", "PRICES_MANAGE", "STOCK_VIEW", "PURCHASES_MANAGE", "STOCK_ADJUST",
            "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
            "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW", "VIEW_REPORTS",
            "USERS_MANAGE", "PERMISSIONS_MANAGE", "REGISTERS_MANAGE", "TEMPLATES_MANAGE", "PRINT_SETTINGS_MANAGE",
            "SETTINGS_MANAGE", "MANAGE_SETTINGS", "DEVICE_VIEW", "EXPORT_DATA"
    );

    public static final Set<String> ACCOUNTANT_PERMISSIONS = Set.of(
            "SALES_CUSTOMER_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
            "PRODUCTS_VIEW", "STOCK_VIEW", "PURCHASES_MANAGE",
            "CUSTOMERS_VIEW", "CUSTOMERS_MANAGE", "ACCOUNTS_BALANCES_VIEW", "SUPPLIERS_MANAGE",
            "REPORTS_FINANCIAL_VIEW", "DUES_VIEW", "PAYMENTS_MANAGE", "REPORTS_MANAGEMENT_VIEW",
            "PRINT_SETTINGS_MANAGE", "VIEW_REPORTS", "EXPORT_DATA"
    );

    public static final Set<String> CASHIER_PERMISSIONS = Set.of(
            "SALES_POS_VIEW", "SALES_INVOICE_CREATE", "SALES_PRINT",
            "PRODUCTS_VIEW", "STOCK_VIEW"
    );

    public UserDtos.UserResponse create(UserDtos.CreateRequest req) {
        String username = req.username().trim().toLowerCase();
        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username already exists: " + username);
        }
        if (req.password() == null || req.password().trim().length() < 6) {
            throw new IllegalArgumentException("كلمة المرور يجب ألا تقل عن 6 أحرف");
        }

        Set<Role> roles = resolveRoles(req.roles());
        Set<String> perms = req.permissions();
        if (perms == null || perms.isEmpty()) {
            perms = resolveDefaultPermissions(roles);
        }

        User u = User.builder()
                .username(username)
                .password(passwordEncoder.encode(req.password()))
                .fullName(req.fullName())
                .email(req.email())
                .phone(req.phone())
                .enabled(req.enabled() == null ? Boolean.TRUE : req.enabled())
                .roles(roles.isEmpty() ? Set.of(getCashierRole()) : roles)
                .permissions(new HashSet<>(perms))
                .build();

        UserDtos.UserResponse created = toResponse(userRepository.save(u));
        auditService.log("CREATE", "User", created.id(), "Created user: " + created.username());
        return created;
    }

    public UserDtos.UserResponse update(Long id, UserDtos.UpdateRequest req) {
        User u = find(id);
        u.setFullName(req.fullName());
        u.setEmail(req.email());
        u.setPhone(req.phone());
        if (req.enabled() != null) u.setEnabled(req.enabled());
        if (req.roles() != null && !req.roles().isEmpty()) {
            u.setRoles(resolveRoles(req.roles()));
        }
        if (req.permissions() != null) {
            u.setPermissions(new HashSet<>(req.permissions()));
        }
        return toResponse(userRepository.save(u));
    }

    public UserDtos.UserResponse adminResetPassword(Long id, String newPassword) {
        if (newPassword == null || newPassword.trim().length() < 6) {
            throw new IllegalArgumentException("كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف");
        }
        User u = find(id);
        u.setPassword(passwordEncoder.encode(newPassword));
        auditService.log("PASSWORD_RESET", "User", id, "Admin reset password for: " + u.getUsername());
        return toResponse(userRepository.save(u));
    }

    public void changeOwnPassword(String username, String current, String newPwd) {
        if (newPwd == null || newPwd.trim().length() < 6) {
            throw new IllegalArgumentException("كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف");
        }
        User u = userRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));
        if (!passwordEncoder.matches(current, u.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        u.setPassword(passwordEncoder.encode(newPwd));
        u.setMustChangePassword(false);
        userRepository.save(u);
    }

    public void delete(Long id, String currentUsername) {
        User u = find(id);
        if (u.getUsername().equalsIgnoreCase(currentUsername)) {
            throw new IllegalArgumentException("You cannot delete your own account");
        }
        long adminCount = userRepository.findAll().stream()
                .filter(x -> x.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName())))
                .count();
        boolean isAdmin = u.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (isAdmin && adminCount <= 1) {
            throw new IllegalArgumentException("Cannot delete the last admin user");
        }
        userRepository.delete(u);
    
        auditService.log("DELETE", "User", id, "Deleted user: " + u.getUsername());
    }

    @Transactional(readOnly = true)
    public List<UserDtos.RoleResponse> listRoles() {
        return roleRepository.findAll(Sort.by("name").ascending())
                .stream()
                .map(r -> new UserDtos.RoleResponse(r.getId(), r.getName(), r.getDescription()))
                .toList();
    }

    // helpers

    private User find(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
    }

    private Set<Role> resolveRoles(Set<String> names) {
        Set<Role> roles = new HashSet<>();
        if (names == null || names.isEmpty()) return roles;
        for (String n : names) {
            roleRepository.findByName(n).ifPresent(roles::add);
        }
        return roles;
    }

    private Role getCashierRole() {
        return roleRepository.findByName("ROLE_CASHIER")
                .orElseThrow(() -> new IllegalStateException("ROLE_CASHIER missing"));
    }

    public static Set<String> resolveDefaultPermissions(Set<Role> roles) {
        if (roles == null || roles.isEmpty()) return CASHIER_PERMISSIONS;
        boolean isAdmin = roles.stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (isAdmin) return ALL_PERMISSIONS;
        boolean isAccountant = roles.stream().anyMatch(r -> "ROLE_ACCOUNTANT".equals(r.getName()));
        if (isAccountant) return ACCOUNTANT_PERMISSIONS;
        boolean isManager = roles.stream().anyMatch(r -> "ROLE_MANAGER".equals(r.getName()));
        if (isManager) {
            Set<String> s = new HashSet<>(ALL_PERMISSIONS);
            s.remove("USERS_MANAGE");
            s.remove("PERMISSIONS_MANAGE");
            return s;
        }
        return CASHIER_PERMISSIONS;
    }

    private UserDtos.UserResponse toResponse(User u) {
        List<String> roleNames = u.getRoles().stream()
                .map(Role::getName)
                .sorted()
                .toList();
        Set<String> perms = (u.getPermissions() != null && !u.getPermissions().isEmpty())
                ? u.getPermissions()
                : resolveDefaultPermissions(u.getRoles());
        return new UserDtos.UserResponse(
                u.getId(), u.getUsername(), u.getFullName(),
                u.getEmail(), u.getPhone(), u.getEnabled(),
                roleNames,
                perms,
                u.getCreatedAt(), u.getUpdatedAt()
        );
    }
}

