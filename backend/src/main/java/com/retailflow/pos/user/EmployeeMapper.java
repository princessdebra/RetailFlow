package com.retailflow.pos.user;

import com.retailflow.pos.user.dto.EmployeeDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface EmployeeMapper {

    @Mapping(target = "role", expression = "java(user.getRole().getCode().name())")
    @Mapping(target = "status", expression = "java(user.getStatus().name())")
    @Mapping(target = "invitedAt", expression = "java(user.getCreatedAt().toString())")
    @Mapping(target = "acceptToken", ignore = true) // set by the service on invite only, never from the entity
    EmployeeDto toDto(User user);
}
