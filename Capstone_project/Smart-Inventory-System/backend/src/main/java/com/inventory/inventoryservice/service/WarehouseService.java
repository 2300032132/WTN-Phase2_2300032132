package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.Warehouse;
import com.inventory.inventoryservice.exception.DuplicateResourceException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.WarehouseRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WarehouseService {

    private final WarehouseRepository repository;

    public WarehouseService(WarehouseRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Warehouse addWarehouse(Warehouse warehouse) {
        String name = warehouse.getName().trim();
        String location = warehouse.getLocation().trim();
        if (repository.existsByNameIgnoreCaseAndLocationIgnoreCase(name, location)) {
            throw new DuplicateResourceException("Warehouse '" + name + "' already exists at " + location);
        }
        warehouse.setName(name);
        warehouse.setLocation(location);
        return repository.save(warehouse);
    }

    public List<Warehouse> getAllWarehouses() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    public Warehouse getWarehouseById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found: " + id));
    }

    @Transactional
    public Warehouse updateWarehouse(Long id, Warehouse updatedWarehouse) {
        Warehouse existing = getWarehouseById(id);
        String name = updatedWarehouse.getName().trim();
        String location = updatedWarehouse.getLocation().trim();

        boolean changedIdentity = !existing.getName().equalsIgnoreCase(name)
                || !existing.getLocation().equalsIgnoreCase(location);
        if (changedIdentity && repository.existsByNameIgnoreCaseAndLocationIgnoreCase(name, location)) {
            throw new DuplicateResourceException("Warehouse '" + name + "' already exists at " + location);
        }

        existing.setName(name);
        existing.setLocation(location);
        existing.setManagerName(updatedWarehouse.getManagerName());
        existing.setContactNumber(updatedWarehouse.getContactNumber());
        existing.setCapacity(updatedWarehouse.getCapacity());
        existing.setActive(updatedWarehouse.isActive());

        return repository.save(existing);
    }

    @Transactional
    public void deleteWarehouse(Long id) {
        Warehouse warehouse = getWarehouseById(id);
        repository.delete(warehouse);
    }

    public List<Warehouse> searchByName(String name) {
        return repository.findByNameContainingIgnoreCase(name != null ? name.trim() : "");
    }

    public List<Warehouse> searchByLocation(String location) {
        return repository.findByLocationContainingIgnoreCase(location != null ? location.trim() : "");
    }
}
