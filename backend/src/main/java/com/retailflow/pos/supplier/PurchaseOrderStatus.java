package com.retailflow.pos.supplier;

/** Matches V1's CHECK constraint and the frontend's POStatus exactly. */
public enum PurchaseOrderStatus {
    draft,
    sent,
    received,
    closed
}
