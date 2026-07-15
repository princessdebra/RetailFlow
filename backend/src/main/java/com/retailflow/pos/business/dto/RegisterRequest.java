package com.retailflow.pos.business.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

/**
 * Matches the frontend's {@code RegisterPayload} shape, with one deliberate
 * omission: the frontend also sends an {@code invites} array in this same
 * request, but its own onboarding wizard ALSO calls the employee-invite
 * endpoint separately for each invite right after registration succeeds.
 * Processing invites here too would create duplicate invitations once
 * those follow-up calls land. Jackson silently ignores the extra
 * {@code invites} field in the incoming JSON (Spring Boot's default is
 * {@code fail-on-unknown-properties=false}) — nothing needs to change on
 * the frontend for this to work correctly as-is.
 */
@Getter
@Setter
public class RegisterRequest {

    @NotNull(message = "Owner details are required")
    @Valid
    private RegisterOwnerInput owner;

    @NotNull(message = "Business details are required")
    @Valid
    private RegisterBusinessInput business;
}
