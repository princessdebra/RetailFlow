package com.retailflow.pos.sales;

import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.fiscal.FiscalService;
import com.retailflow.pos.sales.dto.SaleDto;
import com.retailflow.pos.sales.dto.SaleLineDto;
import com.retailflow.pos.sales.dto.TenderDto;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SaleQueryService {

    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final PaymentRepository paymentRepository;
    private final FiscalService fiscalService;
    private final SaleDtoAssembler assembler;

    public SaleQueryService(
        SaleRepository saleRepository,
        SaleItemRepository saleItemRepository,
        PaymentRepository paymentRepository,
        FiscalService fiscalService,
        SaleDtoAssembler assembler
    ) {
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.paymentRepository = paymentRepository;
        this.fiscalService = fiscalService;
        this.assembler = assembler;
    }

    @Transactional(readOnly = true)
    public Page<SaleDto> list(String businessId, Pageable pageable) {
        return saleRepository.findAllByBusinessId(businessId, pageable).map(this::assembleFull);
    }

    @Transactional(readOnly = true)
    public SaleDto getById(String businessId, String saleId) {
        Sale sale = saleRepository.findById(saleId)
            .orElseThrow(() -> ApiException.notFound("Sale not found."));
        if (!businessId.equals(sale.getBusinessId())) {
            throw ApiException.notFound("Sale not found.");
        }
        return assembleFull(sale);
    }

    private SaleDto assembleFull(Sale sale) {
        List<SaleLineDto> lines = saleItemRepository.findAllBySaleId(sale.getId()).stream()
            .map(assembler::toLineDto)
            .toList();
        List<TenderDto> tenders = paymentRepository.findAllBySaleId(sale.getId()).stream()
            .map(assembler::toTenderDto)
            .toList();
        SaleDto dto = assembler.toSaleDto(sale, lines, tenders);
        dto.setFiscal(fiscalService.getForSale(sale.getId()));
        return dto;
    }
}
