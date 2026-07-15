package com.retailflow.pos.auth;

import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * A pure JWT scheme can't truly "log out" — the token stays valid until it
 * expires no matter what the server does. This adds a small Redis-backed
 * denylist of revoked refresh-token IDs (the {@code jti} claim) so logout
 * is real: a revoked refresh token can never be exchanged for a new access
 * token again, even though the access token it already issued keeps
 * working until its own (short, 15-minute) expiry.
 *
 * Access tokens are intentionally NOT revocable this way — checking Redis
 * on every single API call would defeat the point of a stateless access
 * token. Their short TTL is the mitigation.
 */
@Component
public class RefreshTokenRevocationService {

    private static final String KEY_PREFIX = "revoked_refresh:";

    private final StringRedisTemplate redis;

    public RefreshTokenRevocationService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** Revoke a refresh token's jti for exactly as long as it would otherwise have been valid. */
    public void revoke(String jti, long remainingSeconds) {
        if (remainingSeconds <= 0) {
            return; // already expired — nothing to deny
        }
        redis.opsForValue().set(KEY_PREFIX + jti, "1", Duration.ofSeconds(remainingSeconds));
    }

    public boolean isRevoked(String jti) {
        return Boolean.TRUE.equals(redis.hasKey(KEY_PREFIX + jti));
    }
}
