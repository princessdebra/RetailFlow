package com.retailflow.pos.sales;

import com.retailflow.pos.business.Business;
import com.retailflow.pos.business.BusinessRepository;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.customer.CustomerService;
import com.retailflow.pos.fiscal.FiscalReceipt;
import com.retailflow.pos.fiscal.FiscalService;
import com.retailflow.pos.inventory.InventoryService;
import com.retailflow.pos.payment.MobileMoneyService;
import com.retailflow.pos.product.Product;
import com.retailflow.pos.product.ProductRepository;
import com.retailflow.pos.product.ProductStatus;
import com.retailflow.pos.sales.dto.*;
import com.retailflow.pos.user.User;
import com.retailflow.pos.user.UserRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Owns the checkout flow end to end. Two things worth knowing before
 * reading the code:
 *
 * <p><b>Security:</b> {@code SaleLineInput.name/sku/unitPrice} and
 * {@code CheckoutRequest.taxRate} are accepted but never trusted — see
 * those classes' Javadoc. Every price and snapshot here comes from looking
 * up the real {@link Product} and {@link Business}, never from the
 * request body. A line's {@code discount} IS trusted, since that's a
 * genuine per-transaction cashier decision, not a value that should be
 * server-authoritative.
 *
 * <p><b>Atomicity:</b> every line's stock is checked BEFORE anything is
 * written (matching the frontend's exact "validate everything, then write
 * everything" pattern, which was itself unit-tested for this property).
 * The whole method is one {@code @Transactional} boundary, so if anything
 * fails partway — including the authoritative locked check inside
 * {@link InventoryService#recordSaleDeduction}, which is what actually
 * guarantees correctness under concurrency, not the upfront pre-check —
 * everything written so far in this transaction rolls back together. A
 * failed checkout never leaves a half-completed sale.
 *
 * <p><b>Module 7 integration:</b> if the sale has a customerId, loyalty
 * points / total spent / visit count update in this SAME transaction via
 * {@link CustomerService#recordPurchase} — a sale and the loyalty it earns
 * are never allowed to happen independently of each other.
 */
@Service
public class CheckoutService {

    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final PaymentRepository paymentRepository;
    private final ProductRepository productRepository;
    private final BusinessRepository businessRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final CustomerService customerService;
    private final ReceiptNumberService receiptNumberService;
    private final MobileMoneyService mobileMoneyService;
    private final FiscalService fiscalService;
    private final SaleQueryService saleQueryService;
    private final SaleDtoAssembler assembler;

    public CheckoutService(
        SaleRepository saleRepository,
        SaleItemRepository saleItemRepository,
        PaymentRepository paymentRepository,
        ProductRepository productRepository,
        BusinessRepository businessRepository,
        UserRepository userRepository,
        InventoryService inventoryService,
        CustomerService customerService,
        ReceiptNumberService receiptNumberService,
        MobileMoneyService mobileMoneyService,
        FiscalService fiscalService,
        SaleQueryService saleQueryService,
        SaleDtoAssembler assembler
    ) {
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.paymentRepository = paymentRepository;
        this.productRepository = productRepository;
        this.businessRepository = businessRepository;
        this.userRepository = userRepository;
        this.inventoryService = inventoryService;
        this.customerService = customerService;
        this.receiptNumberService = receiptNumberService;
        this.mobileMoneyService = mobileMoneyService;
        this.fiscalService = fiscalService;
        this.saleQueryService = saleQueryService;
        this.assembler = assembler;
    }

    @Transactional
    public SaleDto checkout(String businessId, CheckoutRequest request) {
        Business business = businessRepository.findById(businessId)
            .orElseThrow(() -> ApiException.notFound("Business not found."));

        // Idempotency: a replayed offline sale carries the same client_ref as one
        // that may already be committed. Return that sale untouched rather than
        // ringing it up — and deducting stock — twice. See V8 migration.
        String clientRef = blankToNull(request.getClientRef());
        if (clientRef != null) {
            Sale existing = saleRepository.findByBusinessIdAndClientRef(businessId, clientRef).orElse(null);
            if (existing != null) {
                return saleQueryService.getById(businessId, existing.getId());
            }
        }

        String cashierId = TenantContext.getUserId();
        User cashier = userRepository.findById(cashierId)
            .orElseThrow(() -> ApiException.unauthorized("Cashier account not found."));

        String customerId = blankToNull(request.getCustomerId());
        if (customerId != null && !customerService.existsOwned(businessId, customerId)) {
            throw ApiException.notFound("Customer not found.");
        }

        // Resolve every line against the REAL product first — this is also
        // where price/name/sku get pinned to what's actually true right
        // now, never what the client sent.
        List<ResolvedLine> resolvedLines = new ArrayList<>();
        for (SaleLineInput lineInput : request.getLines()) {
            resolvedLines.add(resolveLine(businessId, lineInput));
        }

        // Validate stock for EVERY line before writing anything at all.
        for (ResolvedLine line : resolvedLines) {
            int onHand = inventoryService.getOnHand(line.product.getId());
            if (line.input.getQuantity() > onHand) {
                throw ApiException.conflict(
                    line.product.getName() + " only has " + onHand + " in stock — reduce the quantity."
                );
            }
        }

        Discount orderDiscount = toDiscount(request.getOrderDiscount());
        List<PricingLine> pricingLines = resolvedLines.stream()
            .map(l -> new PricingLine(l.product.getSellingPrice(), l.input.getQuantity(), toDiscount(l.input.getDiscount())))
            .toList();
        CartTotals totals = PricingCalculator.computeTotals(pricingLines, orderDiscount, business.getTaxRate());

        BigDecimal tenderedTotal = request.getTenders().stream()
            .map(TenderInput::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (tenderedTotal.compareTo(totals.total()) < 0) {
            throw ApiException.unprocessable("Amount tendered is less than the total due.");
        }

        Sale sale = buildSale(businessId, request, business, cashier, orderDiscount, totals);
        sale.setReceiptNo(receiptNumberService.findAvailableReceiptNo(businessId));
        sale = saleRepository.save(sale);

        List<SaleLineDto> lineDtos = new ArrayList<>();
        for (ResolvedLine line : resolvedLines) {
            SaleItem item = new SaleItem();
            item.setSaleId(sale.getId());
            item.setProductId(line.product.getId());
            item.setProductNameSnapshot(line.product.getName());
            item.setSkuSnapshot(line.product.getSku());
            item.setUnitPrice(line.product.getSellingPrice());
            item.setQuantity(line.input.getQuantity());
            Discount lineDiscount = toDiscount(line.input.getDiscount());
            if (lineDiscount != null) {
                item.setLineDiscountType(lineDiscount.type());
                item.setLineDiscountValue(lineDiscount.value());
            }
            saleItemRepository.save(item);

            // The authoritative, lock-protected stock deduction — see class Javadoc.
            inventoryService.recordSaleDeduction(businessId, line.product.getId(), line.input.getQuantity());

            lineDtos.add(assembler.toLineDto(item));
        }

        List<TenderDto> tenderDtos = new ArrayList<>();
        for (TenderInput tenderInput : request.getTenders()) {
            // A mobile tender is only real if it names a confirmed, unspent
            // payment intent for (at least) this amount. consumeForSale throws
            // otherwise — rolling back the whole sale — and stamps the intent
            // as spent so it can't back a second cart. This is the anti-fraud
            // core of the feature: no more trusting an M-Pesa screenshot.
            if (tenderInput.getMethod() == PaymentMethod.mobile) {
                String intentId = blankToNull(tenderInput.getIntentId());
                if (intentId == null) {
                    throw ApiException.unprocessable(
                        "Mobile-money tenders must be confirmed on the customer's phone first."
                    );
                }
                mobileMoneyService.consumeForSale(intentId, tenderInput.getAmount(), sale.getId());
            }

            Payment payment = new Payment();
            payment.setBusinessId(businessId);
            payment.setSaleId(sale.getId());
            payment.setMethod(tenderInput.getMethod());
            payment.setAmount(tenderInput.getAmount());
            payment = paymentRepository.save(payment);

            tenderDtos.add(assembler.toTenderDto(payment));
        }

        // Module 7: loyalty points / total spent / visit count, in the SAME
        // transaction as the sale itself — see class Javadoc.
        if (sale.getCustomerId() != null) {
            customerService.recordPurchase(businessId, sale.getCustomerId(), sale.getTotal());
        }

        // Fiscalize (KRA eTIMS / FIRS). Best-effort — a device outage records a
        // failed receipt but never fails a sale the customer already paid for.
        FiscalReceipt fiscal = fiscalService.fiscalize(sale);

        SaleDto dto = assembler.toSaleDto(sale, lineDtos, tenderDtos);
        dto.setFiscal(fiscalService.toDto(fiscal));
        return dto;
    }

    private Sale buildSale(
        String businessId, CheckoutRequest request, Business business, User cashier, Discount orderDiscount, CartTotals totals
    ) {
        Sale sale = new Sale();
        sale.setBusinessId(businessId);
        sale.setClientRef(blankToNull(request.getClientRef()));
        sale.setCustomerId(blankToNull(request.getCustomerId()));
        sale.setCustomerName(blankToNull(request.getCustomerName()));
        sale.setCashierId(cashier.getId());
        sale.setCashierName(cashier.getName());
        if (orderDiscount != null) {
            sale.setOrderDiscountType(orderDiscount.type());
            sale.setOrderDiscountValue(orderDiscount.value());
        }
        sale.setTaxRate(business.getTaxRate());
        sale.setSubtotal(totals.subtotal());
        sale.setDiscountTotal(totals.discountTotal());
        sale.setTaxTotal(totals.taxTotal());
        sale.setTotal(totals.total());
        return sale;
    }

    private ResolvedLine resolveLine(String businessId, SaleLineInput input) {
        if (input.getQuantity() <= 0) {
            throw ApiException.badRequest("Quantity must be at least 1.");
        }
        Product product = productRepository.findById(input.getProductId())
            .orElseThrow(() -> ApiException.notFound("Product not found."));
        if (!businessId.equals(product.getBusinessId())) {
            throw ApiException.notFound("Product not found.");
        }
        if (product.getStatus() != ProductStatus.active) {
            throw ApiException.badRequest(product.getName() + " is archived and can't be sold.");
        }
        return new ResolvedLine(product, input);
    }

    private Discount toDiscount(DiscountDto dto) {
        if (dto == null) {
            return null;
        }
        return new Discount(dto.getType(), dto.getValue());
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private record ResolvedLine(Product product, SaleLineInput input) {
    }
}
