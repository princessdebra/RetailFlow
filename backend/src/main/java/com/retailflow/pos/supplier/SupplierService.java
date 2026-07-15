package com.retailflow.pos.supplier;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.supplier.dto.SupplierDto;
import com.retailflow.pos.supplier.dto.SupplierInput;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final SupplierMapper supplierMapper;

    public SupplierService(SupplierRepository supplierRepository, SupplierMapper supplierMapper) {
        this.supplierRepository = supplierRepository;
        this.supplierMapper = supplierMapper;
    }

    @Transactional(readOnly = true)
    public List<SupplierDto> list(String businessId) {
        return supplierRepository.findAllByBusinessIdOrderByNameAsc(businessId).stream()
            .map(supplierMapper::toDto).toList();
    }

    @Transactional
    public SupplierDto create(String businessId, SupplierInput input) {
        Supplier s = new Supplier();
        s.setBusinessId(businessId);
        applyInput(s, input);
        return supplierMapper.toDto(supplierRepository.save(s));
    }

    @Transactional
    public SupplierDto update(String businessId, String id, SupplierInput input) {
        Supplier s = supplierRepository.findById(id)
            .orElseThrow(() -> ApiException.notFound("Supplier not found."));
        if (!businessId.equals(s.getBusinessId())) {
            throw ApiException.notFound("Supplier not found.");
        }
        applyInput(s, input);
        return supplierMapper.toDto(supplierRepository.save(s));
    }

    private void applyInput(Supplier s, SupplierInput input) {
        s.setName(input.getName().trim());
        s.setContactName(blankToNull(input.getContactName()));
        s.setPhone(blankToNull(input.getPhone()));
        s.setEmail(blankToNull(input.getEmail()));
    }

    private String blankToNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
