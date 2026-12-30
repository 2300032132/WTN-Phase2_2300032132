package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.dto.PageResponse;
import com.inventory.inventoryservice.entity.Category;
import com.inventory.inventoryservice.entity.Product;
import com.inventory.inventoryservice.event.StockReplenishedEvent;
import com.inventory.inventoryservice.event.StockThresholdAlertEvent;
import com.inventory.inventoryservice.exception.DuplicateResourceException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.CategoryRepository;
import com.inventory.inventoryservice.repository.ProductRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "name", "sku", "price", "quantity", "minStockLevel", "category", "createdAt"
    );

    private final ProductRepository repository;
    private final CategoryRepository categoryRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ProductService(
            ProductRepository repository,
            CategoryRepository categoryRepository,
            ApplicationEventPublisher eventPublisher) {
        this.repository = repository;
        this.categoryRepository = categoryRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Product addProduct(Product product) {
        String sku = product.getSku().trim();
        if (repository.existsBySkuIgnoreCase(sku)) {
            throw new DuplicateResourceException("Product SKU already exists: " + sku);
        }
        product.setSku(sku);
        product.setName(product.getName().trim());
        linkCategory(product);

        Product saved = repository.save(product);
        if (saved.getQuantity() <= saved.getMinStockLevel()) {
            eventPublisher.publishEvent(new StockThresholdAlertEvent(
                    saved.getId(), saved.getName(), saved.getSku(),
                    saved.getQuantity(), saved.getMinStockLevel()));
        }
        return saved;
    }

    public List<Product> getAllProducts() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    public PageResponse<Product> getProductsPaged(
            int page, int size, String sortBy, String sortDir, String search, String category) {
        String safeSort = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSort));

        String cleanSearch = search != null ? search.trim() : null;
        String cleanCategory = category != null && !category.equalsIgnoreCase("ALL") ? category.trim() : null;

        Page<Product> result = repository.searchPaged(cleanSearch, cleanCategory, pageable);
        return PageResponse.from(result);
    }

    public Product getProductById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    @Transactional
    public Product updateProduct(Long id, Product updatedProduct) {
        Product existing = getProductById(id);
        int previousQty = existing.getQuantity();
        String newSku = updatedProduct.getSku().trim();

        if (!existing.getSku().equalsIgnoreCase(newSku) && repository.existsBySkuIgnoreCase(newSku)) {
            throw new DuplicateResourceException("Product SKU already exists: " + newSku);
        }

        existing.setName(updatedProduct.getName().trim());
        existing.setSku(newSku);
        existing.setDescription(updatedProduct.getDescription());
        existing.setPrice(updatedProduct.getPrice());
        existing.setQuantity(updatedProduct.getQuantity());
        existing.setMinStockLevel(updatedProduct.getMinStockLevel());
        existing.setCategory(updatedProduct.getCategory());
        existing.setDefaultWarehouseId(updatedProduct.getDefaultWarehouseId());
        linkCategory(existing);

        Product saved = repository.save(existing);
        if (saved.getQuantity() <= saved.getMinStockLevel()) {
            eventPublisher.publishEvent(new StockThresholdAlertEvent(
                    saved.getId(), saved.getName(), saved.getSku(),
                    saved.getQuantity(), saved.getMinStockLevel()));
        } else if (previousQty <= saved.getMinStockLevel() || saved.getQuantity() > saved.getMinStockLevel()) {
            eventPublisher.publishEvent(new StockReplenishedEvent(
                    saved.getId(), saved.getName(), saved.getSku(),
                    saved.getQuantity(), saved.getMinStockLevel()));
        }
        return saved;
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = getProductById(id);
        repository.delete(product);
    }

    public List<Product> searchProducts(String name) {
        return repository.findByNameContainingIgnoreCase(name != null ? name.trim() : "");
    }

    public List<Product> getProductsByCategory(String category) {
        return repository.findByCategoryIgnoreCase(category != null ? category.trim() : "");
    }

    public List<Product> getLowStockProducts() {
        return repository.findLowStockProducts();
    }

    private void linkCategory(Product product) {
        if (product.getCategory() != null && !product.getCategory().isBlank()) {
            String catName = product.getCategory().trim();
            product.setCategory(catName);
            Category cat = categoryRepository.findByNameIgnoreCase(catName)
                    .orElseGet(() -> categoryRepository.save(new Category(catName, catName + " products")));
            product.setCategoryEntity(cat);
        } else {
            product.setCategoryEntity(null);
        }
    }
}
