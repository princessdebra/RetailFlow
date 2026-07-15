package com.retailflow.pos.product;

import com.retailflow.pos.product.dto.ProductDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * {@code onHand} is deliberately ignored here — computing it correctly
 * requires the {@code inventory} table Module 5 owns, which doesn't have
 * meaningful rows yet (nothing's been received as stock). ProductService
 * sets it to 0 explicitly after mapping, documented as "always 0 until
 * Module 5 lands" rather than silently leaving it null.
 */
@Mapper(componentModel = "spring")
public interface ProductMapper {

    @Mapping(target = "status", expression = "java(product.getStatus().name())")
    @Mapping(target = "createdAt", expression = "java(product.getCreatedAt().toString())")
    @Mapping(target = "onHand", ignore = true)
    ProductDto toDto(Product product);
}
