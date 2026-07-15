package com.retailflow.pos.sales;

import com.retailflow.pos.common.exception.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A plain read-only existence check, deliberately NOT trying to be
 * clever about claiming/reserving a number — see CheckoutService's
 * Javadoc for why. If two concurrent checkouts somehow still race onto the
 * same candidate (this check passing for both, then both attempting the
 * real insert), the LOSER's {@code saleRepository.save(sale)} call in
 * CheckoutService's main transaction fails cleanly with a
 * DataIntegrityViolationException, the whole checkout transaction rolls
 * back (nothing else has been persisted yet at that point), and the
 * client just retries the checkout as a fresh request. That's simpler and
 * more clearly correct than attempting an intra-transaction retry after a
 * failed write — see CheckoutService's history for why that path was
 * abandoned.
 */
@Service
public class ReceiptNumberService {

    private static final int CANDIDATES_TO_TRY = 5;

    private final SaleRepository saleRepository;

    public ReceiptNumberService(SaleRepository saleRepository) {
        this.saleRepository = saleRepository;
    }

    @Transactional(readOnly = true)
    public String findAvailableReceiptNo(String businessId) {
        long base = saleRepository.countByBusinessId(businessId) + 10001;
        for (int i = 0; i < CANDIDATES_TO_TRY; i++) {
            String candidate = "R-" + (base + i);
            if (!saleRepository.existsByBusinessIdAndReceiptNo(businessId, candidate)) {
                return candidate;
            }
        }
        throw ApiException.unprocessable("Could not generate a receipt number. Try again.");
    }
}
