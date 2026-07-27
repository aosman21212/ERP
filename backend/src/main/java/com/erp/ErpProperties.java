package com.erp;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "erp")
public record ErpProperties(
        Jwt jwt,
        Admin admin,
        Dev dev
) {
    public record Jwt(String secret, long expirationMs) {
    }

    public record Admin(String username, String password) {
    }

    public record Dev(boolean resetEnabled, boolean testUsers) {
    }
}
