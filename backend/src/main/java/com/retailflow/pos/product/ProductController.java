package com.retailflow.pos.product;

import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.product.dto.ProductDto;
import com.retailflow.pos.product.dto.ProductInput;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * GET takes {@code businessId} as a query param (matching the frontend's
 * existing call) and validates it against the authenticated tenant. Every
 * other endpoint here — create, update, archive, restore — deliberately
 * receives NO business id from the client at all (matching the frontend's
 * actual fetch calls, which only ever send the product input/id, never a
 * business id in the body): they use {@link TenantContext#getBusinessId()}
 * directly. There's nothing to validate because there's nothing
 * client-supplied to distrust in the first place — arguably the cleanest
 * version of "never trust a client-supplied business_id" in this codebase.
 *
 * Pagination: the response body stays a bare JSON array (matching the
 * frontend's {@code z.array(productSchema)} parsing) rather than a Page
 * envelope — total count travels in an {@code X-Total-Count} header
 * instead, a common convention for paginated bare-array APIs. The default
 * page size (1000) is large enough that the current frontend's "fetch
 * everything, filter client-side" behavior keeps working unchanged for any
 * catalog under that size; a client that wants real paging just passes
 * explicit {@code page}/{@code size} query params.
 */
@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<List<ProductDto>> list(
        @RequestParam String businessId,
        @RequestParam(required = false) String categoryId,
        @RequestParam(required = false) ProductStatus status,
        @RequestParam(required = false) String q,
        @PageableDefault(size = 1000, sort = "name") Pageable pageable
    ) {
        TenantGuard.requireMatch(businessId);
        Page<ProductDto> page = productService.list(businessId, categoryId, status, q, pageable);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_TYPE, "application/json")
            .header("X-Total-Count", String.valueOf(page.getTotalElements()))
            .body(page.getContent());
    }

    @PostMapping
    public ResponseEntity<ProductDto> create(@Valid @RequestBody ProductInput input) {
        return ResponseEntity.ok(productService.create(TenantContext.getBusinessId(), input));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductDto> update(@PathVariable String id, @Valid @RequestBody ProductInput input) {
        return ResponseEntity.ok(productService.update(TenantContext.getBusinessId(), id, input));
    }

    /** Soft archive — matches the frontend's DELETE call, but never actually deletes the row. */
    @DeleteMapping("/{id}")
    public ResponseEntity<ProductDto> archive(@PathVariable String id) {
        return ResponseEntity.ok(productService.archive(TenantContext.getBusinessId(), id));
    }

    @PostMapping("/{id}/restore")
    public ResponseEntity<ProductDto> restore(@PathVariable String id) {
        return ResponseEntity.ok(productService.restore(TenantContext.getBusinessId(), id));
    }
}
