package com.retailflow.pos.supplier;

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

/** Run this ninth. Covers the draft->sent->received status machine, an illegal skip, and receive updating inventory. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PurchaseOrderControllerTest {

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

    @Test
    void fullPoLifecycle_draftToSentToReceived_updatesInventory() throws Exception {
        String t = token();

        ObjectNode sup = objectMapper.createObjectNode();
        sup.put("name", "Test Supplier " + System.nanoTime());
        String supResp = mockMvc.perform(post("/api/v1/suppliers").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(sup)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String supplierId = objectMapper.readTree(supResp).get("id").asText();

        ObjectNode prod = objectMapper.createObjectNode();
        prod.put("sku", "PO-TEST-" + System.nanoTime());
        prod.put("name", "PO Test Item");
        prod.put("costPrice", 3.00);
        prod.put("sellingPrice", 6.00);
        prod.put("reorderLevel", 5);
        String prodResp = mockMvc.perform(post("/api/v1/products").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(prod)))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String productId = objectMapper.readTree(prodResp).get("id").asText();

        ArrayNode lines = objectMapper.createArrayNode();
        ObjectNode line = objectMapper.createObjectNode();
        line.put("productId", productId);
        line.put("quantity", 15);
        line.put("unitCost", 3.00);
        lines.add(line);

        ObjectNode poBody = objectMapper.createObjectNode();
        poBody.put("supplierId", supplierId);
        poBody.set("lines", lines);

        String poResp = mockMvc.perform(post("/api/v1/purchase-orders").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(poBody)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("draft"))
            .andReturn().getResponse().getContentAsString();
        String poId = objectMapper.readTree(poResp).get("id").asText();

        ObjectNode badStatus = objectMapper.createObjectNode();
        badStatus.put("status", "received");
        mockMvc.perform(patch("/api/v1/purchase-orders/" + poId + "/status").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(badStatus)))
            .andExpect(status().isUnprocessableEntity());

        ObjectNode sentStatus = objectMapper.createObjectNode();
        sentStatus.put("status", "sent");
        mockMvc.perform(patch("/api/v1/purchase-orders/" + poId + "/status").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(sentStatus)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("sent"));

        mockMvc.perform(post("/api/v1/purchase-orders/" + poId + "/receive").header("Authorization", "Bearer " + t))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("received"))
            .andExpect(jsonPath("$.lines[0].receivedQty").value(15));

        String businessId = objectMapper.readTree(
            mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + t))
                .andReturn().getResponse().getContentAsString()
        ).get("businessId").asText();

        mockMvc.perform(get("/api/v1/inventory").header("Authorization", "Bearer " + t).param("businessId", businessId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.product.id == '" + productId + "')].onHand").value(org.hamcrest.Matchers.contains(15)));
    }
}
