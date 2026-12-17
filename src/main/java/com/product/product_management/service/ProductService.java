package com.product.product_management.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.ProductRequest;
import com.product.product_management.dto.response.ProductResponse;
import com.product.product_management.entity.Category;
import com.product.product_management.entity.Inventory;
import com.product.product_management.entity.Product;
import com.product.product_management.entity.User;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.CartItemRepository;
import com.product.product_management.repository.CategoryRepository;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.OrderItemRepository;
import com.product.product_management.repository.ProductRepository;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final InventoryRepository inventoryRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderItemRepository orderItemRepository;
    private final CurrentUserService currentUserService;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            InventoryRepository inventoryRepository,
            CartItemRepository cartItemRepository,
            OrderItemRepository orderItemRepository,
            CurrentUserService currentUserService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.inventoryRepository = inventoryRepository;
        this.cartItemRepository = cartItemRepository;
        this.orderItemRepository = orderItemRepository;
        this.currentUserService = currentUserService;
    }

    public List<ProductResponse> getAllProducts() {
        List<Product> products = isCurrentUserAdmin()
                ? productRepository.findAll()
                : productRepository.findByEnabledTrue();

        return products.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<ProductResponse> getProductsByCategory(Long categoryId) {
        if (!categoryRepository.existsById(categoryId)) {
            throw new ResourceNotFoundException("Category not found with id: " + categoryId);
        }

        List<Product> products = isCurrentUserAdmin()
                ? productRepository.findByCategoryId(categoryId)
                : productRepository.findByCategoryIdAndEnabledTrue(categoryId);

        return products.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public ProductResponse getProductById(Long id) {
        Product product = isCurrentUserAdmin()
                ? productRepository.findById(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id))
                : productRepository.findByIdAndEnabledTrue(id)
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        return convertToResponse(product);
    }

    @Transactional
    public ProductResponse addProduct(ProductRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));

        Product product = new Product();
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setEnabled(request.getEnabled() == null || request.getEnabled());
        product.setCategory(category);

        Product savedProduct = productRepository.save(product);

        Inventory inventory = new Inventory();
        inventory.setProduct(savedProduct);
        inventory.setQuantity(request.getQuantity());
        inventoryRepository.save(inventory);

        return convertToResponse(savedProduct, inventory.getQuantity());
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));

        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setCategory(category);
        if (request.getEnabled() != null) {
            product.setEnabled(request.getEnabled());
        }

        Product updatedProduct = productRepository.save(product);

        Inventory inventory = inventoryRepository.findByProductId(id)
                .orElseGet(() -> {
                    Inventory created = new Inventory();
                    created.setProduct(updatedProduct);
                    return created;
                });
        inventory.setQuantity(request.getQuantity());
        inventoryRepository.save(inventory);

        return convertToResponse(updatedProduct, inventory.getQuantity());
    }

    @Transactional
    public ProductResponse updateProductStatus(Long id, boolean enabled) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        product.setEnabled(enabled);
        Product updatedProduct = productRepository.save(product);
        return convertToResponse(updatedProduct);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        if (orderItemRepository.existsByProductId(id)) {
            throw new BadRequestException("Cannot delete product with existing orders; disable it instead");
        }

        cartItemRepository.deleteByProductId(id);
        inventoryRepository.findByProductId(id).ifPresent(inventoryRepository::delete);
        productRepository.delete(product);
    }

    private boolean isCurrentUserAdmin() {
        User currentUser = currentUserService.getCurrentUserOptional().orElse(null);
        return currentUserService.isAdminOrSuperAdmin(currentUser);
    }

    private ProductResponse convertToResponse(Product product) {
        Integer qty = inventoryRepository.findByProductId(product.getId())
                .map(Inventory::getQuantity)
                .orElse(0);
        return convertToResponse(product, qty);
    }

    private ProductResponse convertToResponse(Product product, Integer quantity) {
        ProductResponse response = new ProductResponse();
        response.setId(product.getId());
        response.setName(product.getName());
        response.setDescription(product.getDescription());
        response.setPrice(product.getPrice());
        response.setEnabled(product.isEnabled());
        if (product.getCategory() != null) {
            response.setCategoryId(product.getCategory().getId());
            response.setCategoryName(product.getCategory().getName());
        }
        response.setQuantity(quantity);
        return response;
    }
}
