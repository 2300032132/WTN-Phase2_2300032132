package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.dto.PurchaseOrderDtos.PurchaseOrderView;
import com.inventory.inventoryservice.entity.*;
import com.inventory.inventoryservice.event.PurchaseOrderEvent;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.ProductRepository;
import com.inventory.inventoryservice.repository.PurchaseOrderRepository;
import com.inventory.inventoryservice.repository.SupplierRepository;
import com.inventory.inventoryservice.repository.WarehouseRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final WarehouseRepository warehouseRepository;
    private final StockMovementService stockMovementService;
    private final ApplicationEventPublisher eventPublisher;

    public PurchaseOrderService(
            PurchaseOrderRepository orderRepository,
            ProductRepository productRepository,
            SupplierRepository supplierRepository,
            WarehouseRepository warehouseRepository,
            StockMovementService stockMovementService,
            ApplicationEventPublisher eventPublisher) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.warehouseRepository = warehouseRepository;
        this.stockMovementService = stockMovementService;
        this.eventPublisher = eventPublisher;
    }

    /**
     * Creates a new Purchase Order in PENDING status.
     * IMPORTANT: Creating a PO does NOT increase product inventory.
     */
    @Transactional
    public PurchaseOrder createOrder(PurchaseOrder order) {
        return createOrder(order, null);
    }

    @Transactional
    public PurchaseOrder createOrder(PurchaseOrder order, String actorEmail) {
        if (order.getQuantity() <= 0) {
            throw new BusinessRuleException("Order quantity must be greater than zero");
        }

        Product product = productRepository.findById(order.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + order.getProductId()));
        if (!supplierRepository.existsById(order.getSupplierId())) {
            throw new ResourceNotFoundException("Supplier not found: " + order.getSupplierId());
        }
        if (order.getWarehouseId() != null && !warehouseRepository.existsById(order.getWarehouseId())) {
            throw new ResourceNotFoundException("Warehouse not found: " + order.getWarehouseId());
        }

        BigDecimal unitPrice = order.getUnitPrice() != null && order.getUnitPrice().compareTo(BigDecimal.ZERO) >= 0
                ? order.getUnitPrice()
                : product.getPrice();
        BigDecimal totalAmount = unitPrice.multiply(BigDecimal.valueOf(order.getQuantity()));

        String orderNumber = "PO-"
                + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE)
                + "-"
                + UUID.randomUUID().toString().substring(0, 4).toUpperCase();

        order.setOrderNumber(orderNumber);
        order.setUnitPrice(unitPrice);
        order.setTotalAmount(totalAmount);
        order.setStatus("PENDING");
        order.setCreatedBy(actorEmail);
        order.setApprovedBy(null);
        order.setApprovedDate(null);
        order.setReceivedDate(null);

        order.getItems().clear();
        order.getItems().add(new PurchaseOrderItem(order, product.getId(), order.getQuantity(), unitPrice));

        PurchaseOrder saved = orderRepository.save(order);

        eventPublisher.publishEvent(new PurchaseOrderEvent(
                saved.getId(), saved.getOrderNumber(), product.getId(), product.getName(),
                saved.getQuantity(), "PENDING", actorEmail));

        return saved;
    }

    public List<PurchaseOrder> getAllOrders() {
        return orderRepository.findAllByOrderByOrderDateDesc();
    }

    public List<PurchaseOrderView> getAllOrderViews() {
        return toViews(orderRepository.findAllByOrderByOrderDateDesc());
    }

    public PurchaseOrder getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
    }

    /**
     * Approves a PENDING purchase order.
     * IMPORTANT: Approving a PO does NOT increase product inventory.
     */
    @Transactional
    public PurchaseOrder approveOrder(Long id, String actorEmail) {
        PurchaseOrder order = getOrderById(id);
        if (!"PENDING".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException(
                    "Only PENDING orders can be approved. Current status: " + order.getStatus());
        }
        order.setStatus("APPROVED");
        order.setApprovedBy(actorEmail);
        order.setApprovedDate(LocalDateTime.now());
        PurchaseOrder saved = orderRepository.save(order);

        Product product = productRepository.findById(saved.getProductId()).orElse(null);
        eventPublisher.publishEvent(new PurchaseOrderEvent(
                saved.getId(),
                saved.getOrderNumber() != null ? saved.getOrderNumber() : "PO-#" + saved.getId(),
                saved.getProductId(),
                product != null ? product.getName() : "Product #" + saved.getProductId(),
                saved.getQuantity(),
                "APPROVED",
                actorEmail));
        return saved;
    }

    /**
     * Cancels a PENDING or APPROVED purchase order.
     */
    @Transactional
    public PurchaseOrder cancelOrder(Long id, String actorEmail) {
        PurchaseOrder order = getOrderById(id);
        if ("RECEIVED".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Cannot cancel a purchase order whose goods have already been received");
        }
        if ("CANCELLED".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Purchase order is already cancelled");
        }
        order.setStatus("CANCELLED");
        PurchaseOrder saved = orderRepository.save(order);

        Product product = productRepository.findById(saved.getProductId()).orElse(null);
        eventPublisher.publishEvent(new PurchaseOrderEvent(
                saved.getId(),
                saved.getOrderNumber() != null ? saved.getOrderNumber() : "PO-#" + saved.getId(),
                saved.getProductId(),
                product != null ? product.getName() : "Product #" + saved.getProductId(),
                saved.getQuantity(),
                "CANCELLED",
                actorEmail));
        return saved;
    }

    /**
     * Marks an APPROVED purchase order as RECEIVED and atomically creates
     * an INWARD stock movement to replenish product inventory and resolve alerts.
     */
    @Transactional
    public PurchaseOrder receiveOrder(Long id, String actorEmail) {
        PurchaseOrder order = getOrderById(id);
        if (!"APPROVED".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException(
                    "Only APPROVED purchase orders can be received. Current status: " + order.getStatus());
        }

        String ref = order.getOrderNumber() != null ? order.getOrderNumber() : "PO-#" + order.getId();
        String remarks = "Goods received against Purchase Order " + ref;

        stockMovementService.updateStock(
                order.getProductId(),
                order.getWarehouseId(),
                "INWARD",
                order.getQuantity(),
                remarks,
                ref,
                actorEmail
        );

        order.setStatus("RECEIVED");
        order.setReceivedDate(LocalDateTime.now());
        PurchaseOrder saved = orderRepository.save(order);

        Product product = productRepository.findById(saved.getProductId()).orElse(null);
        eventPublisher.publishEvent(new PurchaseOrderEvent(
                saved.getId(),
                ref,
                saved.getProductId(),
                product != null ? product.getName() : "Product #" + saved.getProductId(),
                saved.getQuantity(),
                "RECEIVED",
                actorEmail));
        return saved;
    }

    /**
     * Backward-compatible status update endpoint that strictly enforces
     * workflow transitions and triggers stock inward on RECEIVED.
     */
    @Transactional
    public PurchaseOrder updateOrderStatus(Long id, String status) {
        return updateOrderStatus(id, status, null);
    }

    @Transactional
    public PurchaseOrder updateOrderStatus(Long id, String status, String actorEmail) {
        if (status == null || status.isBlank()) {
            throw new BusinessRuleException("Order status is required");
        }
        String newStatus = status.trim().toUpperCase();
        return switch (newStatus) {
            case "APPROVED" -> approveOrder(id, actorEmail);
            case "CANCELLED" -> cancelOrder(id, actorEmail);
            case "RECEIVED" -> receiveOrder(id, actorEmail);
            case "PENDING" -> throw new BusinessRuleException("Orders cannot be reverted back to PENDING");
            default -> throw new BusinessRuleException(
                    "Invalid order status. Use PENDING, APPROVED, RECEIVED, or CANCELLED");
        };
    }

    public List<PurchaseOrder> getOrdersBySupplier(Long supplierId) {
        return orderRepository.findBySupplierId(supplierId);
    }

    public List<PurchaseOrder> getOrdersByProduct(Long productId) {
        return orderRepository.findByProductId(productId);
    }

    public List<PurchaseOrder> getOrdersByStatus(String status) {
        return orderRepository.findByStatusIgnoreCase(status);
    }

    @Transactional
    public void deleteOrder(Long id) {
        PurchaseOrder order = getOrderById(id);
        if ("RECEIVED".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Cannot delete a received purchase order because it affects stock history");
        }
        orderRepository.delete(order);
    }

    public List<PurchaseOrderView> toViews(List<PurchaseOrder> orders) {
        Map<Long, Supplier> suppliers = supplierRepository.findAll().stream()
                .collect(Collectors.toMap(Supplier::getId, s -> s));
        Map<Long, Product> products = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getId, p -> p));
        Map<Long, Warehouse> warehouses = warehouseRepository.findAll().stream()
                .collect(Collectors.toMap(Warehouse::getId, w -> w));

        return orders.stream().map(o -> {
            Supplier s = suppliers.get(o.getSupplierId());
            Product p = products.get(o.getProductId());
            Warehouse w = o.getWarehouseId() != null ? warehouses.get(o.getWarehouseId()) : null;
            return new PurchaseOrderView(
                    o.getId(),
                    o.getOrderNumber() != null ? o.getOrderNumber() : "PO-#" + o.getId(),
                    o.getSupplierId(),
                    s != null ? s.getName() : "Supplier #" + o.getSupplierId(),
                    o.getProductId(),
                    p != null ? p.getName() : "Product #" + o.getProductId(),
                    p != null ? p.getSku() : "-",
                    o.getWarehouseId(),
                    w != null ? w.getName() : null,
                    o.getQuantity(),
                    o.getUnitPrice(),
                    o.getTotalAmount(),
                    o.getStatus(),
                    o.getRemarks(),
                    o.getCreatedBy(),
                    o.getApprovedBy(),
                    o.getOrderDate(),
                    o.getApprovedDate(),
                    o.getReceivedDate()
            );
        }).toList();
    }
}
