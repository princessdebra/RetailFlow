package com.retailflow.pos.product.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;
import lombok.Getter;
import lombok.Setter;

/** Matches the frontend's {@code productInputSchema} exactly, including the selling >= cost check. */
@Getter
@Setter
public class ProductInput {

    @NotBlank(message = "SKU is required")
    private String sku;

    private String barcode;

    @NotBlank(message = "Name is required")
    private String name;

    /** Null means uncategorized. */
    private String categoryId;

    @NotNull(message = "Cost price is required")
    @DecimalMin(value = "0", message = "Must be 0 or more")
    private BigDecimal costPrice;

    @NotNull(message = "Selling price is required")
    @DecimalMin(value = "0", message = "Must be 0 or more")
    private BigDecimal sellingPrice;

    @NotNull(message = "Reorder level is required")
    @Min(value = 0, message = "Must be 0 or more")
    private Integer reorderLevel;

    private Map<String, String> attributes = Map.of();

    @AssertTrue(message = "Selling price can't be less than cost price")
    public boolean isSellingPriceValid() {
        // Bean Validation runs this even before null-checks on the fields
        // it references finish — guard against NPE so the *real* @NotNull
        // messages above are what the client sees for a missing price,
        // not a confusing validation crash.
        if (costPrice == null || sellingPrice == null) {
            return true;
        }
        return sellingPrice.compareTo(costPrice) >= 0;
    }
}
