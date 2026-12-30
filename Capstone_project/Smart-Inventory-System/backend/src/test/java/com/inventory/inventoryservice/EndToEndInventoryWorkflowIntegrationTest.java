package com.inventory.inventoryservice;

import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.entity.PurchaseOrder;
import com.inventory.inventoryservice.entity.Supplier;
import com.inventory.inventoryservice.entity.Warehouse;
import com.inventory.inventoryservice.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class EndToEndInventoryWorkflowIntegrationTest {

    @Autowired private ProductService productService;
    @Autowired private SupplierService supplierService;
    @Autowired private WarehouseService warehouseService;
    @Autowired private StockMovementService stockMovementService;
    @Autowired private PurchaseOrderService purchaseOrderService;
    @Autowired private NotificationService notificationService;
    @Autowired private DashboardReportService dashboardReportService;
    @Autowired private AuthService authService;

    @Test
    void fullLowStockToReplenishmentWorkflow_worksEndToEnd() {
        // 1. Seeded accounts exist and can authenticate
        var adminAuth = authService.login(
                new com.inventory.inventoryservice.dto.AuthDtos.LoginRequest("admin@stockflow.local", "Admin@123"));
        assertNotNull(adminAuth.token());
        assertEquals("ADMIN", adminAuth.user().role());

        var empAuth = authService.login(
                new com.inventory.inventoryservice.dto.AuthDtos.LoginRequest("employee@stockflow.local", "Employee@123"));
        assertEquals("EMPLOYEE", empAuth.user().role());

        // 2. Create Warehouse, Supplier, and Product
        Warehouse wh = new Warehouse();
        wh.setName("Central Hub");
        wh.setLocation("Bengaluru");
        wh.setManagerName("Ravi Kumar");
        wh = warehouseService.addWarehouse(wh);

        Supplier supplier = new Supplier();
        supplier.setName("Apex Distributors");
        supplier.setEmail("orders@apex-test.local");
        supplier.setPhone("9998887776");
        supplier = supplierService.addSupplier(supplier);

        Product product = new Product();
        product.setName("Industrial Scanner");
        product.setSku("IND-SCAN-99");
        product.setCategory("Electronics");
        product.setPrice(new BigDecimal("120.00"));
        product.setQuantity(12);
        product.setMinStockLevel(10);
        product.setDefaultWarehouseId(wh.getId());
        product = productService.addProduct(product);
        final Long productId = product.getId();

        assertEquals(0, notificationService.getActiveAlerts().size());

        // 3. Stock OUTWARD drops quantity below threshold -> auto-creates LOW_STOCK alert
        stockMovementService.updateStock(productId, wh.getId(), "OUTWARD", 5, "Customer dispatch", "DISP-1", "employee@stockflow.local");
        assertEquals(7, productService.getProductById(productId).getQuantity());
        assertTrue(notificationService.getActiveAlerts().stream()
                .anyMatch(a -> a.getProductId().equals(productId) && !a.isResolved()));

        // 4. Create Purchase Order -> PENDING, stock MUST remain 7
        PurchaseOrder po = new PurchaseOrder();
        po.setProductId(productId);
        po.setSupplierId(supplier.getId());
        po.setWarehouseId(wh.getId());
        po.setQuantity(20);
        po = purchaseOrderService.createOrder(po, "admin@stockflow.local");
        assertEquals("PENDING", po.getStatus());
        assertEquals(7, productService.getProductById(productId).getQuantity());

        // 5. Approve Purchase Order -> APPROVED, stock MUST still remain 7
        po = purchaseOrderService.approveOrder(po.getId(), "admin@stockflow.local");
        assertEquals("APPROVED", po.getStatus());
        assertEquals(7, productService.getProductById(productId).getQuantity());

        // 6. Receive Goods -> RECEIVED, stock becomes 27, low-stock alert auto-resolves!
        po = purchaseOrderService.receiveOrder(po.getId(), "employee@stockflow.local");
        assertEquals("RECEIVED", po.getStatus());
        assertEquals(27, productService.getProductById(productId).getQuantity());
        assertTrue(notificationService.getActiveAlerts().stream()
                .noneMatch(a -> a.getProductId().equals(productId)));
        assertTrue(notificationService.getResolvedAlerts().stream()
                .anyMatch(a -> a.getProductId().equals(productId) && a.isResolved()));

        // 7. Verify Dashboard & Reports return real computed metrics
        var summary = dashboardReportService.getDashboardSummary();
        assertTrue(summary.totalProducts() >= 1);
        assertTrue(summary.totalInwardUnits() >= 20);
        assertTrue(summary.totalOutwardUnits() >= 5);
        assertEquals(1, summary.receivedOrdersCount());
    }
}
