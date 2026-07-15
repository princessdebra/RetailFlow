package com.retailflow.pos.auth;

import com.retailflow.pos.auth.dto.*;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.security.jwt.JwtPrincipal;
import com.retailflow.pos.security.jwt.JwtService;
import com.retailflow.pos.security.jwt.TokenType;
import com.retailflow.pos.user.User;
import com.retailflow.pos.user.UserMapper;
import com.retailflow.pos.user.UserRepository;
import com.retailflow.pos.user.UserStatus;
import java.util.List;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginRateLimiter rateLimiter;
    private final RefreshTokenRevocationService revocationService;
    private final PasswordResetService passwordResetService;
    private final InviteTokenService inviteTokenService;
    private final Environment environment;

    public AuthService(
        UserRepository userRepository,
        UserMapper userMapper,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        LoginRateLimiter rateLimiter,
        RefreshTokenRevocationService revocationService,
        PasswordResetService passwordResetService,
        InviteTokenService inviteTokenService,
        Environment environment
    ) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.rateLimiter = rateLimiter;
        this.revocationService = revocationService;
        this.passwordResetService = passwordResetService;
        this.inviteTokenService = inviteTokenService;
        this.environment = environment;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();

        if (rateLimiter.isBlocked(email)) {
            throw ApiException.unauthorized("Too many failed attempts. Try again in a few minutes.");
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || user.getPasswordHash() == null
            || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            // The null-passwordHash case is an invited-but-not-yet-accepted
            // employee (see User's Javadoc / V3 migration) — same generic
            // failure message as a wrong password, not a crash and not a
            // hint that this account "exists but isn't ready yet."
            rateLimiter.recordFailure(email);
            throw ApiException.unauthorized("That email and password don't match an account.");
        }
        if (!user.isActive()) {
            // Deliberately the same generic message as a wrong password —
            // don't tell an unauthenticated caller *why* a specific account
            // can't log in (account enumeration).
            throw ApiException.unauthorized("That email and password don't match an account.");
        }

        rateLimiter.recordSuccess(email);

        String roleCode = user.getRole().getCode().name();
        String accessToken = jwtService.issueAccessToken(user.getId(), user.getBusinessId(), roleCode, user.getEmail());
        String refreshToken = jwtService.issueRefreshToken(user.getId());

        return LoginResponse.builder()
            .accessToken(accessToken)
            .refreshToken(refreshToken)
            .user(userMapper.toDto(user))
            .businessIds(List.of(user.getBusinessId())) // single-element: see README's modeling note
            .build();
    }

    @Transactional(readOnly = true)
    public RefreshResponse refresh(RefreshRequest request) {
        JwtPrincipal principal;
        try {
            principal = jwtService.parse(request.getRefreshToken());
        } catch (Exception e) {
            throw ApiException.unauthorized("This session has expired. Please sign in again.");
        }
        if (principal.getType() != TokenType.REFRESH) {
            throw ApiException.unauthorized("Invalid refresh token.");
        }
        if (revocationService.isRevoked(principal.getJti())) {
            throw ApiException.unauthorized("This session has been signed out. Please sign in again.");
        }

        // Re-read the user fresh rather than trusting any embedded claim —
        // a refresh token only ever carries userId + jti (see JwtService).
        User user = userRepository.findById(principal.getUserId())
            .orElseThrow(() -> ApiException.unauthorized("Account no longer exists."));
        if (!user.isActive()) {
            throw ApiException.unauthorized("This account is no longer active.");
        }

        // Rotate: the old refresh token can never be used again, even if
        // it leaks after this point.
        long remaining = jwtService.remainingSeconds(request.getRefreshToken());
        revocationService.revoke(principal.getJti(), remaining);

        String roleCode = user.getRole().getCode().name();
        String newAccessToken = jwtService.issueAccessToken(user.getId(), user.getBusinessId(), roleCode, user.getEmail());
        String newRefreshToken = jwtService.issueRefreshToken(user.getId());

        return RefreshResponse.builder()
            .accessToken(newAccessToken)
            .refreshToken(newRefreshToken)
            .build();
    }

    public void logout(LogoutRequest request) {
        try {
            JwtPrincipal principal = jwtService.parse(request.getRefreshToken());
            if (principal.getType() == TokenType.REFRESH) {
                long remaining = jwtService.remainingSeconds(request.getRefreshToken());
                revocationService.revoke(principal.getJti(), remaining);
            }
        } catch (Exception e) {
            // An already-expired or malformed token on logout is a no-op,
            // not an error — the goal (this token can't be used) is already
            // satisfied either way.
        }
    }

    @Transactional(readOnly = true)
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmail(email).orElse(null);

        // Always behave identically whether or not the email exists — see
        // the brief: "never reveals if the email exists." Real delivery
        // (sending an email) is not implemented; see the class Javadoc.
        String devToken = null;
        if (user != null) {
            String token = passwordResetService.issueToken(user.getId());
            if (!isProdProfile()) {
                devToken = token;
            }
            // TODO(production): send `token` via email here instead of
            // returning it. Nothing currently sends real email.
        }
        return ForgotPasswordResponse.builder().devToken(devToken).build();
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String userId = passwordResetService.consumeToken(request.getToken())
            .orElseThrow(() -> ApiException.badRequest("This reset link is invalid or has expired."));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("Account no longer exists."));
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    /**
     * An invited employee accepting their invite: the token (single-use, from
     * Redis) is the only thing that says WHICH account this is for — never a
     * client-supplied id or email. Sets the name + password the invite left
     * blank, flips the account to active, and logs them straight in (same
     * token pair as login/register) so there's no separate sign-in step.
     */
    @Transactional
    public LoginResponse acceptInvite(AcceptInviteRequest request) {
        String userId = inviteTokenService.consumeToken(request.getToken())
            .orElseThrow(() -> ApiException.badRequest("This invite link is invalid or has expired."));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("This invitation no longer exists."));

        // Guard against double-accept or a token aimed at an already-active
        // account: only a still-pending invite (no password yet) can be accepted.
        if (user.getStatus() != UserStatus.invited || user.getPasswordHash() != null) {
            throw ApiException.badRequest("This invitation has already been accepted.");
        }

        user.setName(request.getName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setStatus(UserStatus.active);
        user = userRepository.save(user);

        String roleCode = user.getRole().getCode().name();
        String accessToken = jwtService.issueAccessToken(user.getId(), user.getBusinessId(), roleCode, user.getEmail());
        String refreshToken = jwtService.issueRefreshToken(user.getId());

        return LoginResponse.builder()
            .accessToken(accessToken)
            .refreshToken(refreshToken)
            .user(userMapper.toDto(user))
            .businessIds(List.of(user.getBusinessId()))
            .build();
    }

    @Transactional(readOnly = true)
    public UserDto me(String userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> ApiException.notFound("User not found."));
        return userMapper.toDto(user);
    }

    private boolean isProdProfile() {
        for (String profile : environment.getActiveProfiles()) {
            if ("prod".equalsIgnoreCase(profile)) {
                return true;
            }
        }
        return false;
    }
}
