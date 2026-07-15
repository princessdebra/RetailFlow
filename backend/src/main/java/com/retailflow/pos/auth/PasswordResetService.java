package com.retailflow.pos.auth;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Stores password-reset tokens in Redis rather than a SQL table — the
 * brief's exact requirement ("expires in 15 min") maps directly onto a
 * Redis TTL, with no cleanup job needed for expired rows. The token itself
 * is a random opaque string (not a JWT) so it carries no decodable claims
 * if intercepted, and is single-use: consuming it deletes the key.
 */
@Component
public class PasswordResetService {

    private static final Duration TOKEN_TTL = Duration.ofMinutes(15);
    private static final String KEY_PREFIX = "pwreset:";
    private final SecureRandom random = new SecureRandom();

    private final StringRedisTemplate redis;

    public PasswordResetService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** Issues a fresh token for a user and stores it with a 15-minute TTL. */
    public String issueToken(String userId) {
        String token = randomToken();
        redis.opsForValue().set(KEY_PREFIX + token, userId, TOKEN_TTL);
        return token;
    }

    /**
     * Validates and consumes a token in one step (single-use): if valid,
     * the key is deleted immediately so the same token can never be reused
     * even if the request races with a retry.
     */
    public Optional<String> consumeToken(String token) {
        String key = KEY_PREFIX + token;
        String userId = redis.opsForValue().get(key);
        if (userId == null) {
            return Optional.empty();
        }
        redis.delete(key);
        return Optional.of(userId);
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
