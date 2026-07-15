package com.retailflow.pos.fiscal.gateway;

import com.retailflow.pos.fiscal.FiscalProperties;
import com.retailflow.pos.fiscal.FiscalProvider;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Component;

/**
 * The zero-credential fiscal device. It signs every invoice locally, producing
 * a plausible KRA-style control code, SCU id, signature, and a verification URL
 * that the receipt turns into a QR — so the "every receipt is compliant" story
 * demos on a laptop with no KRA account.
 */
@Component
public class SimulatedFiscalGateway implements FiscalGateway {

    private static final String ALPHANUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    private final FiscalProperties properties;

    public SimulatedFiscalGateway(FiscalProperties properties) {
        this.properties = properties;
    }

    @Override
    public FiscalProvider provider() {
        return FiscalProvider.simulated;
    }

    @Override
    public FiscalSignResult sign(FiscalInvoiceRequest request) {
        String scuId = "KRACU" + digits(10);
        String controlCode = scuId + "/" + random(8);
        String signature = Base64.getEncoder()
            .encodeToString((controlCode + request.total().toPlainString()).getBytes(StandardCharsets.UTF_8));
        String qrUrl = properties.getVerificationBaseUrl()
            + "?ctrl=" + controlCode.replace("/", "%2F");
        return new FiscalSignResult(true, controlCode, scuId, signature, qrUrl, Instant.now(), null);
    }

    private static String digits(int n) {
        StringBuilder sb = new StringBuilder(n);
        for (int i = 0; i < n; i++) {
            sb.append(ThreadLocalRandom.current().nextInt(10));
        }
        return sb.toString();
    }

    private static String random(int n) {
        StringBuilder sb = new StringBuilder(n);
        for (int i = 0; i < n; i++) {
            sb.append(ALPHANUM.charAt(ThreadLocalRandom.current().nextInt(ALPHANUM.length())));
        }
        return sb.toString();
    }
}
