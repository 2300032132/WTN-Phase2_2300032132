package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.dto.DashboardSummaryDto;
import com.inventory.inventoryservice.dto.ReportDtos.*;
import com.inventory.inventoryservice.dto.StockMovementDtos.StockMovementView;
import com.inventory.inventoryservice.entity.Notification;
import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.entity.PurchaseOrder;
import com.inventory.inventoryservice.entity.StockMovement;
import com.inventory.inventoryservice.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardReportService {

    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final SupplierRepository supplierRepository;
    private final CategoryRepository categoryRepository;
    private final PurchaseOrderRepository orderRepository;
    private final StockMovementRepository movementRepository;
    private final NotificationRepository notificationRepository;
    private final StockMovementService stockMovementService;

    public DashboardReportService(
            ProductRepository productRepository,
            WarehouseRepository warehouseRepository,
            SupplierRepository supplierRepository,
            CategoryRepository categoryRepository,
            PurchaseOrderRepository orderRepository,
            StockMovementRepository movementRepository,
            NotificationRepository notificationRepository,
            StockMovementService stockMovementService) {
        this.productRepository = productRepository;
        this.warehouseRepository = warehouseRepository;
        this.supplierRepository = supplierRepository;
        this.categoryRepository = categoryRepository;
        this.orderRepository = orderRepository;
        this.movementRepository = movementRepository;
        this.notificationRepository = notificationRepository;
        this.stockMovementService = stockMovementService;
    }

    public DashboardSummaryDto getDashboardSummary() {
        List<Product> products = productRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        List<Product> lowStock = productRepository.findLowStockProducts();
        List<PurchaseOrder> orders = orderRepository.findAll();

        long totalStockUnits = products.stream().mapToLong(Product::getQuantity).sum();
        BigDecimal totalInventoryValue = products.stream()
                .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalInward = movementRepository.sumQuantityByType("INWARD");
        long totalOutward = movementRepository.sumQuantityByType("OUTWARD");

        List<StockMovementView> recentMovements = stockMovementService.toViews(
                movementRepository.findTop10ByOrderByCreatedAtDesc());
        List<Notification> recentAlerts = notificationRepository.findTop10ByOrderByCreatedAtDesc();

        return new DashboardSummaryDto(
                products.size(),
                warehouseRepository.count(),
                supplierRepository.count(),
                categoryRepository.count(),
                lowStock.size(),
                productRepository.countOutOfStock(),
                orders.size(),
                countByStatus(orders, "PENDING"),
                countByStatus(orders, "APPROVED"),
                countByStatus(orders, "RECEIVED"),
                countByStatus(orders, "CANCELLED"),
                totalStockUnits,
                totalInventoryValue,
                totalInward,
                totalOutward,
                notificationRepository.countByIsReadFalse(),
                notificationRepository.countByResolvedFalseAndTypeIn(NotificationService.STOCK_ALERT_TYPES),
                products.stream().limit(8).toList(),
                lowStock.stream().limit(8).toList(),
                recentMovements,
                recentAlerts,
                buildCategoryBreakdown(products),
                buildOrderStatusBreakdown(orders)
        );
    }

    public ReportsOverviewDto getReportsOverview() {
        List<Product> products = productRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));
        List<Product> lowStock = productRepository.findLowStockProducts();
        List<PurchaseOrder> orders = orderRepository.findAll();

        long totalUnits = products.stream().mapToLong(Product::getQuantity).sum();
        BigDecimal totalInventoryValue = products.stream()
                .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalOrderValue = orders.stream()
                .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalInward = movementRepository.sumQuantityByType("INWARD");
        long totalOutward = movementRepository.sumQuantityByType("OUTWARD");

        List<ProductStockReportDto> productReport = products.stream()
                .map(p -> {
                    String status = p.getQuantity() == 0
                            ? "Out of Stock"
                            : p.getQuantity() <= p.getMinStockLevel() ? "Low Stock" : "Available";
                    return new ProductStockReportDto(
                            p.getId(),
                            p.getName(),
                            p.getSku(),
                            p.getCategory() != null ? p.getCategory() : "Uncategorized",
                            p.getQuantity(),
                            p.getMinStockLevel(),
                            p.getPrice(),
                            p.getPrice().multiply(BigDecimal.valueOf(p.getQuantity())),
                            status
                    );
                }).toList();

        return new ReportsOverviewDto(
                products.size(),
                totalUnits,
                totalInventoryValue,
                totalInward,
                totalOutward,
                lowStock.size(),
                productRepository.countOutOfStock(),
                orders.size(),
                totalOrderValue,
                buildCategoryBreakdown(products),
                buildOrderStatusBreakdown(orders),
                buildMovementTrends(14),
                productReport,
                lowStock
        );
    }

    private long countByStatus(List<PurchaseOrder> orders, String status) {
        return orders.stream().filter(o -> status.equalsIgnoreCase(o.getStatus())).count();
    }

    private List<CategoryStockDto> buildCategoryBreakdown(List<Product> products) {
        Map<String, List<Product>> byCategory = products.stream()
                .collect(Collectors.groupingBy(p ->
                        p.getCategory() != null && !p.getCategory().isBlank()
                                ? p.getCategory().trim()
                                : "Uncategorized"));

        return byCategory.entrySet().stream()
                .map(e -> {
                    long qty = e.getValue().stream().mapToLong(Product::getQuantity).sum();
                    BigDecimal val = e.getValue().stream()
                            .map(p -> p.getPrice().multiply(BigDecimal.valueOf(p.getQuantity())))
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new CategoryStockDto(e.getKey(), e.getValue().size(), qty, val);
                })
                .sorted(Comparator.comparingLong(CategoryStockDto::totalQuantity).reversed())
                .toList();
    }

    private List<OrderStatusCountDto> buildOrderStatusBreakdown(List<PurchaseOrder> orders) {
        List<String> statuses = List.of("PENDING", "APPROVED", "RECEIVED", "CANCELLED");
        return statuses.stream().map(status -> {
            List<PurchaseOrder> matched = orders.stream()
                    .filter(o -> status.equalsIgnoreCase(o.getStatus()))
                    .toList();
            long totalQty = matched.stream().mapToLong(PurchaseOrder::getQuantity).sum();
            BigDecimal totalAmt = matched.stream()
                    .map(o -> o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new OrderStatusCountDto(status, matched.size(), totalQty, totalAmt);
        }).toList();
    }

    private List<MovementTrendDto> buildMovementTrends(int days) {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(days - 1L);
        List<StockMovement> movements = movementRepository.findSince(LocalDateTime.of(start, java.time.LocalTime.MIN));

        Map<LocalDate, long[]> daily = new LinkedHashMap<>();
        for (int i = 0; i < days; i++) {
            daily.put(start.plusDays(i), new long[]{0L, 0L});
        }
        for (StockMovement m : movements) {
            if (m.getCreatedAt() == null) continue;
            LocalDate d = m.getCreatedAt().toLocalDate();
            long[] bucket = daily.get(d);
            if (bucket == null) continue;
            if ("INWARD".equalsIgnoreCase(m.getMovementType())) {
                bucket[0] += m.getQuantity();
            } else if ("OUTWARD".equalsIgnoreCase(m.getMovementType())) {
                bucket[1] += m.getQuantity();
            }
        }
        return daily.entrySet().stream()
                .map(e -> new MovementTrendDto(e.getKey().toString(), e.getValue()[0], e.getValue()[1]))
                .toList();
    }
}
