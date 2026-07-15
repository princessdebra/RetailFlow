package com.retailflow.pos.business;

import com.retailflow.pos.business.dto.BusinessDto;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface BusinessMapper {
    BusinessDto toDto(Business business);
}
