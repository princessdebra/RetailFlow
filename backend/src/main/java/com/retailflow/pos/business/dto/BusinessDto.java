package com.retailflow.pos.business.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Matches the frontend's {@code Business} zod schema exactly. */
@Getter
@Setter
@NoArgsConstructor
public class BusinessDto {
    private String id;
    private String name;
    private String type;
    private String currency;
    private BigDecimal taxRate;
    private String logoText;
}
