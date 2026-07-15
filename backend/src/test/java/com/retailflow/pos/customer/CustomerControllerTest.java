package com.retailflow.pos.customer;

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

/** Run this eighth. Covers create, duplicate-phone conflict, and the checkout-to-loyalty integration. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CustomerControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String token() throws Exception {
        ObjectNode body = objectMapper.createObjectNode();
        body.put("email", "amara@meridianrx.example");
        body.put("password", "demo1234");
        String r = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(r).get("accessToken").asText();
    }

    private ObjectNode customerPayload(String phone) {
        ObjectNode n = objectMapper.createObjectNode();
        n.put("name", "Test Customer");
        n.put("phone", phone);
        return n;
    }

    @Test
    void createCustomer_thenDuplicatePhone_returns409() throws Exception {
        String t = token();
        String phone = "+25470" + System.nanoTime() % 1000000;

        mockMvc.perform(post("/api/v1/customers").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(customerPayload(phone))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.loyaltyPoints").value(0));

        mockMvc.perform(post("/api/v1/customers").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(customerPayload(phone))))
            .andExpect(status().isConflict());
    }

    @Test
    void checkoutWithCustomer_updatesLoyaltyAndPurchaseHistory() throws Exception {
        String t = token();
        String phone = "+25471" + System.nanoTime() % 1000000;

        String custResp = mockMvc.perform(post("/api/v1/customers").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(customerPayload(phone))))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String customerId = objectMapper.readTree(custResp).get("id").asText();

        ObjectNode product = objectMapper.createObjectNode();
        product.put("sku", "CUST-TEST-" + System.nanoTime());
        product.put("name", "Loyalty Test Item");
        product.put("costPrice", 2.00);
        product.put("sellingPrice", 10.00);
        product.put("reorderLevel", 5);
        String prodResp = mockMvc.perform(post("/api/v1/products").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(product)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String productId = objectMapper.readTree(prodResp).get("id").asText();

        ObjectNode receive = objectMapper.createObjectNode();
        receive.put("productId", productId);
        receive.put("quantity", 10);
        mockMvc.perform(post("/api/v1/inventory/receive").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(receive)))
            .andExpect(status().isOk());

        var lines = objectMapper.createArrayNode();
        var line = objectMapper.createObjectNode();
        line.put("productId", productId);
        line.put("unitPrice", 10.00);
        line.put("quantity", 2); // $20 -> 20 points
        lines.add(line);
        var tenders = objectMapper.createArrayNode();
        var tender = objectMapper.createObjectNode();
        tender.put("method", "cash");
        tender.put("amount", 20.00);
        tenders.add(tender);

        ObjectNode checkout = objectMapper.createObjectNode();
        checkout.set("lines", lines);
        checkout.set("tenders", tenders);
        checkout.put("customerId", customerId);

        mockMvc.perform(post("/api/v1/sales").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(checkout)))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/customers").header("Authorization", "Bearer " + t)
                .param("businessId", getBusinessId(t)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id == '" + customerId + "')].loyaltyPoints").value(org.hamcrest.Matchers.contains(20)))
            .andExpect(jsonPath("$[?(@.id == '" + customerId + "')].visitCount").value(org.hamcrest.Matchers.contains(1)));

        mockMvc.perform(get("/api/v1/customers/" + customerId + "/purchases")
                .header("Authorization", "Bearer " + t)
                .param("businessId", getBusinessId(t)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].pointsEarned").value(20));
    }

    private String getBusinessId(String t) throws Exception {
        String r = mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + t))
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(r).get("businessId").asText();
    }
}
