package com.inventory.inventoryservice.controller;

import com.inventory.inventoryservice.entity.InventoryItem;
import com.inventory.inventoryservice.service.InventoryService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@Tag(name = "Warehouse Inventory", description = "Per-warehouse product inventory balances")
public class InventoryController {

    private final InventoryService service;

    public InventoryController(InventoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<InventoryItem> getAllInventory() {
        return service.getAllInventory();
    }

    @GetMapping("/product/{productId}")
    public List<InventoryItem> getByProduct(@PathVariable Long productId) {
        return service.getByProduct(productId);
    }

    @GetMapping("/warehouse/{warehouseId}")
    public List<InventoryItem> getByWarehouse(@PathVariable Long warehouseId) {
        return service.getByWarehouse(warehouseId);
    }
}
