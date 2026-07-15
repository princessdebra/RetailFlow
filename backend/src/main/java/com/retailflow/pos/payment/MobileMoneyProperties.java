package com.retailflow.pos.payment;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Mobile-money configuration. Out of the box {@code provider=simulated}, so the
 * feature runs end to end with no credentials — flip to {@code mpesa} and fill
 * the Daraja block for a live KE deployment.
 */
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "retailflow.mobile-money")
public class MobileMoneyProperties {

    /** Active rail: {@code simulated} | {@code mpesa} | {@code paystack}. */
    private PaymentProvider provider = PaymentProvider.simulated;

    /** How long the simulator waits before auto-confirming a prompt. */
    private long simulatedConfirmSeconds = 6;

    private final Mpesa mpesa = new Mpesa();

    @Getter
    @Setter
    public static class Mpesa {
        /** Safaricom Daraja base URL — sandbox by default. */
        private String baseUrl = "https://sandbox.safaricom.co.ke";
        private String consumerKey = "";
        private String consumerSecret = "";
        /** Lipa Na M-Pesa shortcode (PayBill/Till) and its passkey. */
        private String shortcode = "";
        private String passkey = "";
        /** Publicly reachable URL Daraja posts the STK result to. */
        private String callbackUrl = "";
    }
}
