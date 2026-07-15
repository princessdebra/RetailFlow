package com.retailflow.pos.category.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code Category} zod schema exactly. */
@Getter
@Setter
@NoArgsConstructor
public class CategoryDto {
    private String id;
    private String businessId;
    private String name;
    private String parentId;
}
