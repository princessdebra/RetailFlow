package com.retailflow.pos.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.retailflow.pos.auth.dto.LoginRequest;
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
 * Exercises login end-to-end against the V2 seed data (Amara /
 * amara@meridianrx.example / demo1234 — the exact same credentials the
 * frontend's mock demo account uses). Run this second, right after
 * {@code RetailflowPosApplicationTests}.
 *
 * If this fails specifically on the password check (a 401 where success is
 * expected), the most likely cause is the seeded BCrypt hash in
 * V2__seed_demo_data.sql — it was generated with Python's bcrypt library
 * and never verified against Spring's own BCryptPasswordEncoder. See that
 * migration's comment.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void loginWithSeededDemoAccount_succeeds() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setEmail("amara@meridianrx.example");
        request.setPassword("demo1234");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").isNotEmpty())
            .andExpect(jsonPath("$.refreshToken").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value("amara@meridianrx.example"))
            .andExpect(jsonPath("$.user.role").value("OWNER"))
            .andExpect(jsonPath("$.businessIds[0]").isNotEmpty());
    }

    @Test
    void loginWithWrongPassword_returns401() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setEmail("amara@meridianrx.example");
        request.setPassword("wrong-password");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void meWithoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void loginThenMe_returnsTheSameUser() throws Exception {
        LoginRequest request = new LoginRequest();
        request.setEmail("amara@meridianrx.example");
        request.setPassword("demo1234");

        String body = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

        String accessToken = objectMapper.readTree(body).get("accessToken").asText();

        mockMvc.perform(get("/api/v1/auth/me")
                .header("Authorization", "Bearer " + accessToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("amara@meridianrx.example"));
    }
}
