package com.retailflow.pos.inventory;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.inventory.dto.AdjustDirection;
import com.retailflow.pos.inventory.dto.AdjustInput;
import com.retailflow.pos.inventory.dto.InventoryTransactionDto;
import com.retailflow.pos.inventory.dto.ReceiveInput;
import com.retailflow.pos.inventory.dto.StockLevelDto;
import com.retailflow.pos.product.Product;
import com.retailflow.pos.product.ProductMapper;
import com.retailflow.pos.product.ProductRepository;
import com.retailflow.pos.product.ProductSpecifications;
import com.retailflow.pos.product.ProductStatus;
import com.retailflow.pos.user.User;
import com.retailflow.pos.user.UserRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Owns the only two ways stock can change: {@link #receive}, {@link #adjust},
 * and (called by Module 6's checkout, not exposed as its own REST endpoint)
 * {@link #recordSaleDeduction}. Every one of them appends an immutable
 * {@link InventoryTransaction} AND updates the denormalized {@link Inventory}
 * row's {@code onHand} in the same database transaction — the two must
 * never be allowed to drift apart.
 */
@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final InventoryTransactionMapper transactionMapper;
    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final UserRepository userRepository;

    public InventoryService(
        InventoryRepository inventoryRepository,
        InventoryTransactionRepository transactionRepository,
        InventoryTransactionMapper transactionMapper,
        ProductRepository productRepository,
        ProductMapper productMapper,
        UserRepository userRepository
    ) {
        this.inventoryRepository = inventoryRepository;
        this.transactionRepository = transactionRepository;
        this.transactionMapper = transactionMapper;
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<StockLevelDto> listStockLevels(String businessId) {
        List<Product> products = productRepository.findAll(
            ProductSpecifications.belongsToBusiness(businessId).and(ProductSpecifications.hasStatus(ProductStatus.active)),
            Sort.by("name")
        );
        List<String> productIds = products.stream().map(Product::getId).toList();

        Map<String, Integer> onHandByProduct = new HashMap<>();
        for (Inventory inv : inventoryRepository.findAllByProductIdIn(productIds)) {
            onHandByProduct.put(inv.getProductId(), inv.getOnHand());
        }

        Map<String, Instant> lastMovementByProduct = new HashMap<>();
        for (Object[] row : transactionRepository.findLastMovementByProductIds(businessId, productIds)) {
            lastMovementByProduct.put((String) row[0], (Instant) row[1]);
        }

        return products.stream().map(product -> {
            StockLevelDto dto = new StockLevelDto();
            var productDto = productMapper.toDto(product);
            int onHand = onHandByProduct.getOrDefault(product.getId(), 0);
            productDto.setOnHand(onHand);
            dto.setProduct(productDto);
            dto.setOnHand(onHand);
            Instant lastMovement = lastMovementByProduct.get(product.getId());
            dto.setLastMovement(lastMovement == null ? null : lastMovement.toString());
            return dto;
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryTransactionDto> listTransactions(String businessId, String productId, Pageable pageable) {
        Page<InventoryTransaction> page = (productId == null || productId.isBlank())
            ? transactionRepository.findAllByBusinessId(businessId, pageable)
            : transactionRepository.findAllByBusinessIdAndProductId(businessId, productId, pageable);
        return page.getContent().stream().map(transactionMapper::toDto).toList();
    }

    @Transactional(readOnly = true)
    public int getOnHand(String productId) {
        return inventoryRepository.findByProductId(productId).map(Inventory::getOnHand).orElse(0);
    }

    @Transactional
    public InventoryTransactionDto receive(String businessId, ReceiveInput input) {
        requireActiveProduct(businessId, input.getProductId());

        Inventory inv = getOrCreateForUpdate(businessId, input.getProductId());
        inv.setOnHand(inv.getOnHand() + input.getQuantity());
        inventoryRepository.save(inv);

        InventoryTransaction tx = newTransaction(businessId, input.getProductId(), InventoryTransactionType.receipt, input.getQuantity());
        tx.setReference(blankToNull(input.getReference()));
        tx = transactionRepository.save(tx);

        return transactionMapper.toDto(tx);
    }

    @Transactional
    public InventoryTransactionDto adjust(String businessId, AdjustInput input) {
        requireActiveProduct(businessId, input.getProductId());

        int signedQty = input.getDirection() == AdjustDirection.increase
            ? Math.abs(input.getQuantity())
            : -Math.abs(input.getQuantity());

        Inventory inv = getOrCreateForUpdate(businessId, input.getProductId());
        int newOnHand = inv.getOnHand() + signedQty;
        if (newOnHand < 0) {
            throw ApiException.unprocessable(
                "That would take stock below zero (currently " + inv.getOnHand() + " on hand)."
            );
        }
        inv.setOnHand(newOnHand);
        inventoryRepository.save(inv);

        InventoryTransaction tx = newTransaction(businessId, input.getProductId(), InventoryTransactionType.adjustment, signedQty);
        tx.setReason(input.getReason());
        tx.setNote(blankToNull(input.getNote()));
        tx = transactionRepository.save(tx);

        return transactionMapper.toDto(tx);
    }

    /**
     * Called directly by Module 6's checkout (Spring DI, not a REST
     * endpoint) once a sale is confirmed. Defensively re-checks the
     * negative-stock guard even though the caller is expected to have
     * already validated availability — belt and suspenders on the one
     * operation that, if it ever double-deducted, would corrupt real
     * inventory counts.
     */
    @Transactional
    public void recordSaleDeduction(String businessId, String productId, int quantity) {
        Inventory inv = getOrCreateForUpdate(businessId, productId);
        int newOnHand = inv.getOnHand() - Math.abs(quantity);
        if (newOnHand < 0) {
            throw ApiException.unprocessable("Insufficient stock to complete this sale.");
        }
        inv.setOnHand(newOnHand);
        inventoryRepository.save(inv);

        InventoryTransaction tx = newTransaction(businessId, productId, InventoryTransactionType.sale, -Math.abs(quantity));
        transactionRepository.save(tx);
    }

    private void requireActiveProduct(String businessId, String productId) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> ApiException.notFound("Product not found."));
        if (!businessId.equals(product.getBusinessId())) {
            throw ApiException.notFound("Product not found.");
        }
        if (product.getStatus() != ProductStatus.active) {
            throw ApiException.badRequest("Can't change stock for an archived product.");
        }
    }

    /**
     * Locks the existing row for the duration of this transaction, or
     * creates one at onHand=0 if this product has never had a stock event
     * before. The retry-once-on-conflict handles the rare race where two
     * concurrent first-ever receives for the same brand-new product both
     * see "no row" and both attempt to insert — the loser's insert hits
     * the unique constraint on product_id, and retrying the locked lookup
     * (now that a row exists) resolves it correctly instead of failing.
     */
    private Inventory getOrCreateForUpdate(String businessId, String productId) {
        return inventoryRepository.findByProductIdForUpdate(productId).orElseGet(() -> {
            try {
                Inventory inv = new Inventory();
                inv.setBusinessId(businessId);
                inv.setProductId(productId);
                inv.setOnHand(0);
                return inventoryRepository.save(inv);
            } catch (DataIntegrityViolationException e) {
                return inventoryRepository.findByProductIdForUpdate(productId)
                    .orElseThrow(() -> e);
            }
        });
    }

    private InventoryTransaction newTransaction(String businessId, String productId, InventoryTransactionType type, int delta) {
        InventoryTransaction tx = new InventoryTransaction();
        tx.setBusinessId(businessId);
        tx.setProductId(productId);
        tx.setType(type);
        tx.setQuantityDelta(delta);

        String userId = TenantContext.getUserId();
        tx.setPerformedBy(userId);
        tx.setPerformedByName(resolveUserName(userId));
        return tx;
    }

    /**
     * Every real call path here (receive/adjust controllers, and Module 6's
     * checkout) requires authentication, so userId should always be
     * present in practice — performed_by is NOT NULL at the DB level and
     * would reject an insert otherwise. The "System" fallback only covers
     * performedByName's display label in a defensive edge case that
     * shouldn't be reachable through any legitimate flow.
     */
    private String resolveUserName(String userId) {
        if (userId == null) {
            return "System";
        }
        return userRepository.findById(userId).map(User::getName).orElse("Unknown user");
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
