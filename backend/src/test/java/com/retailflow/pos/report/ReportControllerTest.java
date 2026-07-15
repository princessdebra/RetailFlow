package com.retailflow.pos.report;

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
 * Run this tenth. Confirms sales/profit numbers trace to a real checkout —
 * not a separate report mock. (A non-owner-403 test for the profit endpoint
 * was considered but skipped here: V2's seed only includes one OWNER
 * account, Amara — testing the 403 properly needs a seeded non-owner
 * account, which is a V2 migration change, not something to bolt onto this
 * test file. The `@PreAuthorize("hasRole('OWNER')")` annotation itself is
 * the same mechanism already covered by Module 3's EmployeeController.)
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReportControllerTest {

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
    void salesAndProfitReports_reflectARealCheckout() throws Exception {
        String t = token();
        String businessId = objectMapper.readTree(
            mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + t))
                .andReturn().getResponse().getContentAsString()
        ).get("businessId").asText();

        ObjectNode prod = objectMapper.createObjectNode();
        prod.put("sku", "RPT-TEST-" + System.nanoTime());
        prod.put("name", "Report Test Item");
        prod.put("costPrice", 4.00);
        prod.put("sellingPrice", 10.00);
        prod.put("reorderLevel", 5);
        String productId = objectMapper.readTree(
            mockMvc.perform(post("/api/v1/products").header("Authorization", "Bearer " + t)
                    .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(prod)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        ObjectNode receive = objectMapper.createObjectNode();
        receive.put("productId", productId);
        receive.put("quantity", 10);
        mockMvc.perform(post("/api/v1/inventory/receive").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(receive)))
            .andExpect(status().isOk());

        ArrayNode lines = objectMapper.createArrayNode();
        ObjectNode line = objectMapper.createObjectNode();
        line.put("productId", productId);
        line.put("unitPrice", 10.00);
        line.put("quantity", 3); // $30 revenue, $12 cogs, $18 profit
        lines.add(line);
        ArrayNode tenders = objectMapper.createArrayNode();
        ObjectNode tender = objectMapper.createObjectNode();
        tender.put("method", "cash");
        tender.put("amount", 30.00);
        tenders.add(tender);
        ObjectNode checkout = objectMapper.createObjectNode();
        checkout.set("lines", lines);
        checkout.set("tenders", tenders);
        mockMvc.perform(post("/api/v1/sales").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(checkout)))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/reports/sales").header("Authorization", "Bearer " + t).param("businessId", businessId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalRevenue").value(org.hamcrest.Matchers.greaterThanOrEqualTo(30.0)));

        mockMvc.perform(get("/api/v1/reports/profit").header("Authorization", "Bearer " + t).param("businessId", businessId))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalGrossProfit").value(org.hamcrest.Matchers.greaterThanOrEqualTo(18.0)));
    }
}
