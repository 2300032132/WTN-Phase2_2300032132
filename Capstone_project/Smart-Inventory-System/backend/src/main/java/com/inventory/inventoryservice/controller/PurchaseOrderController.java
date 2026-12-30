package com.inventory.inventoryservice.controller;

import com.inventory.inventoryservice.dto.PurchaseOrderDtos.PurchaseOrderView;
import com.inventory.inventoryservice.entity.PurchaseOrder;
import com.inventory.inventoryservice.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@Tag(name = "Purchase Orders", description = "Purchase order workflow: create, approve, cancel, and receive goods")
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    public PurchaseOrderController(PurchaseOrderService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<PurchaseOrder> createOrder(
            @Valid @RequestBody PurchaseOrder order,
            Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createOrder(order, actor));
    }

    @GetMapping
    public List<PurchaseOrder> getAllOrders() {
        return service.getAllOrders();
    }

    @GetMapping("/views")
    public List<PurchaseOrderView> getAllOrderViews() {
        return service.getAllOrderViews();
    }

    @GetMapping("/{id}")
    public PurchaseOrder getOrderById(@PathVariable Long id) {
        return service.getOrderById(id);
    }

    @PutMapping("/{id}/approve")
    public PurchaseOrder approveOrder(@PathVariable Long id, Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        return service.approveOrder(id, actor);
    }

    @PutMapping("/{id}/cancel")
    public PurchaseOrder cancelOrder(@PathVariable Long id, Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        return service.cancelOrder(id, actor);
    }

    @PutMapping("/{id}/receive")
    public PurchaseOrder receiveOrder(@PathVariable Long id, Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        return service.receiveOrder(id, actor);
    }

    @PutMapping("/{id}/status")
    public PurchaseOrder updateOrderStatus(
            @PathVariable Long id,
            @RequestParam String status,
            Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : null;
        return service.updateOrderStatus(id, status, actor);
    }

    @GetMapping("/supplier/{supplierId}")
    public List<PurchaseOrder> getOrdersBySupplier(@PathVariable Long supplierId) {
        return service.getOrdersBySupplier(supplierId);
    }

    @GetMapping("/product/{productId}")
    public List<PurchaseOrder> getOrdersByProduct(@PathVariable Long productId) {
        return service.getOrdersByProduct(productId);
    }

    @GetMapping("/status/{status}")
    public List<PurchaseOrder> getOrdersByStatus(@PathVariable String status) {
        return service.getOrdersByStatus(status);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id) {
        service.deleteOrder(id);
        return ResponseEntity.noContent().build();
    }
}
