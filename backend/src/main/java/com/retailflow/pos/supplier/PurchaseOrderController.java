package com.retailflow.pos.supplier;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.supplier.dto.POInput;
import com.retailflow.pos.supplier.dto.PurchaseOrderDto;
import com.retailflow.pos.supplier.dto.UpdateStatusRequest;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private final PurchaseOrderService purchaseOrderService;

    @GetMapping
    public ResponseEntity<List<PurchaseOrderDto>> list(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(purchaseOrderService.list(businessId));
    }

    @PostMapping
    public ResponseEntity<PurchaseOrderDto> create(@Valid @RequestBody POInput input) {
        return ResponseEntity.ok(purchaseOrderService.create(TenantContext.getBusinessId(), input));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<PurchaseOrderDto> updateStatus(
        @PathVariable String id, @Valid @RequestBody UpdateStatusRequest request
    ) {
        return ResponseEntity.ok(purchaseOrderService.updateStatus(TenantContext.getBusinessId(), id, request));
    }

    @PostMapping("/{id}/receive")
    public ResponseEntity<PurchaseOrderDto> receive(@PathVariable String id) {
        return ResponseEntity.ok(purchaseOrderService.receive(TenantContext.getBusinessId(), id));
    }
}
