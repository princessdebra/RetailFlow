package com.retailflow.pos.sales.dto;

import com.retailflow.pos.fiscal.dto.FiscalReceiptDto;
import java.math.BigDecimal;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SaleDto {
    private String id;
    private String businessId;
    private String receiptNo;
    private List<SaleLineDto> lines;
    private DiscountDto orderDiscount;
    private BigDecimal taxRate;
    private BigDecimal subtotal;
    private BigDecimal discountTotal;
    private BigDecimal taxTotal;
    private BigDecimal total;
    private List<TenderDto> tenders;
    private String customerId;
    private String customerName;
    private String cashierId;
    private String cashierName;
    private String createdAt;
    /** Tax-authority signature (eTIMS/FIRS). Null if the sale isn't fiscalized. */
    private FiscalReceiptDto fiscal;
}
