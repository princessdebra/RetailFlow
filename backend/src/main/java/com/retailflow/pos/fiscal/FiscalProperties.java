package com.retailflow.pos.fiscal;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Fiscalization config. Defaults to the built-in simulator so every sale gets a
 * (demo) control code + QR with no credentials — set {@code provider=etims} and
 * fill the eTIMS block for a live Kenyan deployment.
 */
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "retailflow.fiscal")
public class FiscalProperties {

    private FiscalProvider provider = FiscalProvider.simulated;

    /** Base of the public verification URL the receipt QR points at. */
    private String verificationBaseUrl = "https://itax.kra.go.ke/KRA-Portal/invoiceChk.htm";

    private final Etims etims = new Etims();

    @Getter
    @Setter
    public static class Etims {
        /** eTIMS OSCU/VSCU signing endpoint. */
        private String baseUrl = "";
        private String apiKey = "";
        /** Taxpayer PIN and branch id registered with KRA. */
        private String pin = "";
        private String branchId = "00";
    }
}
