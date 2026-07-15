package com.retailflow.pos.common.exception;

import java.time.Instant;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

/**
 * The one shape every error response takes, across every endpoint. Mirrors
 * the frontend's {@code ApiError} class (status + message) so the client's
 * existing error handling needs no special-casing per endpoint.
 */
@Getter
@Builder
public class ErrorResponse {
    private final int status;
    private final String error;
    private final String message;
    private final String path;
    private final Instant timestamp;
    /** Field-level validation errors, populated only for 400s from @Valid failures. */
    private final List<FieldError> fieldErrors;

    @Getter
    @Builder
    public static class FieldError {
        private final String field;
        private final String message;
    }
}
