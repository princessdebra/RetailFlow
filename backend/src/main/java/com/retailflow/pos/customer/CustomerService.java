package com.retailflow.pos.customer;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.customer.dto.CustomerDto;
import com.retailflow.pos.customer.dto.CustomerInput;
import com.retailflow.pos.customer.dto.PurchaseHistoryRowDto;
import com.retailflow.pos.sales.Sale;
import com.retailflow.pos.sales.SaleItemRepository;
import com.retailflow.pos.sales.SaleRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * {@link #recordPurchase} is called directly by
 * {@code com.retailflow.pos.sales.CheckoutService} via Spring DI — not its
 * own REST endpoint, exactly like {@code InventoryService#recordSaleDeduction}.
 * Whenever a sale is linked to a customer, loyalty points, total spent, and
 * visit count all update in the same transaction as the sale itself.
 */
@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final CustomerMapper customerMapper;
    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;

    public CustomerService(
        CustomerRepository customerRepository,
        CustomerMapper customerMapper,
        SaleRepository saleRepository,
        SaleItemRepository saleItemRepository
    ) {
        this.customerRepository = customerRepository;
        this.customerMapper = customerMapper;
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> list(String businessId) {
        return customerRepository.findAllByBusinessIdOrderByCreatedAtDesc(businessId).stream()
            .map(customerMapper::toDto)
            .toList();
    }

    @Transactional
    public CustomerDto create(String businessId, CustomerInput input) {
        String phone = input.getPhone().trim();
        if (customerRepository.existsByBusinessIdAndPhone(businessId, phone)) {
            throw ApiException.conflict("A customer with this phone number already exists.");
        }
        Customer customer = new Customer();
        customer.setBusinessId(businessId);
        applyInput(customer, input, phone);
        customer = customerRepository.save(customer);
        return customerMapper.toDto(customer);
    }

    @Transactional
    public CustomerDto update(String businessId, String customerId, CustomerInput input) {
        Customer customer = findOwned(businessId, customerId);

        String phone = input.getPhone().trim();
        customerRepository.findByBusinessIdAndPhone(businessId, phone)
            .filter(existing -> !existing.getId().equals(customerId))
            .ifPresent(existing -> {
                throw ApiException.conflict("A customer with this phone number already exists.");
            });

        applyInput(customer, input, phone);
        customer = customerRepository.save(customer);
        return customerMapper.toDto(customer);
    }

    @Transactional(readOnly = true)
    public List<PurchaseHistoryRowDto> purchases(String businessId, String customerId) {
        findOwned(businessId, customerId); // 404s cleanly if this customer isn't the caller's

        return saleRepository.findAllByBusinessIdAndCustomerIdOrderByCreatedAtDesc(businessId, customerId).stream()
            .map(this::toPurchaseRow)
            .toList();
    }

    /**
     * Called by checkout right after a sale is persisted, if and only if
     * that sale has a customerId. 1 point per currency unit spent, matching
     * the frontend's convention exactly (floor, never rounds up).
     */
    @Transactional
    public void recordPurchase(String businessId, String customerId, BigDecimal saleTotal) {
        Customer customer = customerRepository.findById(customerId)
            .orElseThrow(() -> ApiException.notFound("Customer not found."));
        if (!businessId.equals(customer.getBusinessId())) {
            throw ApiException.notFound("Customer not found.");
        }
        customer.setTotalSpent(customer.getTotalSpent().add(saleTotal));
        customer.setLoyaltyPoints(customer.getLoyaltyPoints() + pointsFor(saleTotal));
        customer.setVisitCount(customer.getVisitCount() + 1);
        customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public boolean existsOwned(String businessId, String customerId) {
        return customerRepository.findById(customerId)
            .filter(c -> businessId.equals(c.getBusinessId()))
            .isPresent();
    }

    private PurchaseHistoryRowDto toPurchaseRow(Sale sale) {
        int itemCount = saleItemRepository.findAllBySaleId(sale.getId()).stream()
            .mapToInt(item -> item.getQuantity())
            .sum();

        PurchaseHistoryRowDto row = new PurchaseHistoryRowDto();
        row.setSaleId(sale.getId());
        row.setReceiptNo(sale.getReceiptNo());
        row.setTotal(sale.getTotal());
        row.setItemCount(itemCount);
        row.setPointsEarned(pointsFor(sale.getTotal()));
        row.setCreatedAt(sale.getCreatedAt().toString());
        return row;
    }

    private int pointsFor(BigDecimal total) {
        return total.setScale(0, RoundingMode.FLOOR).intValue();
    }

    private Customer findOwned(String businessId, String customerId) {
        Customer customer = customerRepository.findById(customerId)
            .orElseThrow(() -> ApiException.notFound("Customer not found."));
        if (!businessId.equals(customer.getBusinessId())) {
            throw ApiException.notFound("Customer not found.");
        }
        return customer;
    }

    private void applyInput(Customer customer, CustomerInput input, String phone) {
        customer.setName(input.getName().trim());
        customer.setPhone(phone);
        customer.setEmail(blankToNull(input.getEmail()));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
