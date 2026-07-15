package com.retailflow.pos.supplier;

import com.retailflow.pos.supplier.dto.SupplierDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface SupplierMapper {
    @Mapping(target = "createdAt", expression = "java(supplier.getCreatedAt().toString())")
    SupplierDto toDto(Supplier supplier);
}
