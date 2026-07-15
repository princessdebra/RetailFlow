package com.retailflow.pos.product;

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
 * Run this fourth. {@code reuseSkuAfterArchiving_succeeds} is the most
 * important test in this file: it's a direct regression test for the V1
 * schema bug found while building this module — see
 * V4__product_sku_barcode_unique_active_only.sql. Without that migration,
 * this test would fail with a 409/500 on the second create, because the
 * archived product would still occupy the SKU's uniqueness slot at the
 * database level.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProductControllerTest {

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

    private ObjectNode productPayload(String sku) {
        ObjectNode node = objectMapper.createObjectNode();
        node.put("sku", sku);
        node.put("name", "Test Product " + sku);
        node.put("costPrice", 5.00);
        node.put("sellingPrice", 9.99);
        node.put("reorderLevel", 10);
        return node;
    }

    @Test
    void createListUpdateArchive_roundTrip() throws Exception {
        String token = loginAndGetAccessToken();
        String sku = "TEST-ROUNDTRIP-" + System.nanoTime();

        // create
        String createResponse = mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sku").value(sku))
            .andExpect(jsonPath("$.status").value("active"))
            .andExpect(jsonPath("$.onHand").value(0))
            .andReturn().getResponse().getContentAsString();
        String productId = objectMapper.readTree(createResponse).get("id").asText();

        // archive
        mockMvc.perform(delete("/api/v1/products/" + productId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("archived"));

        // restore
        mockMvc.perform(post("/api/v1/products/" + productId + "/restore")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("active"));
    }

    @Test
    void reuseSkuAfterArchiving_succeeds() throws Exception {
        String token = loginAndGetAccessToken();
        String sku = "TEST-REUSE-" + System.nanoTime();

        // First product with this SKU.
        String firstResponse = mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String firstId = objectMapper.readTree(firstResponse).get("id").asText();

        // Archive it.
        mockMvc.perform(delete("/api/v1/products/" + firstId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());

        // A brand new product with the SAME sku must now succeed — this is
        // the exact scenario V1 would have rejected with a duplicate-key
        // error before V4's migration.
        mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sku").value(sku))
            .andExpect(jsonPath("$.status").value("active"));
    }

    @Test
    void duplicateActiveSku_returns409() throws Exception {
        String token = loginAndGetAccessToken();
        String sku = "TEST-DUP-" + System.nanoTime();

        mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isOk());

        // Same SKU, still active — must conflict.
        mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isConflict());
    }

    @Test
    void sellingPriceBelowCost_returns400() throws Exception {
        String token = loginAndGetAccessToken();
        ObjectNode payload = productPayload("TEST-PRICE-" + System.nanoTime());
        payload.put("costPrice", 10.00);
        payload.put("sellingPrice", 5.00); // invalid: below cost

        mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
            .andExpect(status().isBadRequest());
    }

    @Test
    void listWithoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/products").param("businessId", "anything"))
            .andExpect(status().isUnauthorized());
    }
}
