package com.retailflow.pos.supplier.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SupplierDto {
    private String id;
    private String businessId;
    private String name;
    private String contactName;
    private String phone;
    private String email;
    private String createdAt;
}
