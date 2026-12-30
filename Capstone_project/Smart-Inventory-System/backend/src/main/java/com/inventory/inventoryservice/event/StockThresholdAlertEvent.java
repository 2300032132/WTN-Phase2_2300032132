package com.inventory.inventoryservice.event;

public record StockThresholdAlertEvent(
        Long productId,
        String productName,
        String sku,
        int currentStock,
        int minStockLevel
) {
}
