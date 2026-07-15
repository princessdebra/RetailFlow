package com.retailflow.pos.common.web;

import java.time.Instant;
import javax.sql.DataSource;
import java.sql.Connection;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * App-level health check at /api/v1/health, separate from Spring Actuator's
 * /actuator/health (also enabled — see application.yml). This one is
 * intentionally simple and public, with a real DB round-trip, for quick
 * "is the API up and can it reach the database" checks from the frontend
 * or a load balancer — without needing Actuator's richer (and more
 * sensitive) detail exposed publicly.
 */
@RestController
@RequestMapping("/api/v1/health")
@RequiredArgsConstructor
public class HealthController {

    private final DataSource dataSource;

    @GetMapping
    public ResponseEntity<HealthResponse> health() {
        boolean dbReachable;
        try (Connection conn = dataSource.getConnection()) {
            dbReachable = conn.isValid(2);
        } catch (Exception e) {
            dbReachable = false;
        }
        HealthResponse body = new HealthResponse(dbReachable ? "ok" : "degraded", dbReachable, Instant.now());
        return dbReachable ? ResponseEntity.ok(body) : ResponseEntity.status(503).body(body);
    }

    public record HealthResponse(String status, boolean databaseReachable, Instant timestamp) {
    }
}
