package com.product.product_management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.product.product_management.entity.Cart;

public interface CartRepository extends JpaRepository<Cart, Long> {

    Optional<Cart> findByUserId(Long userId);

    boolean existsByUserId(Long userId);
}
