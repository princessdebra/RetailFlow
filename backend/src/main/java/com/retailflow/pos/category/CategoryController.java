package com.retailflow.pos.category;

import com.retailflow.pos.category.dto.CategoryDto;
import com.retailflow.pos.category.dto.CreateCategoryRequest;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * businessId travels as a query param (GET) / body field (POST) here,
 * matching the frontend's existing contract — see CreateCategoryRequest's
 * Javadoc for the note on this differing from Module 3's path-variable
 * convention. {@link TenantGuard#requireMatch} is reused for both: the
 * check logic doesn't care whether the supplied value came from a path, a
 * query string, or a body field — "never trust a client-supplied
 * business_id" applies the same way regardless of where it appears.
 */
@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public ResponseEntity<List<CategoryDto>> list(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(categoryService.list(businessId));
    }

    @PostMapping
    public ResponseEntity<CategoryDto> create(@Valid @RequestBody CreateCategoryRequest request) {
        TenantGuard.requireMatch(request.getBusinessId());
        return ResponseEntity.ok(categoryService.create(TenantContext.getBusinessId(), request));
    }
}
