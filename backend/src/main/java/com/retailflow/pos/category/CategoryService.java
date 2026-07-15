package com.retailflow.pos.category;

import com.retailflow.pos.category.dto.CategoryDto;
import com.retailflow.pos.category.dto.CreateCategoryRequest;
import com.retailflow.pos.common.exception.ApiException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;

    public CategoryService(CategoryRepository categoryRepository, CategoryMapper categoryMapper) {
        this.categoryRepository = categoryRepository;
        this.categoryMapper = categoryMapper;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> list(String businessId) {
        return categoryRepository.findAllByBusinessIdOrderByNameAsc(businessId).stream()
            .map(categoryMapper::toDto)
            .toList();
    }

    @Transactional
    public CategoryDto create(String businessId, CreateCategoryRequest request) {
        if (request.getParentId() != null) {
            // Validate the parent actually exists in this business — the
            // Hibernate tenant filter means findById on a foreign business's
            // category id would return empty anyway, but failing with a
            // clear message here beats a confusing later FK error.
            categoryRepository.findById(request.getParentId())
                .orElseThrow(() -> ApiException.badRequest("Parent category not found."));
        }
        if (categoryRepository.existsByBusinessIdAndParentIdAndNameIgnoreCase(
            businessId, request.getParentId(), request.getName().trim())
        ) {
            throw ApiException.conflict("A category with that name already exists here.");
        }

        Category category = new Category();
        category.setBusinessId(businessId);
        category.setName(request.getName().trim());
        category.setParentId(request.getParentId());
        category = categoryRepository.save(category);

        return categoryMapper.toDto(category);
    }
}
