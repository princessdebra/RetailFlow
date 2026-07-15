package com.retailflow.pos.fiscal.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** The fiscal signature embedded in a sale response and rendered on the receipt. */
@Getter
@Setter
@NoArgsConstructor
public class FiscalReceiptDto {
    private String provider;
    private String status;
    private String controlCode;
    private String scuId;
    private String signature;
    private String qrUrl;
    private String signedAt;
    private String failureReason;
}
