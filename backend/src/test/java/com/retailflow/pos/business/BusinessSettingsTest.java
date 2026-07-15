package com.retailflow.pos.business;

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

/** Run this eleventh. Profile update + attribute-schema round trip, and a duplicate-key rejection. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BusinessSettingsTest {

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
    void updateProfile_thenAttributeSchemaRoundTrips() throws Exception {
        String t = token();
        String businessId = objectMapper.readTree(
            mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + t))
                .andReturn().getResponse().getContentAsString()
        ).get("businessId").asText();

        ObjectNode profile = objectMapper.createObjectNode();
        profile.put("name", "Meridian Pharmacy Updated");
        profile.put("type", "Pharmacy");
        profile.put("currency", "USD");
        profile.put("taxRate", 0.05);
        profile.put("logoText", "MP");
        mockMvc.perform(put("/api/v1/businesses/" + businessId).header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(profile)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Meridian Pharmacy Updated"))
            .andExpect(jsonPath("$.taxRate").value(0.05));

        ArrayNode fields = objectMapper.createArrayNode();
        ObjectNode f1 = objectMapper.createObjectNode();
        f1.put("key", "expiry_date");
        f1.put("label", "Expiry date");
        f1.put("type", "date");
        f1.put("required", true);
        fields.add(f1);

        mockMvc.perform(put("/api/v1/businesses/" + businessId + "/attribute-schema").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(fields)))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/businesses/" + businessId + "/attribute-schema").header("Authorization", "Bearer " + t))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].key").value("expiry_date"))
            .andExpect(jsonPath("$[0].required").value(true));
    }

    @Test
    void attributeSchema_duplicateKeys_rejected() throws Exception {
        String t = token();
        String businessId = objectMapper.readTree(
            mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + t))
                .andReturn().getResponse().getContentAsString()
        ).get("businessId").asText();

        ArrayNode fields = objectMapper.createArrayNode();
        for (int i = 0; i < 2; i++) {
            ObjectNode f = objectMapper.createObjectNode();
            f.put("key", "dup_key");
            f.put("label", "Field " + i);
            f.put("type", "text");
            f.put("required", false);
            fields.add(f);
        }
        mockMvc.perform(put("/api/v1/businesses/" + businessId + "/attribute-schema").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(fields)))
            .andExpect(status().isConflict());
    }
}
