package com.retailflow.pos.user.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code Employee} type. {@code name} is null for an invited-but-unaccepted account. */
@Getter
@Setter
@NoArgsConstructor
public class EmployeeDto {
    private String id;
    private String businessId;
    private String name;
    private String email;
    private String role;
    private String status;
    private String invitedAt;

    /**
     * One-time invite-acceptance token, returned ONLY in the response to a
     * fresh invite and ONLY outside production (where it would be emailed to
     * the invitee instead). Null on every other response. The owner shares the
     * matching accept link with the new team member so they can set their name
     * and password. Mirrors forgot-password's dev token.
     */
    private String acceptToken;
}
