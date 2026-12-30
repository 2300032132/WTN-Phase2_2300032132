package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.InventoryItem;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.InventoryItemRepository;
import com.inventory.inventoryservice.repository.ProductRepository;
import com.inventory.inventoryservice.repository.WarehouseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InventoryService {

    private final InventoryItemRepository inventoryRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;

    public InventoryService(
            InventoryItemRepository inventoryRepository,
            ProductRepository productRepository,
            WarehouseRepository warehouseRepository) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
    }

    public List<InventoryItem> getAllInventory() {
        return inventoryRepository.findAll();
    }

    public List<InventoryItem> getByProduct(Long productId) {
        return inventoryRepository.findByProductId(productId);
    }

    public List<InventoryItem> getByWarehouse(Long warehouseId) {
        return inventoryRepository.findByWarehouseId(warehouseId);
    }

    @Transactional
    public InventoryItem adjustWarehouseStock(Long productId, Long warehouseId, int delta, String binLocation) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found: " + productId);
        }
        if (!warehouseRepository.existsById(warehouseId)) {
            throw new ResourceNotFoundException("Warehouse not found: " + warehouseId);
        }

        InventoryItem item = inventoryRepository.findByProductIdAndWarehouseId(productId, warehouseId)
                .orElseGet(() -> new InventoryItem(productId, warehouseId, 0, binLocation));

        int updated = item.getQuantity() + delta;
        if (updated < 0) {
            throw new BusinessRuleException("Insufficient warehouse stock available for this outward movement");
        }
        item.setQuantity(updated);
        if (binLocation != null && !binLocation.isBlank()) {
            item.setBinLocation(binLocation.trim());
        }
        return inventoryRepository.save(item);
    }
}
