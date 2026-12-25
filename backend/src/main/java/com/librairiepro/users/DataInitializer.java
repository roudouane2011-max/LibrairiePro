package com.librairiepro.users;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

/**
 * Seeds the database with default roles and, on first run, a single admin user.
 *
 * <p>The admin password is randomly generated and saved to a file (see
 * {@link AdminPasswordGenerator}). The admin user must change the password
 * on first login.
 *
 * <p>Idempotent: running this multiple times has no effect once the admin exists.
 */
@Component
@Order(10)
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminPasswordGenerator passwordGenerator;

    @Value("${app.admin.initial-username:admin}")
    private String initialUsername;

    @Value("${app.admin.initial-password:}")
    private String initialPassword;

    @Value("${app.admin.force-change-on-first-login:true}")
    private boolean forceChangeOnFirstLogin;

    public DataInitializer(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder,
                           AdminPasswordGenerator passwordGenerator) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordGenerator = passwordGenerator;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ensureRoles();

        if (userRepository.existsByUsername(initialUsername)) {
            log.info("DataInitializer: user '{}' already exists — skipping creation.", initialUsername);
            return;
        }

        String pwd = (initialPassword != null && !initialPassword.isBlank())
                ? initialPassword
                : passwordGenerator.generateAndStore(initialUsername);

        User admin = User.builder()
                .username(initialUsername)
                .password(passwordEncoder.encode(pwd))
                .fullName("Administrator")
                .email("admin@librairiepro.local")
                .enabled(true)
                .mustChangePassword(forceChangeOnFirstLogin)
                .roles(Set.of(roleRepository.findByName("ROLE_ADMIN").orElseThrow()))
                .build();

        userRepository.save(admin);
        log.info("DataInitializer: initial admin '{}' created (mustChangePassword={}).",
                initialUsername, forceChangeOnFirstLogin);
    }

    private void ensureRoles() {
        ensureRole("ROLE_ADMIN",      "Administrator — full access");
        ensureRole("ROLE_MANAGER",    "Manager — most operations");
        ensureRole("ROLE_ACCOUNTANT", "Accountant — accounting, customer sales, finance");
        ensureRole("ROLE_CASHIER",    "Cashier — POS only");
    }

    private Role ensureRole(String name, String description) {
        return roleRepository.findByName(name).orElseGet(() -> {
            Role r = Role.builder().name(name).description(description).build();
            Role saved = roleRepository.save(r);
            log.info("DataInitializer: created role {}", name);
            return saved;
        });
    }
}
