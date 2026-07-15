package com.retailflow.pos.user;

import com.retailflow.pos.auth.InviteTokenService;
import com.retailflow.pos.business.BusinessRepository;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.notification.EmailService;
import com.retailflow.pos.user.dto.EmployeeDto;
import com.retailflow.pos.user.dto.InviteEmployeeRequest;
import com.retailflow.pos.user.dto.UpdateEmployeeRequest;
import java.util.List;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * List is open to any authenticated member of the business (matches the
 * frontend: every role can view the team page). Invite and update are
 * restricted to OWNER at the controller layer via {@code @PreAuthorize} —
 * this is the first real use of the method security Module 2 turned on.
 */
@Service
public class EmployeeService {

    private final UserRepository userRepository;
    private final EmployeeMapper employeeMapper;
    private final RoleRepository roleRepository;
    private final InviteTokenService inviteTokenService;
    private final BusinessRepository businessRepository;
    private final EmailService emailService;
    private final Environment environment;

    public EmployeeService(
        UserRepository userRepository,
        EmployeeMapper employeeMapper,
        RoleRepository roleRepository,
        InviteTokenService inviteTokenService,
        BusinessRepository businessRepository,
        EmailService emailService,
        Environment environment
    ) {
        this.userRepository = userRepository;
        this.employeeMapper = employeeMapper;
        this.roleRepository = roleRepository;
        this.inviteTokenService = inviteTokenService;
        this.businessRepository = businessRepository;
        this.emailService = emailService;
        this.environment = environment;
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto> list(String businessId) {
        return userRepository.findAllByBusinessIdOrderByCreatedAtAsc(businessId).stream()
            .map(employeeMapper::toDto)
            .toList();
    }

    @Transactional
    public EmployeeDto invite(String businessId, InviteEmployeeRequest request) {
        if (request.getRole() == RoleCode.OWNER) {
            throw ApiException.badRequest("Can't invite someone as an owner.");
        }
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw ApiException.conflict("That email is already on a team.");
        }

        Role role = roleRepository.findByCode(request.getRole())
            .orElseThrow(() -> ApiException.unprocessable("That role isn't configured."));

        User invited = new User();
        invited.setBusinessId(businessId);
        invited.setRole(role);
        invited.setEmail(email);
        invited.setStatus(UserStatus.invited);
        // name and passwordHash deliberately left null — the invitee sets both
        // when they accept (see AuthService.acceptInvite).
        invited = userRepository.save(invited);

        // Issue the one-time acceptance token, then email the accept link to the
        // invitee. When email is disabled (the default) the token also rides
        // back in the response so the owner can share the link manually —
        // mirrors forgot-password's devToken.
        String token = inviteTokenService.issueToken(invited.getId());

        String businessName = businessRepository.findById(businessId)
            .map(b -> b.getName()).orElse("your team");
        String inviterName = userRepository.findById(TenantContext.getUserId())
            .map(User::getName).orElse("A teammate");
        emailService.sendTeamInvite(email, businessName, inviterName, humanizeRole(request.getRole()), token);

        EmployeeDto dto = employeeMapper.toDto(invited);
        // Keep surfacing the token for the manual-link fallback whenever email
        // isn't actually delivering it (disabled, or outside production).
        if (!emailService.isEnabled() || !isProdProfile()) {
            dto.setAcceptToken(token);
        }
        return dto;
    }

    /** "INVENTORY_CLERK" → "Inventory clerk" for human-facing copy. */
    private String humanizeRole(RoleCode role) {
        String words = role.name().toLowerCase().replace('_', ' ');
        return Character.toUpperCase(words.charAt(0)) + words.substring(1);
    }

    private boolean isProdProfile() {
        for (String profile : environment.getActiveProfiles()) {
            if ("prod".equalsIgnoreCase(profile)) {
                return true;
            }
        }
        return false;
    }

    @Transactional
    public EmployeeDto update(String businessId, String employeeId, UpdateEmployeeRequest request) {
        User user = userRepository.findById(employeeId)
            .orElseThrow(() -> ApiException.notFound("Team member not found."));
        if (!businessId.equals(user.getBusinessId())) {
            // Reachable only if the Hibernate tenant filter were somehow
            // bypassed — defensive, not load-bearing. See TenantGuard.
            throw ApiException.notFound("Team member not found.");
        }
        if (user.getRole().getCode() == RoleCode.OWNER) {
            throw ApiException.badRequest("The owner's role and status can't be changed here.");
        }

        if (request.getRole() != null) {
            if (request.getRole() == RoleCode.OWNER) {
                throw ApiException.badRequest("Can't promote someone to owner.");
            }
            Role role = roleRepository.findByCode(request.getRole())
                .orElseThrow(() -> ApiException.unprocessable("That role isn't configured."));
            user.setRole(role);
        }
        if (request.getStatus() != null) {
            user.setStatus(request.getStatus());
        }

        user = userRepository.save(user);
        return employeeMapper.toDto(user);
    }
}
