package com.curovia.controller;

import com.curovia.dto.AuthResponse;
import com.curovia.service.AuthService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/google")
public class GoogleSignInController {
    private final String clientId;
    private final AuthService auth;
    private final JwtDecoder decoder;

    public GoogleSignInController(@Value("${curovia.google.client-id:}") String clientId, AuthService auth) {
        this.clientId = clientId;
        this.auth = auth;
        NimbusJwtDecoder google = NimbusJwtDecoder.withJwkSetUri("https://www.googleapis.com/oauth2/v3/certs").build();
        google.setJwtValidator(new DelegatingOAuth2TokenValidator<>(new JwtTimestampValidator(),
            new JwtClaimValidator<String>("iss", issuer ->
                "https://accounts.google.com".equals(issuer) || "accounts.google.com".equals(issuer)),
            new JwtClaimValidator<java.util.List<String>>("aud", audience ->
                audience != null && audience.size() == 1 && audience.contains(clientId))));
        decoder = google;
    }

    @GetMapping("/config")
    public Map<String, String> config() {
        return Map.of("clientId", clientId);
    }

    @PostMapping
    public AuthResponse signIn(@RequestBody Credential input) {
        if (clientId.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        if (input.credential() == null || input.credential().isBlank() || input.credential().length() > 8192) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        Jwt identity;
        try {
            identity = decoder.decode(input.credential());
        } catch (JwtException invalid) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        String email = identity.getClaimAsString("email");
        String subject = identity.getSubject();
        if (!Boolean.TRUE.equals(identity.getClaimAsBoolean("email_verified")) ||
                email == null || email.length() > 100 || subject == null || subject.isBlank() ||
                subject.length() > 255 || identity.getExpiresAt() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        String name = identity.getClaimAsString("name");
        if (name == null || name.isBlank() || name.length() > 100) name = email;
        try {
            return auth.loginWithGoogle(subject, email.toLowerCase(Locale.ROOT), name);
        } catch (IllegalArgumentException unavailable) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
    }

    public record Credential(String credential) {
        @Override public String toString() { return "GoogleCredential"; }
    }
}
