package com.inventory.inventoryservice.dto;

import com.inventory.inventoryservice.entity.Notification;
import com.inventory.inventoryservice.entity.Product;

import java.math.BigDecimal;
import java.util.List;

public record DashboardSummaryDto(
        long totalProducts,
        long totalWarehouses,
        long totalSuppliers,
        long totalCategories,
        long lowStockCount,
        long outOfStockCount,
        long totalPurchaseOrders,
        long pendingOrdersCount,
        long approvedOrdersCount,
        long receivedOrdersCount,
        long cancelledOrdersCount,
        long totalStockUnits,
        BigDecimal totalInventoryValue,
        long totalInwardUnits,
        long totalOutwardUnits,
        long unreadNotificationsCount,
        long activeAlertsCount,
        List<Product> recentProducts,
        List<Product> lowStockProducts,
        List<StockMovementDtos.StockMovementView> recentMovements,
        List<Notification> recentAlerts,
        List<ReportDtos.CategoryStockDto> categoryBreakdown,
        List<ReportDtos.OrderStatusCountDto> orderStatusBreakdown
) {
}
