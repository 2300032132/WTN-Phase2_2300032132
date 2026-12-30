package com.inventory.inventoryservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public final class StockMovementDtos {
    private StockMovementDtos() {
    }

    public record StockMovementRequest(
            @NotNull(message = "Product is required")
            Long productId,

            Long warehouseId,

            @NotBlank(message = "Movement type is required (INWARD or OUTWARD)")
            String movementType,

            @Min(value = 1, message = "Quantity must be greater than zero")
            int quantity,

            String remarks,
            String referenceNumber
    ) {
    }

    public record StockMovementView(
            Long id,
            Long productId,
            String productName,
            String productSku,
            Long warehouseId,
            String warehouseName,
            String movementType,
            int quantity,
            Integer previousQuantity,
            Integer newQuantity,
            String referenceNumber,
            String performedBy,
            String remarks,
            LocalDateTime createdAt
    ) {
    }
}
