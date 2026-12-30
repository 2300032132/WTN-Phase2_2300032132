package com.inventory.inventoryservice.repository;

import com.inventory.inventoryservice.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByNameContainingIgnoreCase(String name);

    List<Product> findByCategoryIgnoreCase(String category);

    boolean existsBySku(String sku);

    boolean existsBySkuIgnoreCase(String sku);

    Optional<Product> findBySkuIgnoreCase(String sku);

    @Query("SELECT p FROM Product p WHERE p.quantity <= p.minStockLevel ORDER BY p.quantity ASC")
    List<Product> findLowStockProducts();

    @Query("""
        SELECT p FROM Product p
        WHERE (:search IS NULL OR :search = ''
               OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:category IS NULL OR :category = ''
               OR LOWER(p.category) = LOWER(:category))
        """)
    Page<Product> searchPaged(
            @Param("search") String search,
            @Param("category") String category,
            Pageable pageable);

    @Query("SELECT COUNT(p) FROM Product p WHERE p.quantity = 0")
    long countOutOfStock();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.quantity <= p.minStockLevel")
    long countLowStock();
}
