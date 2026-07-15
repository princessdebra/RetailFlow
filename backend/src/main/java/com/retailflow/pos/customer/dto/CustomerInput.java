package com.retailflow.pos.customer.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

/** Matches the frontend's {@code customerInputSchema}, including its phone-format pattern. */
@Getter
@Setter
public class CustomerInput {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[+\\d][\\d\\s\\-()]{5,}$", message = "Enter a valid phone number")
    private String phone;

    @Email(message = "Enter a valid email")
    private String email;
}
