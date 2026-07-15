package com.retailflow.pos.auth;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.Optional;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Issues and consumes employee-invite tokens, stored in Redis exactly like
 * {@link PasswordResetService} does for password resets — a random opaque
 * string (not a JWT, so it carries no decodable claims), single-use, with a
 * TTL so abandoned invites expire on their own with no cleanup job.
 *
 * The TTL is much longer than a password reset's (7 days vs 15 minutes): an
 * invited colleague may not act on it for a few days, whereas a reset is an
 * immediate, deliberate action. In production the token would be emailed; in
 * dev it's surfaced in the invite response so the flow can be walked end to
 * end without a mail server (mirrors forgot-password's {@code devToken}).
 */
@Component
public class InviteTokenService {

    private static final Duration TOKEN_TTL = Duration.ofDays(7);
    private static final String KEY_PREFIX = "invite:";
    private final SecureRandom random = new SecureRandom();

    private final StringRedisTemplate redis;

    public InviteTokenService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** Issues a fresh invite token for a user and stores it with a 7-day TTL. */
    public String issueToken(String userId) {
        String token = randomToken();
        redis.opsForValue().set(KEY_PREFIX + token, userId, TOKEN_TTL);
        return token;
    }

    /**
     * Validates and consumes a token in one step (single-use): if valid, the
     * key is deleted immediately so the same token can never be reused.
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
