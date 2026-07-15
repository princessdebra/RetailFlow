package com.retailflow.pos.security.jwt;

import com.retailflow.pos.config.RetailFlowProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/**
 * Issues and validates the two token types. Deliberate design choice:
 * access tokens embed {@code businessId} and {@code role} so most requests
 * authorize without a DB round trip; refresh tokens carry only the user id,
 * because trusting a role/business claim that might be 30 days stale (the
 * refresh token TTL) would let a demoted or deactivated user keep acting
 * under an old role until the access token itself expired. Refreshing
 * always re-reads the user fresh from the database (see AuthService).
 */
@Service
public class JwtService {

    private final SecretKey key;
    private final long accessTtlMinutes;
    private final long refreshTtlDays;

    public JwtService(RetailFlowProperties properties) {
        this.key = Keys.hmacShaKeyFor(properties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8));
        this.accessTtlMinutes = properties.getJwt().getAccessTokenTtlMinutes();
        this.refreshTtlDays = properties.getJwt().getRefreshTokenTtlDays();
    }

    public String issueAccessToken(String userId, String businessId, String role, String email) {
        Instant now = Instant.now();
        return Jwts.builder()
            .subject(userId)
            .id(UUID.randomUUID().toString())
            .claim("type", TokenType.ACCESS.name())
            .claim("businessId", businessId)
            .claim("role", role)
            .claim("email", email)
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plus(accessTtlMinutes, ChronoUnit.MINUTES)))
            .signWith(key)
            .compact();
    }

    public String issueRefreshToken(String userId) {
        Instant now = Instant.now();
        return Jwts.builder()
            .subject(userId)
            .id(UUID.randomUUID().toString())
            .claim("type", TokenType.REFRESH.name())
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plus(refreshTtlDays, ChronoUnit.DAYS)))
            .signWith(key)
            .compact();
    }

    /**
     * Validates signature + expiry and returns the claims as a typed
     * {@link JwtPrincipal}. Throws {@link io.jsonwebtoken.JwtException} (or
     * a subtype) on any failure — expired, malformed, or signed with a
     * different key. Callers decide how to translate that into an HTTP response.
     */
    public JwtPrincipal parse(String token) {
        Claims claims = Jwts.parser()
            .verifyWith(key)
            .build()
            .parseSignedClaims(token)
            .getPayload();

        TokenType type = TokenType.valueOf(claims.get("type", String.class));
        return JwtPrincipal.builder()
            .userId(claims.getSubject())
            .businessId(claims.get("businessId", String.class))
            .role(claims.get("role", String.class))
            .email(claims.get("email", String.class))
            .jti(claims.getId())
            .type(type)
            .build();
    }

    /** Remaining seconds until a token's expiry — used to size a Redis revocation TTL. */
    public long remainingSeconds(String token) {
        Date exp = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getExpiration();
        long seconds = (exp.getTime() - System.currentTimeMillis()) / 1000;
        return Math.max(seconds, 0);
    }
}
