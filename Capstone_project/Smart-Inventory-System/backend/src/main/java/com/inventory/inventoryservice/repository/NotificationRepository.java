package com.inventory.inventoryservice.repository;

import com.inventory.inventoryservice.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findAllByOrderByCreatedAtDesc();
    List<Notification> findByResolvedOrderByCreatedAtDesc(boolean resolved);
    List<Notification> findByProductIdAndResolvedFalseAndTypeIn(Long productId, List<String> types);
    Optional<Notification> findFirstByProductIdAndResolvedFalseAndTypeIn(Long productId, List<String> types);
    long countByIsReadFalse();
    long countByResolvedFalseAndTypeIn(List<String> types);
    List<Notification> findTop10ByOrderByCreatedAtDesc();
}
