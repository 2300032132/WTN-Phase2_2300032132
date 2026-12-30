package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.dto.StockMovementDtos.StockMovementView;
import com.inventory.inventoryservice.entity.InventoryItem;
import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.entity.StockMovement;
import com.inventory.inventoryservice.entity.Warehouse;
import com.inventory.inventoryservice.event.StockReplenishedEvent;
import com.inventory.inventoryservice.event.StockThresholdAlertEvent;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.InventoryItemRepository;
import com.inventory.inventoryservice.repository.ProductRepository;
import com.inventory.inventoryservice.repository.StockMovementRepository;
import com.inventory.inventoryservice.repository.WarehouseRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class StockMovementService {

    private final StockMovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final InventoryItemRepository inventoryRepository;
    private final ApplicationEventPublisher eventPublisher;

    public StockMovementService(
            StockMovementRepository movementRepository,
            ProductRepository productRepository,
            WarehouseRepository warehouseRepository,
            InventoryItemRepository inventoryRepository,
            ApplicationEventPublisher eventPublisher) {
        this.movementRepository = movementRepository;
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
        this.inventoryRepository = inventoryRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public StockMovement updateStock(Long productId, String movementType, int quantity, String remarks) {
        return updateStock(productId, null, movementType, quantity, remarks, null, null);
    }

    @Transactional
    public StockMovement updateStock(
            Long productId,
            Long warehouseId,
            String movementType,
            int quantity,
            String remarks,
            String referenceNumber,
            String performedBy) {

        if (quantity <= 0) {
            throw new BusinessRuleException("Quantity must be greater than zero");
        }
        if (movementType == null || movementType.isBlank()) {
            throw new BusinessRuleException("Movement type is required. Use INWARD or OUTWARD");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

        if (warehouseId != null && !warehouseRepository.existsById(warehouseId)) {
            throw new ResourceNotFoundException("Warehouse not found: " + warehouseId);
        }

        String type = movementType.trim().toUpperCase();
        int previousQty = product.getQuantity();
        int newQty;

        if ("INWARD".equals(type)) {
            newQty = previousQty + quantity;
        } else if ("OUTWARD".equals(type)) {
            if (previousQty < quantity) {
                throw new BusinessRuleException(String.format(
                        "Insufficient stock available for %s. Available: %d, Requested: %d",
                        product.getName(), previousQty, quantity));
            }
            newQty = previousQty - quantity;
        } else {
            throw new BusinessRuleException("Invalid movement type. Use INWARD or OUTWARD");
        }

        product.setQuantity(newQty);
        productRepository.save(product);

        // Update warehouse-level inventory record when a warehouse is specified
        if (warehouseId != null) {
            InventoryItem item = inventoryRepository.findByProductIdAndWarehouseId(productId, warehouseId)
                    .orElseGet(() -> new InventoryItem(productId, warehouseId, 0, null));
            int whNewQty = "INWARD".equals(type)
                    ? item.getQuantity() + quantity
                    : Math.max(0, item.getQuantity() - quantity);
            item.setQuantity(whNewQty);
            inventoryRepository.save(item);
        }

        StockMovement movement = new StockMovement();
        movement.setProductId(productId);
        movement.setWarehouseId(warehouseId);
        movement.setMovementType(type);
        movement.setQuantity(quantity);
        movement.setPreviousQuantity(previousQty);
        movement.setNewQuantity(newQty);
        movement.setReferenceNumber(referenceNumber);
        movement.setPerformedBy(performedBy);
        movement.setRemarks(remarks);

        StockMovement saved = movementRepository.save(movement);

        // Publish event-driven threshold alerts / replenishment resolution
        if (newQty <= product.getMinStockLevel()) {
            eventPublisher.publishEvent(new StockThresholdAlertEvent(
                    product.getId(), product.getName(), product.getSku(),
                    newQty, product.getMinStockLevel()));
        } else if (previousQty <= product.getMinStockLevel() && newQty > product.getMinStockLevel()) {
            eventPublisher.publishEvent(new StockReplenishedEvent(
                    product.getId(), product.getName(), product.getSku(),
                    newQty, product.getMinStockLevel()));
        }

        return saved;
    }

    public List<StockMovement> getAllMovements() {
        return movementRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<StockMovementView> getAllMovementViews() {
        return toViews(movementRepository.findAllByOrderByCreatedAtDesc());
    }

    public List<StockMovement> getMovementsByProductId(Long productId) {
        return movementRepository.findByProductIdOrderByCreatedAtDesc(productId);
    }

    public List<StockMovement> getMovementsByType(String movementType) {
        return movementRepository.findByMovementTypeIgnoreCaseOrderByCreatedAtDesc(movementType);
    }

    public List<StockMovementView> toViews(List<StockMovement> movements) {
        Map<Long, Product> products = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        Map<Long, Warehouse> warehouses = warehouseRepository.findAll().stream()
                .collect(Collectors.toMap(Warehouse::getId, w -> w));

        return movements.stream().map(m -> {
            Product p = products.get(m.getProductId());
            Warehouse w = m.getWarehouseId() != null ? warehouses.get(m.getWarehouseId()) : null;
            return new StockMovementView(
                    m.getId(),
                    m.getProductId(),
                    p != null ? p.getName() : "Product #" + m.getProductId(),
                    p != null ? p.getSku() : "-",
                    m.getWarehouseId(),
                    w != null ? w.getName() : null,
                    m.getMovementType(),
                    m.getQuantity(),
                    m.getPreviousQuantity(),
                    m.getNewQuantity(),
                    m.getReferenceNumber(),
                    m.getPerformedBy(),
                    m.getRemarks(),
                    m.getCreatedAt()
            );
        }).toList();
    }
}
