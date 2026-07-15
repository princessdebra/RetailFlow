package com.retailflow.pos.report.dto;

import java.math.BigDecimal;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

public class ReportDtos {

    @Getter @Setter @NoArgsConstructor
    public static class SalesReportRow {
        private String date;
        private BigDecimal revenue;
        private Integer transactions;
        private BigDecimal avgOrderValue;
    }

    @Getter @Setter @NoArgsConstructor
    public static class SalesReport {
        private List<SalesReportRow> rows;
        private BigDecimal totalRevenue;
        private Integer totalTransactions;
        private BigDecimal avgOrderValue;
    }

    @Getter @Setter @NoArgsConstructor
    public static class InventoryReportRow {
        private String productId;
        private String name;
        private String sku;
        private String category;
        private Integer onHand;
        private BigDecimal costPrice;
        private BigDecimal sellingPrice;
        private BigDecimal stockValue;
        private String status;
    }

    @Getter @Setter @NoArgsConstructor
    public static class InventoryReport {
        private List<InventoryReportRow> rows;
        private Integer totalItems;
        private BigDecimal totalStockValue;
        private Integer lowStockCount;
        private Integer outOfStockCount;
    }

    @Getter @Setter @NoArgsConstructor
    public static class ProfitReportRow {
        private String date;
        private BigDecimal revenue;
        private BigDecimal costOfGoods;
        private BigDecimal grossProfit;
        private BigDecimal margin;
    }

    @Getter @Setter @NoArgsConstructor
    public static class ProfitReport {
        private List<ProfitReportRow> rows;
        private BigDecimal totalRevenue;
        private BigDecimal totalCostOfGoods;
        private BigDecimal totalGrossProfit;
        private BigDecimal overallMargin;
    }

    @Getter @Setter @NoArgsConstructor
    public static class CashierRow {
        private String cashierId;
        private String cashierName;
        private Integer salesCount;
        private BigDecimal totalRevenue;
        private BigDecimal avgOrderValue;
    }

    @Getter @Setter @NoArgsConstructor
    public static class CashierReport {
        private List<CashierRow> rows;
    }
}
