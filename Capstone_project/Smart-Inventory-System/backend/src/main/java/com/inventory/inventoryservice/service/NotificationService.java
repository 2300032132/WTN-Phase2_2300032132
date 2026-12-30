package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.Notification;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    public static final List<String> STOCK_ALERT_TYPES = List.of("LOW_STOCK", "OUT_OF_STOCK");

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    public List<Notification> getAllNotifications() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public List<Notification> getActiveAlerts() {
        return repository.findByResolvedOrderByCreatedAtDesc(false)
                .stream()
                .filter(n -> STOCK_ALERT_TYPES.contains(n.getType()))
                .toList();
    }

    public List<Notification> getResolvedAlerts() {
        return repository.findByResolvedOrderByCreatedAtDesc(true)
                .stream()
                .filter(n -> STOCK_ALERT_TYPES.contains(n.getType()))
                .toList();
    }

    public long getUnreadCount() {
        return repository.countByIsReadFalse();
    }

    public long getActiveAlertCount() {
        return repository.countByResolvedFalseAndTypeIn(STOCK_ALERT_TYPES);
    }

    @Transactional
    public Notification createOrUpdateStockAlert(
            Long productId, String productName, String sku, int currentStock, int minStockLevel) {
        String alertType = currentStock == 0 ? "OUT_OF_STOCK" : "LOW_STOCK";
        String severity = currentStock == 0 ? "CRITICAL" : "WARNING";
        String title = currentStock == 0
                ? "Out of Stock: " + productName
                : "Low Stock Alert: " + productName;
        String message = String.format(
                "%s (SKU: %s) has %d unit(s) available, at or below the minimum threshold of %d.",
                productName, sku, currentStock, minStockLevel);

        Notification alert = repository
                .findFirstByProductIdAndResolvedFalseAndTypeIn(productId, STOCK_ALERT_TYPES)
                .orElseGet(Notification::new);

        alert.setType(alertType);
        alert.setSeverity(severity);
        alert.setTitle(title);
        alert.setMessage(message);
        alert.setProductId(productId);
        alert.setCurrentStock(currentStock);
        alert.setMinStockLevel(minStockLevel);
        alert.setRead(false);
        alert.setResolved(false);
        alert.setResolvedAt(null);

        return repository.save(alert);
    }

    @Transactional
    public void resolveAlertsForProduct(Long productId, String productName, String sku, int newStock, int minStockLevel) {
        List<Notification> openAlerts = repository
                .findByProductIdAndResolvedFalseAndTypeIn(productId, STOCK_ALERT_TYPES);
        if (openAlerts.isEmpty()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        for (Notification alert : openAlerts) {
            alert.setResolved(true);
            alert.setResolvedAt(now);
            alert.setCurrentStock(newStock);
            repository.save(alert);
        }

        Notification info = new Notification();
        info.setType("STOCK_REPLENISHED");
        info.setSeverity("SUCCESS");
        info.setTitle("Stock Replenished: " + productName);
        info.setMessage(String.format(
                "%s (SKU: %s) is now at %d unit(s), above the minimum threshold of %d.",
                productName, sku, newStock, minStockLevel));
        info.setProductId(productId);
        info.setCurrentStock(newStock);
        info.setMinStockLevel(minStockLevel);
        info.setResolved(true);
        info.setResolvedAt(now);
        repository.save(info);
    }

    @Transactional
    public Notification createPurchaseOrderNotification(
            Long poId, String orderNumber, Long productId, String productName, int quantity, String status, String actor) {
        String type = "ORDER_" + status.toUpperCase();
        String severity = switch (status.toUpperCase()) {
            case "RECEIVED" -> "SUCCESS";
            case "CANCELLED" -> "WARNING";
            default -> "INFO";
        };
        String title = switch (status.toUpperCase()) {
            case "PENDING" -> "Purchase Order Created: " + orderNumber;
            case "APPROVED" -> "Purchase Order Approved: " + orderNumber;
            case "CANCELLED" -> "Purchase Order Cancelled: " + orderNumber;
            case "RECEIVED" -> "Goods Received: " + orderNumber;
            default -> "Purchase Order Updated: " + orderNumber;
        };
        String message = String.format(
                "PO %s for %d unit(s) of %s is now %s%s.",
                orderNumber, quantity, productName, status.toUpperCase(),
                actor != null && !actor.isBlank() ? " (by " + actor + ")" : "");

        Notification notification = new Notification();
        notification.setType(type);
        notification.setSeverity(severity);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setProductId(productId);
        notification.setPurchaseOrderId(poId);
        notification.setResolved("RECEIVED".equalsIgnoreCase(status) || "CANCELLED".equalsIgnoreCase(status));
        if (notification.isResolved()) {
            notification.setResolvedAt(LocalDateTime.now());
        }
        return repository.save(notification);
    }

    @Transactional
    public Notification markAsRead(Long id) {
        Notification notification = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        notification.setRead(true);
        return repository.save(notification);
    }

    @Transactional
    public void markAllAsRead() {
        List<Notification> unread = repository.findAll().stream()
                .filter(n -> !n.isRead())
                .toList();
        unread.forEach(n -> n.setRead(true));
        repository.saveAll(unread);
    }

    @Transactional
    public Notification resolveAlert(Long id) {
        Notification notification = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        notification.setResolved(true);
        notification.setRead(true);
        notification.setResolvedAt(LocalDateTime.now());
        return repository.save(notification);
    }

    @Transactional
    public void deleteNotification(Long id) {
        Notification notification = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        repository.delete(notification);
    }
}
