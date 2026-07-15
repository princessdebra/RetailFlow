package com.retailflow.pos.customer;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.customer.dto.CustomerDto;
import com.retailflow.pos.customer.dto.CustomerInput;
import com.retailflow.pos.customer.dto.PurchaseHistoryRowDto;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * GET (list) takes businessId as a query param, validated. Create/update
 * take none at all, relying purely on TenantContext — same convention as
 * ProductController. Purchase history also takes businessId as a query
 * param, matching the frontend's existing
 * {@code GET /customers/{id}/purchases?businessId=} contract shape.
 */
@RestController
@RequestMapping("/api/v1/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerService customerService;

    @GetMapping
    public ResponseEntity<List<CustomerDto>> list(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(customerService.list(businessId));
    }

    @PostMapping
    public ResponseEntity<CustomerDto> create(@Valid @RequestBody CustomerInput input) {
        return ResponseEntity.ok(customerService.create(TenantContext.getBusinessId(), input));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CustomerDto> update(@PathVariable String id, @Valid @RequestBody CustomerInput input) {
        return ResponseEntity.ok(customerService.update(TenantContext.getBusinessId(), id, input));
    }

    @GetMapping("/{id}/purchases")
    public ResponseEntity<List<PurchaseHistoryRowDto>> purchases(
        @PathVariable String id,
        @RequestParam String businessId
    ) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(customerService.purchases(businessId, id));
    }
}
