package com.retailflow.pos.sales;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.sales.dto.CheckoutRequest;
import com.retailflow.pos.sales.dto.SaleDto;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Same conventions as the rest of this codebase: POST takes no businessId
 * at all (relies purely on TenantContext, nothing client-supplied to
 * distrust); GET (list) takes it as a query param, validated; bare-array
 * response with an X-Total-Count header for pagination, matching
 * ProductController's resolution of the same brief-vs-frontend tension.
 */
@RestController
@RequestMapping("/api/v1/sales")
@RequiredArgsConstructor
public class SalesController {

    private final CheckoutService checkoutService;
    private final SaleQueryService saleQueryService;

    @PostMapping
    public ResponseEntity<SaleDto> checkout(@Valid @RequestBody CheckoutRequest request) {
        return ResponseEntity.ok(checkoutService.checkout(TenantContext.getBusinessId(), request));
    }

    @GetMapping
    public ResponseEntity<List<SaleDto>> list(
        @RequestParam String businessId,
        @PageableDefault(size = 200, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        TenantGuard.requireMatch(businessId);
        Page<SaleDto> page = saleQueryService.list(businessId, pageable);
        return ResponseEntity.ok()
            .header("X-Total-Count", String.valueOf(page.getTotalElements()))
            .body(page.getContent());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SaleDto> getById(@PathVariable String id) {
        return ResponseEntity.ok(saleQueryService.getById(TenantContext.getBusinessId(), id));
    }
}
