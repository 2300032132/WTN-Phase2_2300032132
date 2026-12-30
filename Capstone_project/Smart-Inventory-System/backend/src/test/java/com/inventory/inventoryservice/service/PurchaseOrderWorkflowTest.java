package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.entity.PurchaseOrder;
import com.inventory.inventoryservice.event.PurchaseOrderEvent;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.repository.ProductRepository;
import com.inventory.inventoryservice.repository.PurchaseOrderRepository;
import com.inventory.inventoryservice.repository.SupplierRepository;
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
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PurchaseOrderWorkflowTest {

    @Mock
    private PurchaseOrderRepository orderRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private SupplierRepository supplierRepository;
    @Mock
    private WarehouseRepository warehouseRepository;
    @Mock
    private StockMovementService stockMovementService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private PurchaseOrderService purchaseOrderService;

    @Test
    void createOrder_setsPendingAndDoesNotIncreaseStock() {
        Product product = new Product();
        product.setId(1L);
        product.setName("Laptop");
        product.setPrice(new BigDecimal("1000.00"));

        PurchaseOrder po = new PurchaseOrder();
        po.setProductId(1L);
        po.setSupplierId(2L);
        po.setQuantity(5);

        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(supplierRepository.existsById(2L)).thenReturn(true);
        when(orderRepository.save(any(PurchaseOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        PurchaseOrder saved = purchaseOrderService.createOrder(po, "admin@stockflow.local");

        assertEquals("PENDING", saved.getStatus());
        assertEquals(new BigDecimal("5000.00"), saved.getTotalAmount());
        assertNotNull(saved.getOrderNumber());
        verifyNoInteractions(stockMovementService);
        verify(eventPublisher).publishEvent(any(PurchaseOrderEvent.class));
    }

    @Test
    void approveOrder_doesNotIncreaseStock() {
        PurchaseOrder po = new PurchaseOrder();
        po.setId(5L);
        po.setProductId(1L);
        po.setQuantity(10);
        po.setStatus("PENDING");

        when(orderRepository.findById(5L)).thenReturn(Optional.of(po));
        when(orderRepository.save(any(PurchaseOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.findById(1L)).thenReturn(Optional.of(new Product()));

        PurchaseOrder approved = purchaseOrderService.approveOrder(5L, "admin@stockflow.local");

        assertEquals("APPROVED", approved.getStatus());
        assertNotNull(approved.getApprovedDate());
        verifyNoInteractions(stockMovementService);
    }

    @Test
    void receivePendingOrder_throwsBusinessRuleException() {
        PurchaseOrder po = new PurchaseOrder();
        po.setId(6L);
        po.setStatus("PENDING");

        when(orderRepository.findById(6L)).thenReturn(Optional.of(po));

        assertThrows(BusinessRuleException.class,
                () -> purchaseOrderService.receiveOrder(6L, "admin@stockflow.local"));
        verifyNoInteractions(stockMovementService);
    }

    @Test
    void receiveApprovedOrder_triggersInwardStockMovement() {
        PurchaseOrder po = new PurchaseOrder();
        po.setId(7L);
        po.setOrderNumber("PO-TEST-0007");
        po.setProductId(1L);
        po.setWarehouseId(3L);
        po.setQuantity(15);
        po.setStatus("APPROVED");

        when(orderRepository.findById(7L)).thenReturn(Optional.of(po));
        when(orderRepository.save(any(PurchaseOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productRepository.findById(1L)).thenReturn(Optional.of(new Product()));

        PurchaseOrder received = purchaseOrderService.receiveOrder(7L, "employee@stockflow.local");

        assertEquals("RECEIVED", received.getStatus());
        assertNotNull(received.getReceivedDate());
        verify(stockMovementService).updateStock(
                eq(1L), eq(3L), eq("INWARD"), eq(15),
                contains("PO-TEST-0007"), eq("PO-TEST-0007"), eq("employee@stockflow.local"));
    }

    @Test
    void cancelReceivedOrder_throwsBusinessRuleException() {
        PurchaseOrder po = new PurchaseOrder();
        po.setId(8L);
        po.setStatus("RECEIVED");

        when(orderRepository.findById(8L)).thenReturn(Optional.of(po));

        assertThrows(BusinessRuleException.class,
                () -> purchaseOrderService.cancelOrder(8L, "admin@stockflow.local"));
    }
}
