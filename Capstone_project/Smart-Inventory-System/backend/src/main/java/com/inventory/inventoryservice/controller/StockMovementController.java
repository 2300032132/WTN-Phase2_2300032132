package com.inventory.inventoryservice.controller;

import com.inventory.inventoryservice.dto.StockMovementDtos.StockMovementRequest;
import com.inventory.inventoryservice.dto.StockMovementDtos.StockMovementView;
import com.inventory.inventoryservice.entity.StockMovement;
import com.inventory.inventoryservice.service.StockMovementService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
@Tag(name = "Stock Movements", description = "Transactional stock inward/outward operations and movement history")
public class StockMovementController {

    private final StockMovementService service;

    public StockMovementController(StockMovementService service) {
        this.service = service;
    }

    @PostMapping("/movement")
    public ResponseEntity<StockMovement> recordMovement(
            @Valid @RequestBody StockMovementRequest request,
            Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        StockMovement movement = service.updateStock(
                request.productId(),
                request.warehouseId(),
                request.movementType(),
                request.quantity(),
                request.remarks(),
                request.referenceNumber(),
                actor);
        return ResponseEntity.status(HttpStatus.CREATED).body(movement);
    }

    @PostMapping("/inward")
    public ResponseEntity<StockMovement> stockInward(
            @RequestParam Long productId,
            @RequestParam int quantity,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String remarks,
            @RequestParam(required = false) String referenceNumber,
            Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        StockMovement movement = service.updateStock(
                productId, warehouseId, "INWARD", quantity, remarks, referenceNumber, actor);
        return ResponseEntity.status(HttpStatus.CREATED).body(movement);
    }

    @PostMapping("/outward")
    public ResponseEntity<StockMovement> stockOutward(
            @RequestParam Long productId,
            @RequestParam int quantity,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String remarks,
            @RequestParam(required = false) String referenceNumber,
            Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        StockMovement movement = service.updateStock(
                productId, warehouseId, "OUTWARD", quantity, remarks, referenceNumber, actor);
        return ResponseEntity.status(HttpStatus.CREATED).body(movement);
    }

    @GetMapping
    public List<StockMovement> getAllMovements() {
        return service.getAllMovements();
    }

    @GetMapping("/views")
    public List<StockMovementView> getAllMovementViews() {
        return service.getAllMovementViews();
    }

    @GetMapping("/product/{productId}")
    public List<StockMovement> getMovementsByProductId(@PathVariable Long productId) {
        return service.getMovementsByProductId(productId);
    }

    @GetMapping("/type/{movementType}")
    public List<StockMovement> getMovementsByType(@PathVariable String movementType) {
        return service.getMovementsByType(movementType);
    }
}
