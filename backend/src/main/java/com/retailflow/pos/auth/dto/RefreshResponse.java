package com.retailflow.pos.auth.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * Both tokens are rotated on every refresh: the old refresh token's jti is
 * revoked (see RefreshTokenRevocationService) and a brand new one issued.
 * This limits how long a stolen-but-unused refresh token stays useful to
 * an attacker — once the legitimate client refreshes, the old one is dead.
 */
@Getter
@Builder
public class RefreshResponse {
    private final String accessToken;
    private final String refreshToken;
}
