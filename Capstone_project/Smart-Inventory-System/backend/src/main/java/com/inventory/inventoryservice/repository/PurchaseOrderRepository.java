package com.inventory.inventoryservice.repository;

import com.inventory.inventoryservice.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    List<PurchaseOrder> findAllByOrderByOrderDateDesc();

    List<PurchaseOrder> findBySupplierId(Long supplierId);

    List<PurchaseOrder> findByProductId(Long productId);

    List<PurchaseOrder> findByStatusIgnoreCase(String status);

    long countByStatusIgnoreCase(String status);
}
