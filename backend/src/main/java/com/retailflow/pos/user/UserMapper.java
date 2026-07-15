package com.retailflow.pos.user;

import com.retailflow.pos.auth.dto.UserDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface UserMapper {

    @Mapping(target = "role", expression = "java(user.getRole().getCode().name())")
    UserDto toDto(User user);
}
