package com.retailflow.pos.business;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.retailflow.pos.business.dto.AttributeDefDto;
import com.retailflow.pos.business.dto.BusinessDto;
import com.retailflow.pos.business.dto.BusinessInput;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.common.tenant.TenantGuard;
import jakarta.validation.Valid;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Serves the frontend's {@code api.listBusinesses()} call, plus the
 * Module 10 additions: business profile update, and the per-business
 * custom product-attribute schema (read/write as structured JSON via
 * Jackson directly on {@code Business.attributeSchemaJson} — no separate
 * mapper needed for a single raw-JSON column).
 *
 * Attribute-schema write is owner-only, matching the frontend's Settings
 * gate; profile update has no role restriction in the frontend either, so
 * none is added here.
 */
@RestController
@RequestMapping("/api/v1/businesses")
@RequiredArgsConstructor
public class BusinessController {

    private final BusinessRepository businessRepository;
    private final BusinessMapper businessMapper;
    private final ObjectMapper objectMapper;

    @GetMapping
    public ResponseEntity<List<BusinessDto>> list() {
        return ResponseEntity.ok(List.of(businessMapper.toDto(currentBusiness())));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BusinessDto> update(@PathVariable String id, @Valid @RequestBody BusinessInput input) {
        TenantGuard.requireMatch(id);
        Business business = currentBusiness();
        business.setName(input.getName().trim());
        business.setType(input.getType());
        business.setCurrency(input.getCurrency());
        business.setTaxRate(input.getTaxRate());
        business.setLogoText(input.getLogoText().toUpperCase());
        return ResponseEntity.ok(businessMapper.toDto(businessRepository.save(business)));
    }

    @GetMapping("/{id}/attribute-schema")
    public ResponseEntity<List<AttributeDefDto>> getAttributeSchema(@PathVariable String id) {
        TenantGuard.requireMatch(id);
        return ResponseEntity.ok(readSchema(currentBusiness()));
    }

    @PutMapping("/{id}/attribute-schema")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<List<AttributeDefDto>> setAttributeSchema(
        @PathVariable String id, @Valid @RequestBody List<AttributeDefDto> fields
    ) {
        TenantGuard.requireMatch(id);

        Set<String> keys = new HashSet<>();
        for (AttributeDefDto f : fields) {
            if (!keys.add(f.getKey())) {
                throw ApiException.conflict("Field keys must be unique.");
            }
        }

        Business business = currentBusiness();
        try {
            business.setAttributeSchemaJson(objectMapper.writeValueAsString(fields));
        } catch (Exception e) {
            throw ApiException.unprocessable("Couldn't save product fields.");
        }
        businessRepository.save(business);
        return ResponseEntity.ok(fields);
    }

    private Business currentBusiness() {
        return businessRepository.findById(TenantContext.getBusinessId())
            .orElseThrow(() -> ApiException.notFound("Business not found."));
    }

    private List<AttributeDefDto> readSchema(Business business) {
        String json = business.getAttributeSchemaJson();
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<AttributeDefDto>>() { });
        } catch (Exception e) {
            return List.of();
        }
    }
}
