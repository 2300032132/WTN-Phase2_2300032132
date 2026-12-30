package com.inventory.inventoryservice.event;

import com.inventory.inventoryservice.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * In-process event-driven notification consumer using Spring ApplicationEvents.
 * Decouples StockMovementService / PurchaseOrderService from NotificationService
 * so each listener method maps directly to a Kafka topic consumer when scaling
 * to distributed microservices (see docs/ARCHITECTURE.md).
 */
@Component
public class InventoryEventListener {

    private static final Logger log = LoggerFactory.getLogger(InventoryEventListener.class);

    private final NotificationService notificationService;

    public InventoryEventListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @EventListener
    public void onStockThresholdAlert(StockThresholdAlertEvent event) {
        log.info("[Event: stock-threshold-alerts] productId={} sku={} stock={}/{}",
                event.productId(), event.sku(), event.currentStock(), event.minStockLevel());
        notificationService.createOrUpdateStockAlert(
                event.productId(),
                event.productName(),
                event.sku(),
                event.currentStock(),
                event.minStockLevel());
    }

    @EventListener
    public void onStockReplenished(StockReplenishedEvent event) {
        log.info("[Event: stock-replenished] productId={} sku={} newStock={}/{}",
                event.productId(), event.sku(), event.newStock(), event.minStockLevel());
        notificationService.resolveAlertsForProduct(
                event.productId(),
                event.productName(),
                event.sku(),
                event.newStock(),
                event.minStockLevel());
    }

    @EventListener
    public void onPurchaseOrderEvent(PurchaseOrderEvent event) {
        log.info("[Event: purchase-order-events] po={} status={} product={} qty={}",
                event.orderNumber(), event.status(), event.productName(), event.quantity());
        notificationService.createPurchaseOrderNotification(
                event.purchaseOrderId(),
                event.orderNumber(),
                event.productId(),
                event.productName(),
                event.quantity(),
                event.status(),
                event.actor());
    }
}
