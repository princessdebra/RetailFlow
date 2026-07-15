package com.retailflow.pos.inventory;

import com.retailflow.pos.inventory.dto.InventoryTransactionDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface InventoryTransactionMapper {

    @Mapping(target = "type", expression = "java(tx.getType().name())")
    @Mapping(target = "reason", expression = "java(tx.getReason() == null ? null : tx.getReason().name())")
    @Mapping(target = "performedBy", source = "performedByName")
    @Mapping(target = "createdAt", expression = "java(tx.getCreatedAt().toString())")
    InventoryTransactionDto toDto(InventoryTransaction tx);
}
