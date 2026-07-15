package com.retailflow.pos.sales.dto;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class TenderDto {
    private String method;
    private BigDecimal amount;
}
