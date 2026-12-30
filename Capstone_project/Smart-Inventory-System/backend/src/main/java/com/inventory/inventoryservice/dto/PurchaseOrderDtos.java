package com.inventory.inventoryservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class PurchaseOrderDtos {
    private PurchaseOrderDtos() {
    }

    public record PurchaseOrderView(
            Long id,
            String orderNumber,
            Long supplierId,
            String supplierName,
            Long productId,
            String productName,
            String productSku,
            Long warehouseId,
            String warehouseName,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal totalAmount,
            String status,
            String remarks,
            String createdBy,
            String approvedBy,
            LocalDateTime orderDate,
            LocalDateTime approvedDate,
            LocalDateTime receivedDate
    ) {
    }
}
