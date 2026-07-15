package com.retailflow.pos.auth;

import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Simple fixed-window login attempt limiter, keyed by email. This is the
 * literal use the brief names for Redis ("session/rate-limit cache").
 * Not a general-purpose rate limiter — just enough to slow down credential
 * stuffing against a single account without needing a separate service.
 */
@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);
    private static final String KEY_PREFIX = "login_attempts:";

    private final StringRedisTemplate redis;

    public LoginRateLimiter(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** @return true if this email has exceeded the attempt budget for the current window. */
    public boolean isBlocked(String email) {
        String value = redis.opsForValue().get(KEY_PREFIX + normalize(email));
        if (value == null) {
            return false;
        }
        return Long.parseLong(value) >= MAX_ATTEMPTS;
    }

    /** Call after a failed login attempt. */
    public void recordFailure(String email) {
        String key = KEY_PREFIX + normalize(email);
        Long count = redis.opsForValue().increment(key);
        if (count != null && count == 1L) {
            redis.expire(key, WINDOW);
        }
    }

    /** Call after a successful login — resets the counter for that email. */
    public void recordSuccess(String email) {
        redis.delete(KEY_PREFIX + normalize(email));
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
