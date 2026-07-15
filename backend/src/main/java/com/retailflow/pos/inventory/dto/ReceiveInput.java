package com.retailflow.pos.inventory.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReceiveInput {

    @NotBlank(message = "Pick a product")
    private String productId;

    @NotNull(message = "Enter a quantity")
    @Min(value = 1, message = "Enter at least 1")
    private Integer quantity;

    private String reference;
}
