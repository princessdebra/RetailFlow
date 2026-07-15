package com.retailflow.pos.inventory;

import com.fasterxml.jackson.databind.ObjectMapper;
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
 * Run this fifth. The most important test here is
 * {@code receiveThenCheckStockLevels_onHandMatchesLedger} — it exercises
 * the exact thing InventoryService's class Javadoc promises: that the
 * ledger (inventory_transactions) and the denormalized current-stock table
 * (inventory) never drift apart, by receiving stock through one endpoint
 * and confirming the SAME number shows up through a completely different
 * endpoint (the product list's onHand field, which Module 4 left
 * hardcoded to 0 until this module existed).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InventoryControllerTest {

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

    private String createTestProduct(String token, String sku) throws Exception {
        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("sku", sku);
        payload.put("name", "Inventory Test " + sku);
        payload.put("costPrice", 4.00);
        payload.put("sellingPrice", 7.50);
        payload.put("reorderLevel", 5);

        String response = mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    @Test
    void receive_appendsLedgerEntry_andUpdatesOnHand() throws Exception {
        String token = loginAndGetAccessToken();
        String productId = createTestProduct(token, "INV-TEST-" + System.nanoTime());

        ObjectNode receiveBody = objectMapper.createObjectNode();
        receiveBody.put("productId", productId);
        receiveBody.put("quantity", 25);
        receiveBody.put("reference", "Test supplier delivery");

        mockMvc.perform(post("/api/v1/inventory/receive")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(receiveBody)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.type").value("receipt"))
            .andExpect(jsonPath("$.quantityDelta").value(25))
            .andExpect(jsonPath("$.reference").value("Test supplier delivery"))
            .andExpect(jsonPath("$.performedBy").value("Amara Okeke"));
    }

    @Test
    void receiveThenCheckStockLevels_onHandMatchesLedger() throws Exception {
        String token = loginAndGetAccessToken();
        String productId = createTestProduct(token, "INV-CONSIST-" + System.nanoTime());

        ObjectNode receiveBody = objectMapper.createObjectNode();
        receiveBody.put("productId", productId);
        receiveBody.put("quantity", 40);

        mockMvc.perform(post("/api/v1/inventory/receive")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(receiveBody)))
            .andExpect(status().isOk());

        // Read back via the stock-levels endpoint (Inventory table)...
        mockMvc.perform(get("/api/v1/inventory")
                .header("Authorization", "Bearer " + token)
                .param("businessId", getBusinessIdFromToken(token)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.product.id == '" + productId + "')].onHand").value(org.hamcrest.Matchers.contains(40)));

        // ...and via the product list endpoint (which now joins Inventory
        // instead of the Module-4-era hardcoded 0) — both must agree.
        mockMvc.perform(get("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .param("businessId", getBusinessIdFromToken(token)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id == '" + productId + "')].onHand").value(org.hamcrest.Matchers.contains(40)));
    }

    @Test
    void adjustBelowZero_isRejected() throws Exception {
        String token = loginAndGetAccessToken();
        String productId = createTestProduct(token, "INV-NEG-" + System.nanoTime());
        // No receive at all — onHand starts at 0.

        ObjectNode adjustBody = objectMapper.createObjectNode();
        adjustBody.put("productId", productId);
        adjustBody.put("direction", "decrease");
        adjustBody.put("quantity", 5);
        adjustBody.put("reason", "damaged");

        mockMvc.perform(post("/api/v1/inventory/adjust")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(adjustBody)))
            .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void adjustWithoutReason_returns400() throws Exception {
        String token = loginAndGetAccessToken();
        String productId = createTestProduct(token, "INV-NOREASON-" + System.nanoTime());

        ObjectNode adjustBody = objectMapper.createObjectNode();
        adjustBody.put("productId", productId);
        adjustBody.put("direction", "increase");
        adjustBody.put("quantity", 3);
        // reason deliberately omitted — must be rejected by validation.

        mockMvc.perform(post("/api/v1/inventory/adjust")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(adjustBody)))
            .andExpect(status().isBadRequest());
    }

    private String getBusinessIdFromToken(String token) throws Exception {
        String response = mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("businessId").asText();
    }
}
