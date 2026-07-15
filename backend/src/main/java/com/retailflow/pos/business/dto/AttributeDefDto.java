package com.retailflow.pos.business.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code AttributeDef}: key, label, type (text|number|date), required. */
@Getter
@Setter
@NoArgsConstructor
public class AttributeDefDto {

    @NotBlank(message = "Every field needs a key")
    private String key;

    @NotBlank(message = "Every field needs a label")
    private String label;

    @NotNull(message = "Pick a field type")
    private String type;

    private boolean required;
}
