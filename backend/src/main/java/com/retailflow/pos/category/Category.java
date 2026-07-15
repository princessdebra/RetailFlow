package com.retailflow.pos.category;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One level of nesting only (matches the frontend's product decision in
 * Module 4) — {@code parentId} can point at another category, but nothing
 * here stops a parent from also having a parent. That one-level rule is
 * enforced by convention/the frontend UI, not a DB constraint; if it ever
 * needs enforcing server-side too, the place to add it is
 * {@link CategoryService#create}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "categories")
public class Category extends TenantEntity {

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "parent_id")
    private String parentId;
}
