package com.retailflow.pos.common.entity;

import jakarta.persistence.Column;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * For genuinely append-only rows — an immutable ledger entry, a sale, a
 * payment. Deliberately has NO {@code updatedAt}: adding one to a row that
 * the application never updates after insert would misleadingly imply it
 * could be. If a future table in this family ever needs an actual
 * mutation, that's a sign it shouldn't extend this class.
 */
@Getter
@Setter
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class ImmutableEntity {

    @Id
    @Column(name = "id", length = 36, nullable = false, updatable = false)
    private String id;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void ensureId() {
        if (id == null) {
            id = java.util.UUID.randomUUID().toString();
        }
    }
}
