package com.retailflow.pos.business;

import com.retailflow.pos.auth.dto.UserDto;
import com.retailflow.pos.business.dto.RegisterRequest;
import com.retailflow.pos.business.dto.RegisterResponse;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.security.jwt.JwtService;
import com.retailflow.pos.user.Role;
import com.retailflow.pos.user.RoleCode;
import com.retailflow.pos.user.RoleRepository;
import com.retailflow.pos.user.User;
import com.retailflow.pos.user.UserMapper;
import com.retailflow.pos.user.UserRepository;
import com.retailflow.pos.user.UserStatus;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates a new tenant. Runs with no {@code TenantContext} set (there's no
 * tenant yet) — both inserts happen explicitly within one transaction, so a
 * failure on the user insert (e.g. a duplicate email — caught by the global
 * unique constraint) rolls back the business insert too. Nothing is left
 * half-created.
 */
@Service
public class RegisterService {

    private final BusinessRepository businessRepository;
    private final BusinessMapper businessMapper;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public RegisterService(
        BusinessRepository businessRepository,
        BusinessMapper businessMapper,
        UserRepository userRepository,
        UserMapper userMapper,
        RoleRepository roleRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService
    ) {
        this.businessRepository = businessRepository;
        this.businessMapper = businessMapper;
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = request.getOwner().getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        Business business = new Business();
        business.setName(request.getBusiness().getName());
        business.setType(request.getBusiness().getType());
        business.setCurrency(request.getBusiness().getCurrency());
        business.setTaxRate(request.getBusiness().getTaxRate());
        business.setLogoText(monogram(request.getBusiness().getName()));
        business = businessRepository.save(business);

        Role ownerRole = roleRepository.findByCode(RoleCode.OWNER)
            .orElseThrow(() -> ApiException.unprocessable("OWNER role is not configured. Check the V1 seed data."));

        User owner = new User();
        owner.setBusinessId(business.getId());
        owner.setRole(ownerRole);
        owner.setName(request.getOwner().getName());
        owner.setEmail(email);
        owner.setPasswordHash(passwordEncoder.encode(request.getOwner().getPassword()));
        owner.setStatus(UserStatus.active);
        owner = userRepository.save(owner);

        String accessToken = jwtService.issueAccessToken(owner.getId(), business.getId(), RoleCode.OWNER.name(), owner.getEmail());
        String refreshToken = jwtService.issueRefreshToken(owner.getId());

        UserDto userDto = userMapper.toDto(owner);

        return RegisterResponse.builder()
            .accessToken(accessToken)
            .refreshToken(refreshToken)
            .user(userDto)
            .businessIds(List.of(business.getId()))
            .business(businessMapper.toDto(business))
            .build();
    }

    /** Same two-letter monogram convention the frontend uses (lib/constants.ts). */
    private String monogram(String name) {
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 0 || parts[0].isEmpty()) {
            return "··";
        }
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        String first = String.valueOf(parts[0].charAt(0));
        String second = String.valueOf(parts[1].charAt(0));
        return (first + second).toUpperCase();
    }
}
