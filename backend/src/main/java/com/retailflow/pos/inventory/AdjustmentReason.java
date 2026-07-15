package com.retailflow.pos.inventory;

/** Matches V1's CHECK constraint and the frontend's AdjustmentReason exactly. */
public enum AdjustmentReason {
    damaged,
    expired,
    theft_or_loss,
    correction,
    other
}
