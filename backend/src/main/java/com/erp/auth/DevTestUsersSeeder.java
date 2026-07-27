package com.erp.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * Optional dev users for role-based acceptance tests (CFO-SEC-01).
 * Enable with ERP_DEV_TEST_USERS=true
 */
@Component
@Order(2)
public class DevTestUsersSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;

    public DevTestUsersSeeder(UserRepository userRepository,
                              RoleRepository roleRepository,
                              PasswordEncoder passwordEncoder,
                              @Value("${erp.dev.test-users:false}") boolean enabled) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
    }

    @Override
    public void run(String... args) {
        if (!enabled) return;
        seed("sales", "sales123", "Sales User", Set.of("SALES"));
        seed("accountant", "accountant123", "Accountant User", Set.of("ACCOUNTANT"));
    }

    private void seed(String username, String password, String fullName, Set<String> roleNames) {
        if (userRepository.existsByUsername(username)) return;
        User u = new User();
        u.setUsername(username);
        u.setPassword(passwordEncoder.encode(password));
        u.setFullName(fullName);
        u.setEmail(username + "@erp.local");
        u.setEnabled(true);
        u.setRoles(roleRepository.findAll().stream()
                .filter(r -> roleNames.contains(r.getName()))
                .collect(java.util.stream.Collectors.toSet()));
        userRepository.save(u);
    }
}
