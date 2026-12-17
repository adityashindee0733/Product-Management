package com.product.product_management.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import com.product.product_management.entity.OrderItem;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    List<OrderItem> findByOrderUserId(Long userId);

    boolean existsByProductId(Long productId);
}
