package com.claims.orchestrator.security;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(String username, String password) { }

    public record UserInfo(String username, String displayName, List<String> roles) { }

    public record LoginResponse(String token, String tokenType, Instant expiresAt, UserInfo user) { }

    private final AuthenticationManager authenticationManager;
    private final JwtEncoder encoder;
    private final JwtProperties props;
    private final DatabaseUserDetailsService users;

    public AuthController(AuthenticationManager authenticationManager, JwtEncoder encoder, JwtProperties props,
                          DatabaseUserDetailsService users) {
        this.authenticationManager = authenticationManager;
        this.encoder = encoder;
        this.props = props;
        this.users = users;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody(required = false) LoginRequest request) {
        if (request == null || request.username() == null || request.password() == null) {
            return invalid();
        }
        Authentication auth;
        try {
            auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(request.username(), request.password()));
        } catch (AuthenticationException e) {
            return invalid();
        }
        List<String> roles = auth.getAuthorities().stream()
                .map(a -> a.getAuthority().replaceFirst("^ROLE_", "")).sorted().toList();
        String displayName = users.displayName(auth.getName());
        Instant now = Instant.now();
        Instant expiresAt = now.plus(props.expiry());
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(auth.getName()).issuedAt(now).expiresAt(expiresAt)
                .claim("roles", roles).claim("displayName", displayName).build();
        String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return ResponseEntity.ok(new LoginResponse(token, "Bearer", expiresAt,
                new UserInfo(auth.getName(), displayName, roles)));
    }

    @GetMapping("/me")
    public UserInfo me(@AuthenticationPrincipal Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");
        return new UserInfo(jwt.getSubject(), jwt.getClaimAsString("displayName"),
                roles == null ? List.of() : roles);
    }

    private static ResponseEntity<Map<String, String>> invalid() {
        return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
    }
}
