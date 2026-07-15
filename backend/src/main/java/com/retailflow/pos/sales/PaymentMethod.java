package com.retailflow.pos.sales;

/** Matches V1's CHECK constraint and the frontend's PaymentMethod exactly. */
public enum PaymentMethod {
    cash,
    card,
    mobile,
    transfer
}
