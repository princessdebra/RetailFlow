package com.retailflow.pos.inventory;

/** Matches V1's CHECK constraint and the frontend's TransactionType exactly. */
public enum InventoryTransactionType {
    receipt,
    adjustment,
    sale,
    po_receipt
}
