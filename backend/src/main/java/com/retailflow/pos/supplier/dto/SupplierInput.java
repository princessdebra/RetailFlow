package com.retailflow.pos.supplier.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SupplierInput {

    @NotBlank(message = "Supplier name is required")
    private String name;

    private String contactName;
    private String phone;

    @Email(message = "Enter a valid email")
    private String email;
}
