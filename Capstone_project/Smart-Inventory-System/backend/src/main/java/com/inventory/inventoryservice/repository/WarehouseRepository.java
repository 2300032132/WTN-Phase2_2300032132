package com.inventory.inventoryservice.repository;

import com.inventory.inventoryservice.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {

    List<Warehouse> findByNameContainingIgnoreCase(String name);

    List<Warehouse> findByLocationContainingIgnoreCase(String location);

    boolean existsByNameIgnoreCaseAndLocationIgnoreCase(String name, String location);
}
