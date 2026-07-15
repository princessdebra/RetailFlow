package com.retailflow.pos.common.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * Shared by every persistent entity: a UUID primary key (stored as CHAR(36) —
 * see V1 migration) and audit timestamps. UUIDs avoid leaking sequential
 * row counts across tenants and let IDs be generated client- or
 * service-side without a round trip.
 */
@Getter
@Setter
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class BaseEntity {

    @Id
    @Column(name = "id", length = 36, nullable = false, updatable = false)
    private String id;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void ensureId() {
        if (id == null) {
            id = java.util.UUID.randomUUID().toString();
        }
    }
}
