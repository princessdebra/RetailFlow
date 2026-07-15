package com.retailflow.pos.business;

import com.retailflow.pos.business.dto.RegisterRequest;
import com.retailflow.pos.business.dto.RegisterResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Lives under {@code /api/v1/auth} (matching the frontend's
 * {@code onboardingApi.register} call), even though the logic itself is
 * about creating a business, not authenticating one — registration and
 * login are the same "front door" surface from the client's perspective.
 */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class RegisterController {

    private final RegisterService registerService;

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(registerService.register(request));
    }
}
