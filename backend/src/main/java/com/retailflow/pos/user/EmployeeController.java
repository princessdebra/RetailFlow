package com.retailflow.pos.user;

import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.user.dto.EmployeeDto;
import com.retailflow.pos.user.dto.InviteEmployeeRequest;
import com.retailflow.pos.user.dto.UpdateEmployeeRequest;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/businesses/{businessId}/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;

    @GetMapping
    public ResponseEntity<List<EmployeeDto>> list(@PathVariable String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(employeeService.list(businessId));
    }

    @PostMapping
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<EmployeeDto> invite(
        @PathVariable String businessId,
        @Valid @RequestBody InviteEmployeeRequest request
    ) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(employeeService.invite(businessId, request));
    }

    @PatchMapping("/{employeeId}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<EmployeeDto> update(
        @PathVariable String businessId,
        @PathVariable String employeeId,
        @RequestBody UpdateEmployeeRequest request
    ) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(employeeService.update(businessId, employeeId, request));
    }
}
