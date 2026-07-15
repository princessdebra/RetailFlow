package com.retailflow.pos.supplier;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.inventory.InventoryService;
import com.retailflow.pos.inventory.dto.ReceiveInput;
import com.retailflow.pos.product.Product;
import com.retailflow.pos.product.ProductRepository;
import com.retailflow.pos.supplier.dto.*;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Status flow draft -> sent -> received -> closed, enforced here (ALLOWED
 * map), not by a DB trigger — easy to read and change. Receiving a PO
 * writes through {@link InventoryService#receive} for every line — the
 * SAME entry point manual stock receipts use, so the ledger stays unified
 * (mirrors the frontend's identical design decision).
 */
@Service
public class PurchaseOrderService {

    private static final Map<PurchaseOrderStatus, EnumSet<PurchaseOrderStatus>> ALLOWED = new EnumMap<>(PurchaseOrderStatus.class);
    static {
        ALLOWED.put(PurchaseOrderStatus.draft, EnumSet.of(PurchaseOrderStatus.sent));
        ALLOWED.put(PurchaseOrderStatus.sent, EnumSet.of(PurchaseOrderStatus.received));
        ALLOWED.put(PurchaseOrderStatus.received, EnumSet.of(PurchaseOrderStatus.closed));
        ALLOWED.put(PurchaseOrderStatus.closed, EnumSet.noneOf(PurchaseOrderStatus.class));
    }

    private final PurchaseOrderRepository poRepository;
    private final PurchaseOrderItemRepository itemRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;

    public PurchaseOrderService(
        PurchaseOrderRepository poRepository,
        PurchaseOrderItemRepository itemRepository,
        SupplierRepository supplierRepository,
        ProductRepository productRepository,
        InventoryService inventoryService
    ) {
        this.poRepository = poRepository;
        this.itemRepository = itemRepository;
        this.supplierRepository = supplierRepository;
        this.productRepository = productRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional(readOnly = true)
    public List<PurchaseOrderDto> list(String businessId) {
        return poRepository.findAllByBusinessIdOrderByCreatedAtDesc(businessId).stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public PurchaseOrderDto create(String businessId, POInput input) {
        Supplier supplier = supplierRepository.findById(input.getSupplierId())
            .filter(s -> businessId.equals(s.getBusinessId()))
            .orElseThrow(() -> ApiException.notFound("Supplier not found."));

        PurchaseOrder po = new PurchaseOrder();
        po.setBusinessId(businessId);
        po.setSupplierId(supplier.getId());
        po.setStatus(PurchaseOrderStatus.draft);
        po.setNotes(blankToNull(input.getNotes()));
        po = poRepository.save(po);

        for (POLineInput line : input.getLines()) {
            Product product = productRepository.findById(line.getProductId())
                .filter(p -> businessId.equals(p.getBusinessId()))
                .orElseThrow(() -> ApiException.notFound("Product not found."));
            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setBusinessId(businessId);
            item.setPurchaseOrderId(po.getId());
            item.setProductId(product.getId());
            item.setQuantity(line.getQuantity());
            item.setUnitCost(line.getUnitCost());
            item.setReceivedQuantity(0);
            itemRepository.save(item);
        }

        return toDto(po);
    }

    @Transactional
    public PurchaseOrderDto updateStatus(String businessId, String poId, UpdateStatusRequest request) {
        PurchaseOrder po = findOwned(businessId, poId);
        PurchaseOrderStatus target = request.getStatus();
        if (!ALLOWED.get(po.getStatus()).contains(target)) {
            throw ApiException.unprocessable("Can't move from \"" + po.getStatus() + "\" to \"" + target + "\".");
        }
        po.setStatus(target);
        poRepository.save(po);
        return toDto(po);
    }

    /**
     * Receive a PO — only valid from {@code sent}. Writes a stock receipt
     * for every line via {@link InventoryService#receive}, then moves the
     * PO to {@code received}. All in one transaction: a partial receive
     * never happens.
     */
    @Transactional
    public PurchaseOrderDto receive(String businessId, String poId) {
        PurchaseOrder po = findOwned(businessId, poId);
        if (po.getStatus() != PurchaseOrderStatus.sent) {
            throw ApiException.unprocessable("Only a 'sent' PO can be received.");
        }

        Supplier supplier = supplierRepository.findById(po.getSupplierId()).orElse(null);
        String supplierName = supplier != null ? supplier.getName() : "supplier";

        List<PurchaseOrderItem> items = itemRepository.findAllByPurchaseOrderId(po.getId());
        for (PurchaseOrderItem item : items) {
            int outstanding = item.getQuantity() - item.getReceivedQuantity();
            if (outstanding > 0) {
                ReceiveInput receiveInput = new ReceiveInput();
                receiveInput.setProductId(item.getProductId());
                receiveInput.setQuantity(outstanding);
                receiveInput.setReference("PO " + po.getId() + " from " + supplierName);
                inventoryService.receive(businessId, receiveInput);

                item.setReceivedQuantity(item.getQuantity());
                itemRepository.save(item);
            }
        }

        po.setStatus(PurchaseOrderStatus.received);
        poRepository.save(po);
        return toDto(po);
    }

    private PurchaseOrder findOwned(String businessId, String poId) {
        PurchaseOrder po = poRepository.findById(poId)
            .orElseThrow(() -> ApiException.notFound("PO not found."));
        if (!businessId.equals(po.getBusinessId())) {
            throw ApiException.notFound("PO not found.");
        }
        return po;
    }

    private PurchaseOrderDto toDto(PurchaseOrder po) {
        Supplier supplier = supplierRepository.findById(po.getSupplierId()).orElse(null);
        List<PurchaseOrderItem> items = itemRepository.findAllByPurchaseOrderId(po.getId());

        List<POLineDto> lineDtos = items.stream().map(item -> {
            Product product = productRepository.findById(item.getProductId()).orElse(null);
            POLineDto dto = new POLineDto();
            dto.setProductId(item.getProductId());
            dto.setProductName(product != null ? product.getName() : "Unknown");
            dto.setSku(product != null ? product.getSku() : "");
            dto.setQuantity(item.getQuantity());
            dto.setUnitCost(item.getUnitCost());
            dto.setReceivedQty(item.getReceivedQuantity());
            return dto;
        }).toList();

        PurchaseOrderDto dto = new PurchaseOrderDto();
        dto.setId(po.getId());
        dto.setBusinessId(po.getBusinessId());
        dto.setSupplierId(po.getSupplierId());
        dto.setSupplierName(supplier != null ? supplier.getName() : "Unknown");
        dto.setStatus(po.getStatus().name());
        dto.setLines(lineDtos);
        dto.setNotes(po.getNotes());
        dto.setCreatedAt(po.getCreatedAt().toString());
        dto.setUpdatedAt(po.getUpdatedAt().toString());
        return dto;
    }

    private String blankToNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}
