package com.inventory.inventoryservice.repository;

import com.inventory.inventoryservice.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    List<StockMovement> findByProductId(Long productId);

    List<StockMovement> findByProductIdOrderByCreatedAtDesc(Long productId);

    List<StockMovement> findByMovementType(String movementType);

    List<StockMovement> findByMovementTypeIgnoreCaseOrderByCreatedAtDesc(String movementType);

    List<StockMovement> findAllByOrderByCreatedAtDesc();

    List<StockMovement> findTop10ByOrderByCreatedAtDesc();

    List<StockMovement> findByWarehouseIdOrderByCreatedAtDesc(Long warehouseId);

    @Query("SELECT COALESCE(SUM(m.quantity), 0) FROM StockMovement m WHERE UPPER(m.movementType) = UPPER(:type)")
    long sumQuantityByType(@Param("type") String type);

    @Query("SELECT m FROM StockMovement m WHERE m.createdAt >= :since ORDER BY m.createdAt ASC")
    List<StockMovement> findSince(@Param("since") LocalDateTime since);
}
