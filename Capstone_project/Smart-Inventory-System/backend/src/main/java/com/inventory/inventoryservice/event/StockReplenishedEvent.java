package com.inventory.inventoryservice.event;

public record StockReplenishedEvent(
        Long productId,
        String productName,
        String sku,
        int newStock,
        int minStockLevel
) {
}
