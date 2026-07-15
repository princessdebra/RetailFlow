package com.retailflow.pos.category.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

/**
 * Matches the frontend's actual POST body: {@code { businessId, name, parentId }}
 * — businessId travels in the body here (and as a query param on the GET
 * list endpoint), not as a path variable like Module 3's employees
 * endpoint. That's an inconsistency in the API's own established contract
 * (different modules' mock comments were written at different times); see
 * the backend README for the note on normalizing this later without
 * breaking the frontend now.
 */
@Getter
@Setter
public class CreateCategoryRequest {

    @NotBlank(message = "businessId is required")
    private String businessId;

    @NotBlank(message = "Enter a category name")
    private String name;

    /** Null means top-level. */
    private String parentId;
}
