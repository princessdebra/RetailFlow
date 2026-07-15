package com.retailflow.pos.sales.dto;

import com.retailflow.pos.sales.DiscountType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class DiscountDto {

    @NotNull
    private DiscountType type;

    @NotNull
    @DecimalMin(value = "0", message = "Must be 0 or more")
    private BigDecimal value;
}
