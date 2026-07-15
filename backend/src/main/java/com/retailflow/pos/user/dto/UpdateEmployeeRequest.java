package com.retailflow.pos.user.dto;

import com.retailflow.pos.user.RoleCode;
import com.retailflow.pos.user.UserStatus;
import lombok.Getter;
import lombok.Setter;

/** Both fields optional — PATCH semantics. Null means "don't change this field." */
@Getter
@Setter
public class UpdateEmployeeRequest {
    private RoleCode role;
    private UserStatus status;
}
