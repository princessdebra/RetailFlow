package com.retailflow.pos.common.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Single place every controller's exceptions funnel through. Every response
 * body matches {@link ErrorResponse} — the frontend's ApiError parses status
 * + message and nothing else needs to special-case a given endpoint.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApiException(ApiException ex, HttpServletRequest req) {
        return build(ex.getStatus(), ex.getMessage(), req, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        List<ErrorResponse.FieldError> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> ErrorResponse.FieldError.builder()
                .field(fe.getField())
                .message(fe.getDefaultMessage())
                .build())
            .toList();
        return build(HttpStatus.BAD_REQUEST, "Validation failed.", req, fieldErrors);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingParam(MissingServletRequestParameterException ex, HttpServletRequest req) {
        // A required query/form param wasn't supplied (e.g. GET /products with
        // no businessId). That's a malformed client request, not a server
        // fault — return 400 rather than letting it fall through to the
        // generic 500 handler. Name the missing param so the client can fix it.
        String message = "Required parameter '" + ex.getParameterName() + "' is missing.";
        return build(HttpStatus.BAD_REQUEST, message, req, null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest req) {
        // Most commonly a unique constraint (SKU, barcode, phone, receipt_no)
        // or a CHECK constraint (selling_price >= cost_price, quantity >= 0).
        // The underlying driver message is too low-level for clients; give a
        // generic-but-honest message instead of leaking SQL.
        return build(HttpStatus.CONFLICT, "This violates a uniqueness or data rule — check for a duplicate or invalid value.", req, null);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleBadCredentials(BadCredentialsException ex, HttpServletRequest req) {
        return build(HttpStatus.UNAUTHORIZED, "That email and password don't match an account.", req, null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
        // This is the @PreAuthorize layer: a method-level check failing
        // *after* the request already reached a controller/service. The
        // filter-chain layer (URL-pattern based, e.g. .anyRequest().authenticated())
        // is handled separately by JsonAccessDeniedHandler, since that
        // denial happens before a controller is ever entered. Both return
        // the same ErrorResponse shape, just from two different layers of
        // "role-based access enforced server-side."
        return build(HttpStatus.FORBIDDEN, "Your role doesn't include this action.", req, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest req) {
        // Deliberately generic message to the client: never leak stack
        // traces or internal details. Full diagnosis happens here, server-side.
        log.error("Unhandled exception on {} {}", req.getMethod(), req.getRequestURI(), ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong. Please try again.", req, null);
    }

    private ResponseEntity<ErrorResponse> build(
        HttpStatus status, String message, HttpServletRequest req, List<ErrorResponse.FieldError> fieldErrors
    ) {
        ErrorResponse body = ErrorResponse.builder()
            .status(status.value())
            .error(status.getReasonPhrase())
            .message(message)
            .path(req.getRequestURI())
            .timestamp(Instant.now())
            .fieldErrors(fieldErrors)
            .build();
        return ResponseEntity.status(status).body(body);
    }
}
