package com.product.product_management.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.product.product_management.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    boolean existsByRoleId(Long roleId);
}
