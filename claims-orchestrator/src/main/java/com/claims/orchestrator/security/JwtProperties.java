package com.claims.orchestrator.security;

import java.nio.charset.StandardCharsets;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT settings. {@code secret} comes from env JWT_SECRET (see application.yml); the built-in dev
 * default is public and MUST be overridden outside local development. HS256 needs >= 32 bytes.
 */
@ConfigurationProperties(prefix = "claims.security.jwt")
public record JwtProperties(String secret, java.time.Duration expiry) {

    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes long for HS256");
        }
        if (expiry == null) {
            expiry = java.time.Duration.ofHours(8);
        }
    }

    public byte[] secretBytes() {
        return secret.getBytes(StandardCharsets.UTF_8);
    }
}
