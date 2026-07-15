package com.retailflow.pos.customer;

import com.retailflow.pos.customer.dto.CustomerDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CustomerMapper {

    @Mapping(target = "createdAt", expression = "java(customer.getCreatedAt().toString())")
    CustomerDto toDto(Customer customer);
}
