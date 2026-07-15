package com.retailflow.pos.business.dto;

import com.retailflow.pos.auth.dto.UserDto;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

/**
 * Matches the frontend's {@code RegisterResult} (accessToken, user,
 * businessIds, business), plus {@code refreshToken} (same forward-
 * compatible addition as LoginResponse — see that class). Deliberately
 * omits {@code invites}: the frontend's onboarding wizard never actually
 * reads that field off the response (it uses its own local form state for
 * the follow-up invite calls instead) — see RegisterRequest's Javadoc for
 * the matching note on the request side.
 */
@Getter
@Builder
public class RegisterResponse {
    private final String accessToken;
    private final String refreshToken;
    private final UserDto user;
    private final List<String> businessIds;
    private final BusinessDto business;
}
