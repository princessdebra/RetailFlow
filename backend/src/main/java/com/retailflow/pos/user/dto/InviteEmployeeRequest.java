package com.retailflow.pos.user.dto;

import com.retailflow.pos.user.RoleCode;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class InviteEmployeeRequest {

    @NotBlank(message = "Enter an email")
    @Email(message = "Enter a valid email")
    private String email;

    @NotNull(message = "Pick a role")
    private RoleCode role;
}
