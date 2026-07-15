package com.retailflow.pos.supplier.dto;

import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class PurchaseOrderDto {
    private String id;
    private String businessId;
    private String supplierId;
    private String supplierName;
    private String status;
    private List<POLineDto> lines;
    private String notes;
    private String createdAt;
    private String updatedAt;
}
