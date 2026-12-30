package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.entity.StockMovement;
import com.inventory.inventoryservice.event.StockReplenishedEvent;
import com.inventory.inventoryservice.event.StockThresholdAlertEvent;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.exception.DuplicateResourceException;
import com.inventory.inventoryservice.repository.CategoryRepository;
import com.inventory.inventoryservice.repository.InventoryItemRepository;
import com.inventory.inventoryservice.repository.ProductRepository;
import com.inventory.inventoryservice.repository.StockMovementRepository;
import com.inventory.inventoryservice.repository.WarehouseRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryBusinessLogicTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private StockMovementRepository movementRepository;
    @Mock
    private WarehouseRepository warehouseRepository;
    @Mock
    private InventoryItemRepository inventoryRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private ProductService productService;

    @InjectMocks
    private StockMovementService stockMovementService;

    @Test
    void addProduct_duplicateSku_throwsConflict() {
        Product p = new Product();
        p.setName("Barcode Scanner");
        p.setSku("SKU-001");
        p.setPrice(new BigDecimal("49.99"));
        when(productRepository.existsBySkuIgnoreCase("SKU-001")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> productService.addProduct(p));
        verify(productRepository, never()).save(any());
    }

    @Test
    void updateProduct_duplicateNewSku_throwsConflict() {
        Product existing = new Product();
        existing.setId(1L);
        existing.setName("Mouse");
        existing.setSku("OLD-SKU");
        existing.setQuantity(10);
        existing.setMinStockLevel(5);

        Product updated = new Product();
        updated.setName("Mouse Pro");
        updated.setSku("NEW-SKU");
        updated.setPrice(new BigDecimal("25.00"));
        updated.setQuantity(10);
        updated.setMinStockLevel(5);

        when(productRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySkuIgnoreCase("NEW-SKU")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> productService.updateProduct(1L, updated));
    }

    @Test
    void stockOutward_insufficientStock_throwsBusinessRuleException() {
        Product product = new Product();
        product.setId(10L);
        product.setName("Thermal Paper");
        product.setSku("TP-100");
        product.setQuantity(3);
        product.setMinStockLevel(5);

        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        assertThrows(BusinessRuleException.class,
                () -> stockMovementService.updateStock(10L, "OUTWARD", 5, "Sale"));
        verify(movementRepository, never()).save(any());
        verify(productRepository, never()).save(any());
    }

    @Test
    void stockOutward_reachesThreshold_publishesLowStockAlertEvent() {
        Product product = new Product();
        product.setId(11L);
        product.setName("Label Roll");
        product.setSku("LR-100");
        product.setQuantity(12);
        product.setMinStockLevel(10);

        when(productRepository.findById(11L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.save(any(StockMovement.class))).thenAnswer(inv -> inv.getArgument(0));

        StockMovement result = stockMovementService.updateStock(11L, "OUTWARD", 4, "Dispatch");

        assertEquals(8, result.getNewQuantity());
        assertEquals(12, result.getPreviousQuantity());
        verify(eventPublisher).publishEvent(any(StockThresholdAlertEvent.class));
    }

    @Test
    void stockInward_replenishesLowStock_publishesReplenishedEvent() {
        Product product = new Product();
        product.setId(12L);
        product.setName("Shipping Box");
        product.setSku("SB-100");
        product.setQuantity(4);
        product.setMinStockLevel(10);

        when(productRepository.findById(12L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.save(any(StockMovement.class))).thenAnswer(inv -> inv.getArgument(0));

        StockMovement result = stockMovementService.updateStock(12L, "INWARD", 20, "PO Received");

        assertEquals(24, result.getNewQuantity());
        verify(eventPublisher).publishEvent(any(StockReplenishedEvent.class));
    }

    @Test
    void stockMovement_zeroQuantity_throwsBusinessRuleException() {
        assertThrows(BusinessRuleException.class,
                () -> stockMovementService.updateStock(1L, "INWARD", 0, "Invalid"));
    }
}
