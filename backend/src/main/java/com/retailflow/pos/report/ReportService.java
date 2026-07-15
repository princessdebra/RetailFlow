package com.retailflow.pos.report;

import com.retailflow.pos.category.Category;
import com.retailflow.pos.category.CategoryRepository;
import com.retailflow.pos.inventory.Inventory;
import com.retailflow.pos.inventory.InventoryRepository;
import com.retailflow.pos.product.Product;
import com.retailflow.pos.product.ProductRepository;
import com.retailflow.pos.product.ProductStatus;
import com.retailflow.pos.report.dto.ReportDtos.*;
import com.retailflow.pos.sales.Sale;
import com.retailflow.pos.sales.SaleItem;
import com.retailflow.pos.sales.SaleItemRepository;
import com.retailflow.pos.sales.SaleRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Every number here is computed live from the real sales/inventory/product
 * stores other modules own — no separate report snapshot that could drift
 * out of sync, mirroring the frontend's identical design decision.
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final CategoryRepository categoryRepository;

    public ReportService(
        SaleRepository saleRepository, SaleItemRepository saleItemRepository,
        ProductRepository productRepository, InventoryRepository inventoryRepository,
        CategoryRepository categoryRepository
    ) {
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.categoryRepository = categoryRepository;
    }

    public SalesReport salesReport(String businessId) {
        List<Sale> sales = saleRepository.findAllByBusinessId(businessId);
        Map<String, List<Sale>> byDate = sales.stream()
            .collect(Collectors.groupingBy(s -> s.getCreatedAt().toString().substring(0, 10)));

        List<SalesReportRow> rows = byDate.entrySet().stream()
            .sorted(Map.Entry.comparingByKey())
            .map(e -> {
                BigDecimal revenue = round2(e.getValue().stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
                int tx = e.getValue().size();
                SalesReportRow row = new SalesReportRow();
                row.setDate(e.getKey());
                row.setRevenue(revenue);
                row.setTransactions(tx);
                row.setAvgOrderValue(tx > 0 ? round2(revenue.divide(BigDecimal.valueOf(tx), 10, RoundingMode.HALF_UP)) : BigDecimal.ZERO);
                return row;
            }).toList();

        BigDecimal totalRevenue = round2(rows.stream().map(SalesReportRow::getRevenue).reduce(BigDecimal.ZERO, BigDecimal::add));
        int totalTx = rows.stream().mapToInt(SalesReportRow::getTransactions).sum();

        SalesReport report = new SalesReport();
        report.setRows(rows);
        report.setTotalRevenue(totalRevenue);
        report.setTotalTransactions(totalTx);
        report.setAvgOrderValue(totalTx > 0 ? round2(totalRevenue.divide(BigDecimal.valueOf(totalTx), 10, RoundingMode.HALF_UP)) : BigDecimal.ZERO);
        return report;
    }

    public InventoryReport inventoryReport(String businessId) {
        List<Product> products = productRepository.findAll().stream()
            .filter(p -> businessId.equals(p.getBusinessId()) && p.getStatus() == ProductStatus.active)
            .toList();
        Map<String, Integer> onHandByProduct = new HashMap<>();
        for (Inventory inv : inventoryRepository.findAllByProductIdIn(products.stream().map(Product::getId).toList())) {
            onHandByProduct.put(inv.getProductId(), inv.getOnHand());
        }
        Map<String, String> categoryNames = categoryRepository.findAllByBusinessIdOrderByNameAsc(businessId).stream()
            .collect(Collectors.toMap(Category::getId, Category::getName));

        List<InventoryReportRow> rows = products.stream().map(p -> {
            int onHand = onHandByProduct.getOrDefault(p.getId(), 0);
            boolean out = onHand == 0;
            boolean low = !out && onHand <= p.getReorderLevel();
            InventoryReportRow row = new InventoryReportRow();
            row.setProductId(p.getId());
            row.setName(p.getName());
            row.setSku(p.getSku());
            row.setCategory(p.getCategoryId() != null ? categoryNames.getOrDefault(p.getCategoryId(), "—") : "Uncategorized");
            row.setOnHand(onHand);
            row.setCostPrice(p.getCostPrice());
            row.setSellingPrice(p.getSellingPrice());
            row.setStockValue(round2(p.getCostPrice().multiply(BigDecimal.valueOf(onHand))));
            row.setStatus(out ? "out" : low ? "low" : "in_stock");
            return row;
        }).toList();

        InventoryReport report = new InventoryReport();
        report.setRows(rows);
        report.setTotalItems(rows.stream().mapToInt(InventoryReportRow::getOnHand).sum());
        report.setTotalStockValue(round2(rows.stream().map(InventoryReportRow::getStockValue).reduce(BigDecimal.ZERO, BigDecimal::add)));
        report.setLowStockCount((int) rows.stream().filter(r -> "low".equals(r.getStatus())).count());
        report.setOutOfStockCount((int) rows.stream().filter(r -> "out".equals(r.getStatus())).count());
        return report;
    }

    public ProfitReport profitReport(String businessId) {
        List<Sale> sales = saleRepository.findAllByBusinessId(businessId);
        Map<String, BigDecimal> costByProduct = new HashMap<>();
        for (Product p : productRepository.findAll()) {
            if (businessId.equals(p.getBusinessId())) {
                costByProduct.put(p.getId(), p.getCostPrice());
            }
        }

        Map<String, List<Sale>> byDate = sales.stream()
            .collect(Collectors.groupingBy(s -> s.getCreatedAt().toString().substring(0, 10)));

        List<ProfitReportRow> rows = byDate.entrySet().stream()
            .sorted(Map.Entry.comparingByKey())
            .map(e -> {
                BigDecimal revenue = round2(e.getValue().stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
                BigDecimal cogs = BigDecimal.ZERO;
                for (Sale s : e.getValue()) {
                    for (SaleItem item : saleItemRepository.findAllBySaleId(s.getId())) {
                        BigDecimal cost = costByProduct.getOrDefault(item.getProductId(), BigDecimal.ZERO);
                        cogs = cogs.add(cost.multiply(BigDecimal.valueOf(item.getQuantity())));
                    }
                }
                cogs = round2(cogs);
                BigDecimal profit = round2(revenue.subtract(cogs));
                ProfitReportRow row = new ProfitReportRow();
                row.setDate(e.getKey());
                row.setRevenue(revenue);
                row.setCostOfGoods(cogs);
                row.setGrossProfit(profit);
                row.setMargin(revenue.compareTo(BigDecimal.ZERO) > 0
                    ? round2(profit.divide(revenue, 10, RoundingMode.HALF_UP)) : BigDecimal.ZERO);
                return row;
            }).toList();

        BigDecimal totalRevenue = round2(rows.stream().map(ProfitReportRow::getRevenue).reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal totalCogs = round2(rows.stream().map(ProfitReportRow::getCostOfGoods).reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal totalProfit = round2(totalRevenue.subtract(totalCogs));

        ProfitReport report = new ProfitReport();
        report.setRows(rows);
        report.setTotalRevenue(totalRevenue);
        report.setTotalCostOfGoods(totalCogs);
        report.setTotalGrossProfit(totalProfit);
        report.setOverallMargin(totalRevenue.compareTo(BigDecimal.ZERO) > 0
            ? round2(totalProfit.divide(totalRevenue, 10, RoundingMode.HALF_UP)) : BigDecimal.ZERO);
        return report;
    }

    public CashierReport cashierReport(String businessId) {
        List<Sale> sales = saleRepository.findAllByBusinessId(businessId);
        Map<String, List<Sale>> byCashier = sales.stream().collect(Collectors.groupingBy(Sale::getCashierId));

        List<CashierRow> rows = byCashier.entrySet().stream().map(e -> {
            BigDecimal revenue = round2(e.getValue().stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
            int count = e.getValue().size();
            CashierRow row = new CashierRow();
            row.setCashierId(e.getKey());
            row.setCashierName(e.getValue().get(0).getCashierName());
            row.setSalesCount(count);
            row.setTotalRevenue(revenue);
            row.setAvgOrderValue(count > 0 ? round2(revenue.divide(BigDecimal.valueOf(count), 10, RoundingMode.HALF_UP)) : BigDecimal.ZERO);
            return row;
        }).sorted(Comparator.comparing(CashierRow::getTotalRevenue).reversed()).toList();

        CashierReport report = new CashierReport();
        report.setRows(rows);
        return report;
    }

    private BigDecimal round2(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }
}
