package com.inventory.inventoryservice.event;

public record PurchaseOrderEvent(
        Long purchaseOrderId,
        String orderNumber,
        Long productId,
        String productName,
        int quantity,
        String status,
        String actor
) {
}
