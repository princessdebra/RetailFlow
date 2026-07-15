package com.retailflow.pos.auth.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Matches the frontend's {@code User} zod schema: id, businessId, name,
 * email, role.
 *
 * Deliberately plain getter/setter rather than {@code @Builder}: this is a
 * MapStruct mapping <em>target</em> (see {@link com.retailflow.pos.user.UserMapper}),
 * and MapStruct's best-supported, most-tested target shape is a no-args
 * constructor plus setters — not Lombok's builder pattern, which involves
 * MapStruct auto-detecting a generated builder class. Since this can't be
 * compiled and verified here, the lower-risk pattern wins.
 */
@Getter
@Setter
@NoArgsConstructor
public class UserDto {
    private String id;
    private String businessId;
    private String name;
    private String email;
    private String role;
}
