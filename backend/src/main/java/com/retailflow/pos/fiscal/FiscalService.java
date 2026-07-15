package com.retailflow.pos.fiscal;

import com.retailflow.pos.fiscal.dto.FiscalReceiptDto;
import com.retailflow.pos.fiscal.gateway.FiscalGateway;
import com.retailflow.pos.fiscal.gateway.FiscalInvoiceRequest;
import com.retailflow.pos.fiscal.gateway.FiscalSignResult;
import com.retailflow.pos.sales.Sale;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Signs completed sales into fiscal receipts via the configured
 * {@link FiscalGateway}. Signing is <b>best-effort</b>: a device outage records
 * a {@code failed} receipt (retryable) but never throws, so a fiscal problem
 * can't roll back or block a sale the customer already paid for. Called inside
 * the checkout transaction — with the default simulator that's an instant local
 * sign; a live eTIMS OSCU signs locally too.
 */
@Service
public class FiscalService {

    private final FiscalReceiptRepository receipts;
    private final FiscalProperties properties;
    private final Map<FiscalProvider, FiscalGateway> gateways;

    public FiscalService(
        FiscalReceiptRepository receipts,
        FiscalProperties properties,
        List<FiscalGateway> gatewayBeans
    ) {
        this.receipts = receipts;
        this.properties = properties;
        this.gateways = gatewayBeans.stream()
            .collect(Collectors.toMap(FiscalGateway::provider, Function.identity()));
    }

    @Transactional
    public FiscalReceipt fiscalize(Sale sale) {
        FiscalProvider provider = properties.getProvider();
        FiscalReceipt receipt = receipts.findBySaleId(sale.getId()).orElseGet(FiscalReceipt::new);
        receipt.setBusinessId(sale.getBusinessId());
        receipt.setSaleId(sale.getId());
        receipt.setProvider(provider);

        FiscalGateway gateway = gateways.get(provider);
        if (gateway == null) {
            receipt.setStatus(FiscalStatus.failed);
            receipt.setFailureReason("Fiscal provider '" + provider + "' is not available.");
            return receipts.save(receipt);
        }

        BigDecimal taxable = sale.getTotal().subtract(sale.getTaxTotal());
        FiscalSignResult result = gateway.sign(new FiscalInvoiceRequest(
            sale.getId(),
            sale.getBusinessId(),
            sale.getReceiptNo(),
            taxable,
            sale.getTaxTotal(),
            sale.getTotal(),
            sale.getCreatedAt()
        ));

        if (result.signed()) {
            receipt.setStatus(FiscalStatus.signed);
            receipt.setControlCode(result.controlCode());
            receipt.setScuId(result.scuId());
            receipt.setSignature(result.signature());
            receipt.setQrUrl(result.qrUrl());
            receipt.setSignedAt(result.signedAt());
            receipt.setFailureReason(null);
        } else {
            receipt.setStatus(FiscalStatus.failed);
            receipt.setFailureReason(result.message());
        }
        return receipts.save(receipt);
    }

    @Transactional(readOnly = true)
    public FiscalReceiptDto getForSale(String saleId) {
        return receipts.findBySaleId(saleId).map(this::toDto).orElse(null);
    }

    public FiscalReceiptDto toDto(FiscalReceipt r) {
        FiscalReceiptDto dto = new FiscalReceiptDto();
        dto.setProvider(r.getProvider().name());
        dto.setStatus(r.getStatus().name());
        dto.setControlCode(r.getControlCode());
        dto.setScuId(r.getScuId());
        dto.setSignature(r.getSignature());
        dto.setQrUrl(r.getQrUrl());
        dto.setSignedAt(r.getSignedAt() != null ? r.getSignedAt().toString() : null);
        dto.setFailureReason(r.getFailureReason());
        return dto;
    }
}
