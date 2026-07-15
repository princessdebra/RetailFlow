package com.retailflow.pos.auth.dto;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

/**
 * Matches the frontend's {@code LoginResult} type (accessToken, user,
 * businessIds) with one addition: {@code refreshToken}. The frontend's
 * current zod schema for this response doesn't declare that field — zod
 * object schemas ignore unknown keys by default (no {@code .strict()} call
 * in the frontend code), so this is forward-compatible: parsing won't
 * break, the frontend just doesn't store or use it yet. It should be wired
 * up to a token-refresh flow (e.g. an axios/fetch interceptor on 401) when
 * the two sides are connected — see the backend README.
 *
 * {@code businessIds} is always a single-element list here, reflecting the
 * backend's one-user-one-business model — see the README's note on this
 * being a deliberate difference from the frontend's demo.
 */
@Getter
@Builder
public class LoginResponse {
    private final String accessToken;
    private final String refreshToken;
    private final UserDto user;
    private final List<String> businessIds;
}
