package com.retailflow.pos.product;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.inventory.Inventory;
import com.retailflow.pos.inventory.InventoryRepository;
import com.retailflow.pos.product.dto.ProductDto;
import com.retailflow.pos.product.dto.ProductInput;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final InventoryRepository inventoryRepository;

    public ProductService(ProductRepository productRepository, ProductMapper productMapper, InventoryRepository inventoryRepository) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional(readOnly = true)
    public Page<ProductDto> list(String businessId, String categoryId, ProductStatus status, String q, Pageable pageable) {
        Specification<Product> spec = ProductSpecifications.belongsToBusiness(businessId)
            .and(ProductSpecifications.hasCategory(categoryId))
            .and(ProductSpecifications.hasStatus(status))
            .and(ProductSpecifications.matchesSearch(q));
        Page<Product> page = productRepository.findAll(spec, pageable);

        // Bulk-fetch onHand for everything on this page in one query —
        // Page.map() operates element-by-element, so the batching has to
        // happen before that, on the raw content list.
        List<String> productIds = page.getContent().stream().map(Product::getId).toList();
        Map<String, Integer> onHandByProduct = new HashMap<>();
        for (Inventory inv : inventoryRepository.findAllByProductIdIn(productIds)) {
            onHandByProduct.put(inv.getProductId(), inv.getOnHand());
        }

        List<ProductDto> dtos = page.getContent().stream()
            .map(p -> toDtoWithStock(p, onHandByProduct.getOrDefault(p.getId(), 0)))
            .toList();
        return new PageImpl<>(dtos, pageable, page.getTotalElements());
    }

    @Transactional
    public ProductDto create(String businessId, ProductInput input) {
        String sku = input.getSku().trim();
        if (productRepository.findByBusinessIdAndSkuIgnoreCaseAndStatus(businessId, sku, ProductStatus.active).isPresent()) {
            throw ApiException.conflict("A product with this SKU already exists.");
        }
        String barcode = blankToNull(input.getBarcode());
        if (barcode != null && productRepository.existsByBusinessIdAndBarcodeAndStatus(businessId, barcode, ProductStatus.active)) {
            throw ApiException.conflict("A product with this barcode already exists.");
        }

        Product product = new Product();
        product.setBusinessId(businessId);
        applyInput(product, input, sku, barcode);
        product = productRepository.save(product);

        // A brand-new product has no Inventory row yet — 0 is the correct,
        // real value here, not a placeholder.
        return toDtoWithStock(product, 0);
    }

    @Transactional
    public ProductDto update(String businessId, String productId, ProductInput input) {
        Product product = findOwned(businessId, productId);

        String sku = input.getSku().trim();
        productRepository.findByBusinessIdAndSkuIgnoreCaseAndStatus(businessId, sku, ProductStatus.active)
            .filter(existing -> !existing.getId().equals(productId))
            .ifPresent(existing -> {
                throw ApiException.conflict("A product with this SKU already exists.");
            });

        String barcode = blankToNull(input.getBarcode());
        applyInput(product, input, sku, barcode);
        product = productRepository.save(product);

        return toDtoWithStock(product, currentOnHand(productId));
    }

    /** Soft archive — the row is never deleted, per the brief. */
    @Transactional
    public ProductDto archive(String businessId, String productId) {
        Product product = findOwned(businessId, productId);
        product.setStatus(ProductStatus.archived);
        product = productRepository.save(product);
        return toDtoWithStock(product, currentOnHand(productId));
    }

    @Transactional
    public ProductDto restore(String businessId, String productId) {
        Product product = findOwned(businessId, productId);
        product.setStatus(ProductStatus.active);
        product = productRepository.save(product);
        return toDtoWithStock(product, currentOnHand(productId));
    }

    private Product findOwned(String businessId, String productId) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> ApiException.notFound("Product not found."));
        if (!businessId.equals(product.getBusinessId())) {
            // Defensive — see EmployeeService's identical check for why.
            throw ApiException.notFound("Product not found.");
        }
        return product;
    }

    private void applyInput(Product product, ProductInput input, String sku, String barcode) {
        product.setSku(sku);
        product.setBarcode(barcode);
        product.setName(input.getName().trim());
        product.setCategoryId(input.getCategoryId());
        product.setCostPrice(input.getCostPrice());
        product.setSellingPrice(input.getSellingPrice());
        product.setReorderLevel(input.getReorderLevel());
        product.setAttributes(input.getAttributes() == null ? java.util.Map.of() : input.getAttributes());
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private int currentOnHand(String productId) {
        return inventoryRepository.findByProductId(productId).map(Inventory::getOnHand).orElse(0);
    }

    private ProductDto toDtoWithStock(Product product, int onHand) {
        ProductDto dto = productMapper.toDto(product);
        dto.setOnHand(onHand);
        return dto;
    }
}
