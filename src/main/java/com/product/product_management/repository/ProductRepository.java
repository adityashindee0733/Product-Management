package com.product.product_management.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.product.product_management.entity.Product;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByEnabledTrue();

    Optional<Product> findByIdAndEnabledTrue(Long id);

    List<Product> findByCategoryId(Long categoryId);

    List<Product> findByCategoryIdAndEnabledTrue(Long categoryId);

    boolean existsByCategoryId(Long categoryId);

    Optional<Product> findByNameIgnoreCase(String name);
}
