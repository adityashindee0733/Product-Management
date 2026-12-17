package com.product.product_management;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import com.product.product_management.config.DataInitializer;
import com.product.product_management.entity.Product;
import com.product.product_management.entity.User;
import com.product.product_management.repository.CategoryRepository;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.ProductRepository;
import com.product.product_management.repository.RoleRepository;
import com.product.product_management.repository.UserRepository;

@SpringBootTest
@ActiveProfiles("test")
class ProductManagementApplicationTests {

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private DataInitializer dataInitializer;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void contextLoadsAndSeedsDefaultDataIdempotently() {
        assertTrue(roleRepository.existsByName("USER"));
        assertTrue(roleRepository.existsByName("ADMIN"));
        assertTrue(roleRepository.existsByName("SUPER_ADMIN"));

        User sampleUser = userRepository.findByEmail("user@example.com").orElseThrow();
        assertEquals("USER", sampleUser.getRole().getName());
        assertNotEquals("User@1234", sampleUser.getPassword());
        assertTrue(passwordEncoder.matches("User@1234", sampleUser.getPassword()));

        User sampleAdmin = userRepository.findByEmail("admin@example.com").orElseThrow();
        assertEquals("ADMIN", sampleAdmin.getRole().getName());

        User sampleSuperAdmin = userRepository.findByEmail("superadmin@example.com").orElseThrow();
        assertEquals("SUPER_ADMIN", sampleSuperAdmin.getRole().getName());

        assertTrue(categoryRepository.existsByName("Electronics"));
        assertTrue(categoryRepository.existsByName("Clothing"));
        assertTrue(categoryRepository.existsByName("Books"));

        Product headphones = productRepository.findByNameIgnoreCase("Wireless Headphones").orElseThrow();
        assertEquals(25, inventoryRepository.findByProductId(headphones.getId()).orElseThrow().getQuantity());
        assertTrue(productRepository.findByNameIgnoreCase("Mechanical Keyboard").isPresent());
        assertTrue(productRepository.findByNameIgnoreCase("Cotton Crewneck T-Shirt").isPresent());
        assertTrue(productRepository.findByNameIgnoreCase("Denim Jacket").isPresent());
        assertTrue(productRepository.findByNameIgnoreCase("Clean Code").isPresent());

        long categoriesBefore = categoryRepository.count();
        long productsBefore = productRepository.count();
        long inventoriesBefore = inventoryRepository.count();
        long usersBefore = userRepository.count();

        // Running DataInitializer again must not duplicate any records
        dataInitializer.run();

        assertEquals(categoriesBefore, categoryRepository.count());
        assertEquals(productsBefore, productRepository.count());
        assertEquals(inventoriesBefore, inventoryRepository.count());
        assertEquals(usersBefore, userRepository.count());
    }
}
