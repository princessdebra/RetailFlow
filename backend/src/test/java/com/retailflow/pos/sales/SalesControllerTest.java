package com.retailflow.pos.sales;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Run this sixth. The two most important tests here aren't the happy path
 * (though that's covered too) — they're the security regression tests:
 * {@code clientSuppliedPrice_isIgnored_serverPriceWins} and
 * {@code clientSuppliedTaxRate_isIgnored_businessRateWins}. Both send a
 * deliberately manipulated value in the request and assert the server's
 * own authoritative value was used instead — exactly the property
 * CheckoutService's class Javadoc promises and the reason
 * SaleLineInput/CheckoutRequest accept-but-distrust certain fields.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SalesControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetAccessToken() throws Exception {
        ObjectNode body = objectMapper.createObjectNode();
        body.put("email", "amara@meridianrx.example");
        body.put("password", "demo1234");
        String response = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    /** @return [productId, realSellingPrice] */
    private String[] createProduct(String token, String sku, String sellingPrice) throws Exception {
        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("sku", sku);
        payload.put("name", "Checkout Test " + sku);
        payload.put("costPrice", 2.00);
        payload.put("sellingPrice", new java.math.BigDecimal(sellingPrice));
        payload.put("reorderLevel", 5);

        String response = mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return new String[] { objectMapper.readTree(response).get("id").asText(), sellingPrice };
    }

    private void receiveStock(String token, String productId, int quantity) throws Exception {
        ObjectNode body = objectMapper.createObjectNode();
        body.put("productId", productId);
        body.put("quantity", quantity);
        mockMvc.perform(post("/api/v1/inventory/receive")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isOk());
    }

    private ObjectNode lineNode(String productId, double clientUnitPrice, int quantity) {
        ObjectNode line = objectMapper.createObjectNode();
        line.put("productId", productId);
        line.put("name", "whatever the client wants to claim");
        line.put("sku", "DOESNT-MATTER");
        line.put("unitPrice", clientUnitPrice);
        line.put("quantity", quantity);
        return line;
    }

    private ObjectNode tenderNode(String method, double amount) {
        ObjectNode tender = objectMapper.createObjectNode();
        tender.put("method", method);
        tender.put("amount", amount);
        return tender;
    }

    @Test
    void simpleCheckout_computesCorrectTotal() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-SIMPLE-" + System.nanoTime(), "10.00");
        receiveStock(token, product[0], 20);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 10.00, 3)); // 3 x $10 = $30, no discount

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 30.00));

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);
        request.putNull("orderDiscount");

        // Meridian Pharmacy's seeded tax rate is 0 (see V2) — total should equal subtotal exactly.
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.subtotal").value(30.00))
            .andExpect(jsonPath("$.total").value(30.00))
            .andExpect(jsonPath("$.receiptNo").isNotEmpty())
            .andExpect(jsonPath("$.cashierName").value("Amara Okeke"))
            .andExpect(jsonPath("$.lines[0].unitPrice").value(10.00));
    }

    @Test
    void clientSuppliedPrice_isIgnored_serverPriceWins() throws Exception {
        String token = loginAndGetAccessToken();
        // Real price is $50; client will try to claim $0.01.
        String[] product = createProduct(token, "CHK-PRICEHACK-" + System.nanoTime(), "50.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 0.01, 1)); // attacker-supplied price

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 50.00)); // tendering the REAL price, anticipating server correctness

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        // If the server trusted the client's $0.01, this would either total
        // $0.01 (a real vulnerability) or reject for "overpayment" in a
        // confusing way. It must total $50 — the product's real price.
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.subtotal").value(50.00))
            .andExpect(jsonPath("$.total").value(50.00))
            .andExpect(jsonPath("$.lines[0].unitPrice").value(50.00));
    }

    @Test
    void clientSuppliedTaxRate_isIgnored_businessRateWins() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-TAXHACK-" + System.nanoTime(), "100.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 100.00, 1));

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 100.00));

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);
        request.put("taxRate", 0.99); // attacker-supplied tax rate — must be ignored

        // Meridian's real tax rate is 0 (V2 seed) — total must be exactly
        // $100, not $199 (which a trusted 99% client tax rate would produce).
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.taxRate").value(0))
            .andExpect(jsonPath("$.taxTotal").value(0))
            .andExpect(jsonPath("$.total").value(100.00));
    }

    @Test
    void overselling_isRejected_andNothingIsWritten() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-OVERSELL-" + System.nanoTime(), "5.00");
        receiveStock(token, product[0], 2); // only 2 in stock

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 5.00, 5)); // trying to sell 5

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 25.00));

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isConflict());

        // Stock must be completely untouched — still exactly 2.
        mockMvc.perform(get("/api/v1/inventory")
                .header("Authorization", "Bearer " + token)
                .param("businessId", getBusinessIdFromToken(token)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.product.id == '" + product[0] + "')].onHand")
                .value(org.hamcrest.Matchers.contains(2)));
    }

    @Test
    void underpayment_isRejected() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-UNDERPAY-" + System.nanoTime(), "20.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 20.00, 1));

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 10.00)); // not enough

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isUnprocessableEntity());
    }

    // ── Mobile-money auto-confirmation ──────────────────────────────────────
    // The point of the feature: a `mobile` tender is worthless unless it names
    // a confirmed, single-use payment intent. Under the test profile the
    // simulator confirms instantly (application-test.yml).

    private ObjectNode mobileTenderNode(double amount, String intentId) {
        ObjectNode tender = objectMapper.createObjectNode();
        tender.put("method", "mobile");
        tender.put("amount", amount);
        if (intentId != null) {
            tender.put("intentId", intentId);
        }
        return tender;
    }

    /** Initiates a prompt and returns the intent id once it reports confirmed. */
    private String confirmedIntent(String token, String phone, double amount) throws Exception {
        ObjectNode body = objectMapper.createObjectNode();
        body.put("phone", phone);
        body.put("amount", amount);
        String initiated = mockMvc.perform(post("/api/v1/payments/mobile/initiate")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String intentId = objectMapper.readTree(initiated).get("id").asText();

        mockMvc.perform(get("/api/v1/payments/mobile/" + intentId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("confirmed"));
        return intentId;
    }

    @Test
    void mobileTender_withoutConfirmedIntent_isRejected() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-MM-NOINTENT-" + System.nanoTime(), "30.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 30.00, 1));

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(mobileTenderNode(30.00, null)); // no intent — the cashier just clicked "mobile"

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void mobileTender_withConfirmedIntent_completes() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-MM-OK-" + System.nanoTime(), "40.00");
        receiveStock(token, product[0], 10);
        String intentId = confirmedIntent(token, "0712345678", 40.00);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 40.00, 1));

        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(mobileTenderNode(40.00, intentId));

        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.total").value(40.00))
            .andExpect(jsonPath("$.tenders[0].method").value("mobile"));
    }

    @Test
    void confirmedIntent_cannotBackTwoSales() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-MM-REUSE-" + System.nanoTime(), "15.00");
        receiveStock(token, product[0], 10);
        String intentId = confirmedIntent(token, "0712345678", 15.00);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 15.00, 1));
        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(mobileTenderNode(15.00, intentId));
        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        // First sale consumes the intent.
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk());

        // Replaying the same confirmed intent must be refused.
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isConflict());
    }

    // ── Offline idempotency (V8 client_ref) ─────────────────────────────────
    // A reconnect replay of a queued sale must resolve to the already-committed
    // sale, not ring it up (and deduct stock) a second time.

    @Test
    void replayedClientRef_isIdempotent_andDeductsStockOnce() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-IDEMP-" + System.nanoTime(), "12.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 12.00, 1));
        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 12.00));
        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);
        request.put("clientRef", "offline-" + System.nanoTime());

        String first = mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String firstId = objectMapper.readTree(first).get("id").asText();
        String firstReceipt = objectMapper.readTree(first).get("receiptNo").asText();

        // Same clientRef again — the exact request a reconnecting till replays.
        mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(firstId))          // same sale, not a new one
            .andExpect(jsonPath("$.receiptNo").value(firstReceipt));

        // Stock deducted exactly once: 10 − 1 = 9.
        mockMvc.perform(get("/api/v1/inventory")
                .header("Authorization", "Bearer " + token)
                .param("businessId", getBusinessIdFromToken(token)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.product.id == '" + product[0] + "')].onHand")
                .value(org.hamcrest.Matchers.contains(9)));
    }

    // ── Fiscalization (V9 fiscal_receipts) ──────────────────────────────────
    // Every sale is signed by the fiscal device; under the test profile that's
    // the built-in simulator, which always returns a control code + QR.

    @Test
    void completedSale_isFiscallySigned_withControlCodeAndQr() throws Exception {
        String token = loginAndGetAccessToken();
        String[] product = createProduct(token, "CHK-FISCAL-" + System.nanoTime(), "25.00");
        receiveStock(token, product[0], 10);

        ArrayNode lines = objectMapper.createArrayNode();
        lines.add(lineNode(product[0], 25.00, 1));
        ArrayNode tenders = objectMapper.createArrayNode();
        tenders.add(tenderNode("cash", 25.00));
        ObjectNode request = objectMapper.createObjectNode();
        request.set("lines", lines);
        request.set("tenders", tenders);

        String saleJson = mockMvc.perform(post("/api/v1/sales")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fiscal.status").value("signed"))
            .andExpect(jsonPath("$.fiscal.controlCode").isNotEmpty())
            .andExpect(jsonPath("$.fiscal.qrUrl").isNotEmpty())
            .andReturn().getResponse().getContentAsString();

        // The fiscal signature persists and comes back when the sale is re-read.
        String saleId = objectMapper.readTree(saleJson).get("id").asText();
        mockMvc.perform(get("/api/v1/sales/" + saleId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.fiscal.status").value("signed"))
            .andExpect(jsonPath("$.fiscal.controlCode").isNotEmpty());
    }

    private String getBusinessIdFromToken(String token) throws Exception {
        String response = mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("businessId").asText();
    }
}
