package com.retailflow.pos.business;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Run this third, after RetailflowPosApplicationTests and AuthControllerTest.
 * Builds the request body manually with Jackson's ObjectNode rather than the
 * DTO classes directly, since the JSON shape (nested owner/business objects)
 * is what actually matters here — a literal end-to-end shape check against
 * what the frontend's onboarding wizard sends.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RegisterControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void register_createsBusinessAndOwner_andReturnsTokens() throws Exception {
        ObjectNode body = buildRegisterPayload("newowner@example.com", "New Owner", "Test Hardware");

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").isNotEmpty())
            .andExpect(jsonPath("$.refreshToken").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value("newowner@example.com"))
            .andExpect(jsonPath("$.user.role").value("OWNER"))
            .andExpect(jsonPath("$.business.name").value("Test Hardware"))
            .andExpect(jsonPath("$.businessIds[0]").value(org.hamcrest.Matchers.notNullValue()));
    }

    @Test
    void register_withDuplicateEmail_returns409() throws Exception {
        // amara@meridianrx.example already exists via V2's seed data.
        ObjectNode body = buildRegisterPayload("amara@meridianrx.example", "Someone Else", "Another Shop");

        mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)))
            .andExpect(status().isConflict());
    }

    private ObjectNode buildRegisterPayload(String email, String ownerName, String businessName) {
        ObjectNode owner = objectMapper.createObjectNode();
        owner.put("name", ownerName);
        owner.put("email", email);
        owner.put("password", "testpass123");

        ObjectNode business = objectMapper.createObjectNode();
        business.put("name", businessName);
        business.put("type", "Hardware store");
        business.put("currency", "USD");
        business.put("taxRate", 0.16);

        ObjectNode root = objectMapper.createObjectNode();
        root.set("owner", owner);
        root.set("business", business);
        return root;
    }
}
