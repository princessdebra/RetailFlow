package com.retailflow.pos.report;

import com.retailflow.pos.common.tenant.TenantGuard;
import com.retailflow.pos.report.dto.ReportDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/sales")
    public ResponseEntity<SalesReport> sales(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(reportService.salesReport(businessId));
    }

    @GetMapping("/inventory")
    public ResponseEntity<InventoryReport> inventory(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(reportService.inventoryReport(businessId));
    }

    /** Owner-only, matching the brief ("Profit report ... owner-only") and the frontend's UI gate. */
    @GetMapping("/profit")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<ProfitReport> profit(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(reportService.profitReport(businessId));
    }

    @GetMapping("/cashier")
    public ResponseEntity<CashierReport> cashier(@RequestParam String businessId) {
        TenantGuard.requireMatch(businessId);
        return ResponseEntity.ok(reportService.cashierReport(businessId));
    }
}
