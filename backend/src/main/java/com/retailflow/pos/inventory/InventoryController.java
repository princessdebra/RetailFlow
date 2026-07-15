package com.retailflow.pos.inventory;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.inventory.dto.AdjustInput;
import com.retailflow.pos.inventory.dto.InventoryTransactionDto;
import com.retailflow.pos.inventory.dto.ReceiveInput;
import com.retailflow.pos.inventory.dto.StockLevelDto;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Same pattern as Module 4's ProductController: GET takes businessId as a
 * query param (validated against the tenant); receive/adjust take none at
 * all and rely purely on TenantContext, since there's nothing client-
 * supplied to distrust in the first place.
 */
@RestController
@RequestMapping("/api/v1/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping
    public ResponseEntity<List<StockLevelDto>> listStockLevels(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(inventoryService.listStockLevels(businessId));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<InventoryTransactionDto>> listTransactions(
        @RequestParam(required = false) String productId,
        @PageableDefault(size = 200, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        String businessId = TenantContext.getBusinessId();
        return ResponseEntity.ok(inventoryService.listTransactions(businessId, productId, pageable));
    }

    @PostMapping("/receive")
    public ResponseEntity<InventoryTransactionDto> receive(@Valid @RequestBody ReceiveInput input) {
        return ResponseEntity.ok(inventoryService.receive(TenantContext.getBusinessId(), input));
    }

    @PostMapping("/adjust")
    public ResponseEntity<InventoryTransactionDto> adjust(@Valid @RequestBody AdjustInput input) {
        return ResponseEntity.ok(inventoryService.adjust(TenantContext.getBusinessId(), input));
    }
}
