package com.retailflow.pos.auth;

import com.retailflow.pos.auth.dto.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoints per the brief's Section 7, plus {@code GET /me} (which the
 * frontend's {@code api.getCurrentUser()} already expects, even though
 * Section 7's literal list doesn't enumerate it) and {@code POST /logout}
 * (Section 6.1 explicitly scopes "Login/logout", and a stateless JWT
 * scheme needs an explicit endpoint to make logout actually mean something
 * — see RefreshTokenRevocationService).
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<RefreshResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ResponseEntity.ok(authService.refresh(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
        authService.logout(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ForgotPasswordResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(authService.forgotPassword(request));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/accept-invite")
    public ResponseEntity<LoginResponse> acceptInvite(@Valid @RequestBody AcceptInviteRequest request) {
        // Public, like login/register: the invite token IS the credential, so
        // an invited employee can accept before they have any way to sign in.
        return ResponseEntity.ok(authService.acceptInvite(request));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDto> me(Authentication authentication) {
        // JwtAuthenticationFilter sets the authenticated principal's name to
        // the user's id (see that class) — no separate lookup mechanism needed.
        String userId = authentication.getName();
        return ResponseEntity.ok(authService.me(userId));
    }
}
