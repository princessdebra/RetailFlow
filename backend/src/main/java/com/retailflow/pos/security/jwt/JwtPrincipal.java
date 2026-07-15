package com.retailflow.pos.security.jwt;

import lombok.Builder;
import lombok.Getter;

/**
 * What {@link JwtService#parse} hands back after successfully validating a
 * token's signature and expiry. Access tokens populate every field; refresh
 * tokens only populate {@code userId}, {@code jti}, and {@code type} — role
 * and businessId are deliberately NOT trusted from a refresh token, since
 * they could be stale by the time it's used (see JwtService for why).
 */
@Getter
@Builder
public class JwtPrincipal {
    private final String userId;
    private final String businessId;
    private final String role;
    private final String email;
    private final String jti;
    private final TokenType type;
}
