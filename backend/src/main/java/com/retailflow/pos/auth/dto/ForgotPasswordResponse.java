package com.retailflow.pos.auth.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * Always returns 200 regardless of whether the email exists — never leak
 * that via response shape or timing, per the brief ("never reveals if the
 * email exists"). {@code devToken} is only populated outside the "prod"
 * profile, mirroring the frontend mock's behavior of surfacing the reset
 * token directly so the flow can be walked without a real mail server.
 * Production must wire up actual email delivery and this field should stay
 * null there — see AuthService for the profile check.
 */
@Getter
@Builder
public class ForgotPasswordResponse {
    private final String devToken;
}
