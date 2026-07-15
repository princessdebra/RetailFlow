package com.retailflow.pos.sales;

import com.retailflow.pos.sales.dto.DiscountDto;
import com.retailflow.pos.sales.dto.SaleDto;
import com.retailflow.pos.sales.dto.SaleLineDto;
import com.retailflow.pos.sales.dto.TenderDto;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * A Sale's full response shape is assembled from THREE different entities
 * (Sale, SaleItem rows, Payment rows) — not a simple 1:1 entity-to-DTO
 * mapping, so this is a plain Java assembler rather than a MapStruct
 * mapper. Shared between {@link CheckoutService} (right after writing
 * everything) and {@link SaleQueryService} (reading it back later).
 */
@Component
public class SaleDtoAssembler {

    public SaleLineDto toLineDto(SaleItem item) {
        SaleLineDto dto = new SaleLineDto();
        dto.setProductId(item.getProductId());
        dto.setName(item.getProductNameSnapshot());
        dto.setSku(item.getSkuSnapshot());
        dto.setUnitPrice(item.getUnitPrice());
        dto.setQuantity(item.getQuantity());
        dto.setDiscount(toDiscountDto(item.getLineDiscountType(), item.getLineDiscountValue()));
        return dto;
    }

    public TenderDto toTenderDto(Payment payment) {
        TenderDto dto = new TenderDto();
        dto.setMethod(payment.getMethod().name());
        dto.setAmount(payment.getAmount());
        return dto;
    }

    public SaleDto toSaleDto(Sale sale, List<SaleLineDto> lines, List<TenderDto> tenders) {
        SaleDto dto = new SaleDto();
        dto.setId(sale.getId());
        dto.setBusinessId(sale.getBusinessId());
        dto.setReceiptNo(sale.getReceiptNo());
        dto.setLines(lines);
        dto.setOrderDiscount(toDiscountDto(sale.getOrderDiscountType(), sale.getOrderDiscountValue()));
        dto.setTaxRate(sale.getTaxRate());
        dto.setSubtotal(sale.getSubtotal());
        dto.setDiscountTotal(sale.getDiscountTotal());
        dto.setTaxTotal(sale.getTaxTotal());
        dto.setTotal(sale.getTotal());
        dto.setTenders(tenders);
        dto.setCustomerId(sale.getCustomerId());
        dto.setCustomerName(sale.getCustomerName());
        dto.setCashierId(sale.getCashierId());
        dto.setCashierName(sale.getCashierName());
        dto.setCreatedAt(sale.getCreatedAt().toString());
        return dto;
    }

    public DiscountDto toDiscountDto(DiscountType type, BigDecimal value) {
        if (type == null || value == null) {
            return null;
        }
        DiscountDto dto = new DiscountDto();
        dto.setType(type);
        dto.setValue(value);
        return dto;
    }
}
