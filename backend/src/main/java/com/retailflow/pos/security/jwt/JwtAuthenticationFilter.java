package com.retailflow.pos.security.jwt;

import com.retailflow.pos.common.tenant.TenantContext;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Runs once per request, before Spring Security's normal authentication
 * processing. On a valid access token it does two things:
 *   1. Populates the Spring Security context (so {@code @PreAuthorize} and
 *      {@code hasRole(...)} work) with an authority of {@code ROLE_<code>} —
 *      Spring Security's {@code hasRole("OWNER")} convention strips the
 *      "ROLE_" prefix internally, so the authority must include it.
 *   2. Populates {@link TenantContext} — this is what {@code TenantFilterAspect}
 *      reads to scope every query to the right business. Cleared in a
 *      {@code finally} block UNCONDITIONALLY: if a worker thread is reused
 *      for the next request without this, that next request could silently
 *      run under the previous request's tenant — a severe cross-tenant leak.
 *
 * A missing or invalid token is not an error here — it just means the
 * request proceeds unauthenticated, and Spring Security's
 * {@code anyRequest().authenticated()} rule (plus the 401 entry point in
 * SecurityConfig) handles rejecting it for protected endpoints. Public
 * endpoints (health, auth) work fine with no token at all.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
        @NonNull HttpServletRequest request,
        @NonNull HttpServletResponse response,
        @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            String token = extractToken(request);
            if (token != null) {
                authenticate(token);
            }
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    private void authenticate(String token) {
        try {
            JwtPrincipal principal = jwtService.parse(token);
            if (principal.getType() != TokenType.ACCESS) {
                // A refresh token presented as a Bearer token for a normal API
                // call — refuse to authenticate with it. Refresh tokens are
                // only ever sent to POST /api/v1/auth/refresh, in the body.
                log.debug("Rejected non-access token presented as a bearer token");
                return;
            }

            var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + principal.getRole()));
            var authentication = new UsernamePasswordAuthenticationToken(
                principal.getUserId(), null, authorities
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);

            TenantContext.set(principal.getBusinessId(), principal.getUserId(), principal.getRole());
        } catch (JwtException | IllegalArgumentException e) {
            // Expired, malformed, or signed with a different key. Leave the
            // request unauthenticated rather than throwing — let the
            // security chain's normal 401 handling take over.
            log.debug("Bearer token rejected: {}", e.getMessage());
        }
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            return header.substring(BEARER_PREFIX.length());
        }
        return null;
    }
}
