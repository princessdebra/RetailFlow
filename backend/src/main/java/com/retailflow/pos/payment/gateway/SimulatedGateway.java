package com.retailflow.pos.payment.gateway;

import com.retailflow.pos.payment.PaymentProvider;
import org.springframework.stereotype.Component;

/**
 * The zero-credential rail. It "accepts" every prompt instantly and returns a
 * synthetic correlation id; the actual confirmation is applied later by
 * {@code MobileMoneyService} on a timer (see {@code confirmAfter}). This is
 * what makes the whole feature demoable on a laptop with no Daraja account —
 * pull the wifi, ring up a mobile-money sale, watch it confirm.
 */
@Component
public class SimulatedGateway implements MobileMoneyGateway {

    @Override
    public PaymentProvider provider() {
        return PaymentProvider.simulated;
    }

    @Override
    public StkPushResult push(StkPushRequest request) {
        return StkPushResult.accepted("SIM-" + request.intentId());
    }
}
