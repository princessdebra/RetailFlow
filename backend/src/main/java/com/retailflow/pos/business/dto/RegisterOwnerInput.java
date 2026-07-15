package com.retailflow.pos.business.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterOwnerInput {

    @NotBlank(message = "Enter your name")
    private String name;

    @NotBlank(message = "Enter your email")
    @Email(message = "Enter a valid email")
    private String email;

    @NotBlank(message = "Enter a password")
    @Size(min = 8, message = "Use at least 8 characters")
    private String password;
}
