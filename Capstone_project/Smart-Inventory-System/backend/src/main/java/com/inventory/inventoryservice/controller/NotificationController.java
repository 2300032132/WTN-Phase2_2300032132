package com.inventory.inventoryservice.controller;

import com.inventory.inventoryservice.entity.Notification;
import com.inventory.inventoryservice.service.NotificationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications & Alerts", description = "Event-driven low-stock alerts and purchase order notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Notification> getAllNotifications() {
        return service.getAllNotifications();
    }

    @GetMapping("/alerts/active")
    public List<Notification> getActiveAlerts() {
        return service.getActiveAlerts();
    }

    @GetMapping("/alerts/resolved")
    public List<Notification> getResolvedAlerts() {
        return service.getResolvedAlerts();
    }

    @GetMapping("/counts")
    public Map<String, Long> getCounts() {
        return Map.of(
                "unread", service.getUnreadCount(),
                "activeAlerts", service.getActiveAlertCount()
        );
    }

    @PutMapping("/{id}/read")
    public Notification markAsRead(@PathVariable Long id) {
        return service.markAsRead(id);
    }

    @PutMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllAsRead() {
        service.markAllAsRead();
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }

    @PutMapping("/{id}/resolve")
    public Notification resolveAlert(@PathVariable Long id) {
        return service.resolveAlert(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable Long id) {
        service.deleteNotification(id);
        return ResponseEntity.noContent().build();
    }
}
