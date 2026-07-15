package com.retailflow.pos.fiscal.gateway;

import java.math.BigDecimal;
import java.time.Instant;

/** The sale summary handed to a fiscal device for signing. */
public record FiscalInvoiceRequest(
    String saleId,
    String businessId,
    String receiptNo,
    BigDecimal taxableAmount,
    BigDecimal taxAmount,
    BigDecimal total,
    Instant invoiceTime
) {}
