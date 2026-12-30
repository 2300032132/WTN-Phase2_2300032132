package com.inventory.inventoryservice.dto;

import com.inventory.inventoryservice.entity.Product;

import java.math.BigDecimal;
import java.util.List;

public final class ReportDtos {
    private ReportDtos() {
    }

    public record CategoryStockDto(
            String category,
            long productCount,
            long totalQuantity,
            BigDecimal totalValue
    ) {
    }

    public record OrderStatusCountDto(
            String status,
            long count,
            long totalQuantity,
            BigDecimal totalAmount
    ) {
    }

    public record MovementTrendDto(
            String date,
            long inward,
            long outward
    ) {
    }

    public record ProductStockReportDto(
            Long id,
            String name,
            String sku,
            String category,
            int quantity,
            int minStockLevel,
            BigDecimal price,
            BigDecimal stockValue,
            String status
    ) {
    }

    public record ReportsOverviewDto(
            long totalProducts,
            long totalUnits,
            BigDecimal totalInventoryValue,
            long totalInwardUnits,
            long totalOutwardUnits,
            long lowStockCount,
            long outOfStockCount,
            long totalPurchaseOrders,
            BigDecimal totalPurchaseOrderValue,
            List<CategoryStockDto> categoryBreakdown,
            List<OrderStatusCountDto> orderStatusBreakdown,
            List<MovementTrendDto> movementTrends,
            List<ProductStockReportDto> productStockReport,
            List<Product> lowStockProducts
    ) {
    }
}
