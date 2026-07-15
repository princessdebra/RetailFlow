package com.retailflow.pos.supplier;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.supplier.dto.SupplierDto;
import com.retailflow.pos.supplier.dto.SupplierInput;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private final SupplierService supplierService;

    @GetMapping
    public ResponseEntity<List<SupplierDto>> list(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(supplierService.list(businessId));
    }

    @PostMapping
    public ResponseEntity<SupplierDto> create(@Valid @RequestBody SupplierInput input) {
        return ResponseEntity.ok(supplierService.create(TenantContext.getBusinessId(), input));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SupplierDto> update(@PathVariable String id, @Valid @RequestBody SupplierInput input) {
        return ResponseEntity.ok(supplierService.update(TenantContext.getBusinessId(), id, input));
    }
}
