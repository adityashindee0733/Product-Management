package com.product.product_management.config;

import java.math.BigDecimal;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.entity.Category;
import com.product.product_management.entity.Inventory;
import com.product.product_management.entity.Product;
import com.product.product_management.entity.Role;
import com.product.product_management.entity.User;
import com.product.product_management.repository.CategoryRepository;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.ProductRepository;
import com.product.product_management.repository.RoleRepository;
import com.product.product_management.repository.UserRepository;

/**
 * Idempotently seeds default roles, sample accounts, categories, products, and inventory on startup.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            RoleRepository roleRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            ProductRepository productRepository,
            InventoryRepository inventoryRepository,
            PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Role userRole = ensureRole("USER");
        Role adminRole = ensureRole("ADMIN");
        Role superAdminRole = ensureRole("SUPER_ADMIN");

        ensureUser("Sample User", "user@example.com", "User@1234", userRole);
        ensureUser("Sample Admin", "admin@example.com", "Admin@1234", adminRole);
        ensureUser("Sample Super Admin", "superadmin@example.com", "SuperAdmin@1234", superAdminRole);

        Category electronics = ensureCategory("Electronics", "Electronic devices, gadgets, and accessories");
        Category clothing = ensureCategory("Clothing", "Apparel, outerwear, and everyday fashion");
        Category books = ensureCategory("Books", "Technical books, fiction, and literature");

        ensureProductWithInventory(
                "Wireless Headphones",
                "Noise-cancelling Bluetooth over-ear headphones",
                new BigDecimal("149.99"),
                electronics,
                25);
        ensureProductWithInventory(
                "Mechanical Keyboard",
                "Compact RGB mechanical keyboard with tactile switches",
                new BigDecimal("89.99"),
                electronics,
                40);
        ensureProductWithInventory(
                "Cotton Crewneck T-Shirt",
                "100% combed cotton everyday t-shirt",
                new BigDecimal("24.99"),
                clothing,
                60);
        ensureProductWithInventory(
                "Denim Jacket",
                "Classic medium-wash button-front denim jacket",
                new BigDecimal("79.99"),
                clothing,
                20);
        ensureProductWithInventory(
                "Clean Code",
                "A Handbook of Agile Software Craftsmanship",
                new BigDecimal("39.99"),
                books,
                35);
    }

    private Role ensureRole(String roleName) {
        return roleRepository.findByName(roleName)
                .orElseGet(() -> roleRepository.save(new Role(roleName)));
    }

    private void ensureUser(String name, String email, String rawPassword, Role role) {
        if (userRepository.existsByEmail(email)) {
            return;
        }
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        userRepository.save(user);
    }

    private Category ensureCategory(String name, String description) {
        return categoryRepository.findByName(name)
                .orElseGet(() -> {
                    Category category = new Category();
                    category.setName(name);
                    category.setDescription(description);
                    return categoryRepository.save(category);
                });
    }

    private void ensureProductWithInventory(
            String name,
            String description,
            BigDecimal price,
            Category category,
            int quantity) {
        Product product = productRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> {
                    Product created = new Product();
                    created.setName(name);
                    created.setDescription(description);
                    created.setPrice(price);
                    created.setEnabled(true);
                    created.setCategory(category);
                    return productRepository.save(created);
                });

        if (!inventoryRepository.existsByProductId(product.getId())) {
            Inventory inventory = new Inventory();
            inventory.setProduct(product);
            inventory.setQuantity(quantity);
            inventoryRepository.save(inventory);
        }
    }
}
