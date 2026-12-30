package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.entity.Supplier;
import com.inventory.inventoryservice.exception.DuplicateResourceException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.SupplierRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository repository;

    public SupplierService(SupplierRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Supplier addSupplier(Supplier supplier) {
        supplier.setName(supplier.getName().trim());
        if (supplier.getEmail() != null && !supplier.getEmail().isBlank()) {
            String email = supplier.getEmail().trim().toLowerCase();
            if (repository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("Supplier email already exists: " + email);
            }
            supplier.setEmail(email);
        } else {
            supplier.setEmail(null);
        }
        return repository.save(supplier);
    }

    public List<Supplier> getAllSuppliers() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    public Supplier getSupplierById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found: " + id));
    }

    @Transactional
    public Supplier updateSupplier(Long id, Supplier updatedSupplier) {
        Supplier existing = getSupplierById(id);

        if (updatedSupplier.getEmail() != null && !updatedSupplier.getEmail().isBlank()) {
            String newEmail = updatedSupplier.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(existing.getEmail()) && repository.existsByEmailIgnoreCase(newEmail)) {
                throw new DuplicateResourceException("Supplier email already exists: " + newEmail);
            }
            existing.setEmail(newEmail);
        } else {
            existing.setEmail(null);
        }

        existing.setName(updatedSupplier.getName().trim());
        existing.setContactPerson(updatedSupplier.getContactPerson());
        existing.setPhone(updatedSupplier.getPhone());
        existing.setAddress(updatedSupplier.getAddress());
        existing.setNotes(updatedSupplier.getNotes());

        return repository.save(existing);
    }

    @Transactional
    public void deleteSupplier(Long id) {
        Supplier supplier = getSupplierById(id);
        repository.delete(supplier);
    }

    public List<Supplier> searchSuppliers(String name) {
        return repository.findByNameContainingIgnoreCase(name != null ? name.trim() : "");
    }
}
