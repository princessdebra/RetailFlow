package com.retailflow.pos.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload for an invited employee accepting their invite: the one-time token
 * identifies which invited account this is for (never a client-supplied id or
 * email), and the name + password are what that account was missing until now.
 * Password rules match {@link ResetPasswordRequest} so "set a password" behaves
 * identically whether it's a reset or a first-time accept.
 */
@Getter
@Setter
public class AcceptInviteRequest {

    @NotBlank(message = "Invite token is required")
    private String token;

    @NotBlank(message = "Enter your name")
    private String name;

    @NotBlank(message = "Enter a password")
    @Size(min = 8, message = "Use at least 8 characters")
    @Pattern(regexp = ".*\\d.*", message = "Include at least one number")
    private String password;
}
