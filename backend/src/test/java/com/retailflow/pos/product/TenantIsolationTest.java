package com.retailflow.pos.product;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The cross-tenant isolation test the README has flagged as outstanding since
 * Module 1 — "the #1 thing to verify once you have real tooling." Multi-tenancy
 * is the brief's non-negotiable: business A must never be able to see or touch
 * business B's data, and this proves it end to end across the real REST surface.
 *
 * <p>Two businesses are involved: the seeded demo business (Amara / MeridianRx,
 * business "A") and a second business registered fresh in the test ("B", via
 * {@code POST /auth/register}, which creates an independent Business + OWNER).
 * Each acts only with its own access token.
 *
 * <p>What each assertion proves:
 * <ul>
 *   <li><b>listIsScopedToTenant</b> — A's product list never contains B's
 *       product (and vice versa). This is the core "no read leak" guarantee.</li>
 *   <li><b>crossTenantBusinessIdParam_isRejected</b> — A, holding A's token but
 *       asking for {@code ?businessId=B}, is refused with 403 by
 *       {@link com.retailflow.pos.common.tenant.TenantGuard} rather than being
 *       quietly handed B's data or an empty list.</li>
 *   <li><b>crossTenantMutationById_isNotFound</b> — A cannot archive B's product
 *       by its id: the lookup is scoped to A's tenant (Hibernate tenant filter,
 *       plus a defensive owner check in the service), so it surfaces as a 404,
 *       not a successful cross-tenant write. This is the "no write leak"
 *       guarantee, and the closest a black-box test gets to exercising the
 *       Hibernate filter on a {@code findById} path directly.</li>
 * </ul>
 *
 * <p>If any of these ever fail, suspect the tenant filter's activation first —
 * see {@link com.retailflow.pos.common.tenant.TenantFilterAspect}'s ordering
 * contract, which the README names as the single most likely thing to silently
 * break.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TenantIsolationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    /** The seeded demo business's id (see V2__seed_demo_data.sql). */
    private static final String BUSINESS_A_ID = "10000000-0000-0000-0000-000000000001";

    private String loginSeededOwner() throws Exception {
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

    /** Registers a brand-new business + OWNER and returns its token and id. */
    private Registered registerFreshBusiness() throws Exception {
        long unique = System.nanoTime();
        ObjectNode owner = objectMapper.createObjectNode();
        owner.put("name", "Owner " + unique);
        owner.put("email", "owner" + unique + "@tenant-b.example");
        owner.put("password", "password123");

        ObjectNode business = objectMapper.createObjectNode();
        business.put("name", "Tenant B " + unique);
        business.put("type", "retail");
        business.put("currency", "USD");
        business.put("taxRate", 0.10);

        ObjectNode payload = objectMapper.createObjectNode();
        payload.set("owner", owner);
        payload.set("business", business);

        String response = mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        JsonNode json = objectMapper.readTree(response);
        return new Registered(
            json.get("accessToken").asText(),
            json.get("businessIds").get(0).asText()
        );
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

    private String createProduct(String token, String sku) throws Exception {
        String response = mockMvc.perform(post("/api/v1/products")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(productPayload(sku))))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asText();
    }

    private boolean listContainsProductId(String token, String businessId, String productId) throws Exception {
        String response = mockMvc.perform(get("/api/v1/products")
                .param("businessId", businessId)
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        for (JsonNode product : objectMapper.readTree(response)) {
            if (productId.equals(product.get("id").asText())) {
                return true;
            }
        }
        return false;
    }

    @Test
    void listIsScopedToTenant() throws Exception {
        String tokenA = loginSeededOwner();
        Registered b = registerFreshBusiness();

        String productA = createProduct(tokenA, "ISO-A-" + System.nanoTime());
        String productB = createProduct(b.token, "ISO-B-" + System.nanoTime());

        // Each tenant sees its own product...
        assertTrue(listContainsProductId(tokenA, BUSINESS_A_ID, productA),
            "Business A should see its own product");
        assertTrue(listContainsProductId(b.token, b.businessId, productB),
            "Business B should see its own product");

        // ...and crucially, neither sees the other's.
        assertFalse(listContainsProductId(tokenA, BUSINESS_A_ID, productB),
            "Business A must NOT see business B's product");
        assertFalse(listContainsProductId(b.token, b.businessId, productA),
            "Business B must NOT see business A's product");
    }

    @Test
    void crossTenantBusinessIdParam_isRejected() throws Exception {
        String tokenA = loginSeededOwner();
        Registered b = registerFreshBusiness();

        // A presents A's token but asks for B's data by passing B's businessId.
        // TenantGuard must refuse with 403 rather than serve or empty-out.
        mockMvc.perform(get("/api/v1/products")
                .param("businessId", b.businessId)
                .header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isForbidden());
    }

    @Test
    void crossTenantMutationById_isNotFound() throws Exception {
        String tokenA = loginSeededOwner();
        Registered b = registerFreshBusiness();

        String productB = createProduct(b.token, "ISO-MUT-" + System.nanoTime());

        // A tries to archive B's product by its real id. The product lookup is
        // tenant-scoped, so to A it simply does not exist → 404, never a
        // successful cross-tenant write.
        mockMvc.perform(delete("/api/v1/products/" + productB)
                .header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isNotFound());

        // And the product is untouched: B still sees it as active.
        String response = mockMvc.perform(get("/api/v1/products")
                .param("businessId", b.businessId)
                .header("Authorization", "Bearer " + b.token))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String statusOfB = null;
        for (JsonNode product : objectMapper.readTree(response)) {
            if (productB.equals(product.get("id").asText())) {
                statusOfB = product.get("status").asText();
            }
        }
        assertEquals("active", statusOfB, "B's product must remain active after A's failed archive");
    }

    private record Registered(String token, String businessId) {
    }
}
