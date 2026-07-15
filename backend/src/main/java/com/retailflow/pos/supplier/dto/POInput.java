package com.retailflow.pos.supplier.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class POInput {

    @NotBlank(message = "Pick a supplier")
    private String supplierId;

    @NotEmpty(message = "Add at least one line item")
    @Valid
    private List<POLineInput> lines;

    private String notes;
}
