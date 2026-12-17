package com.product.product_management.service;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.CartItemRequest;
import com.product.product_management.dto.response.CartItemResponse;
import com.product.product_management.entity.Cart;
import com.product.product_management.entity.CartItem;
import com.product.product_management.entity.Inventory;
import com.product.product_management.entity.Product;
import com.product.product_management.entity.User;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.ForbiddenOperationException;
import com.product.product_management.exception.InsufficientStockException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.CartItemRepository;
import com.product.product_management.repository.CartRepository;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.ProductRepository;

@Service
public class CartItemService {

    private final CartItemRepository cartItemRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final CartService cartService;
    private final CurrentUserService currentUserService;

    public CartItemService(
            CartItemRepository cartItemRepository,
            CartRepository cartRepository,
            ProductRepository productRepository,
            InventoryRepository inventoryRepository,
            CartService cartService,
            CurrentUserService currentUserService) {
        this.cartItemRepository = cartItemRepository;
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.inventoryRepository = inventoryRepository;
        this.cartService = cartService;
        this.currentUserService = currentUserService;
    }

    public List<CartItemResponse> getAllCartItems() {
        User currentUser = currentUserService.getCurrentUser();
        return cartRepository.findByUserId(currentUser.getId())
                .map(cart -> cartItemRepository.findByCartId(cart.getId()).stream()
                        .map(this::convertToResponse)
                        .collect(Collectors.toList()))
                .orElseGet(Collections::emptyList);
    }

    public CartItemResponse getCartItemById(Long id) {
        CartItem item = getOwnedCartItem(id);
        return convertToResponse(item);
    }

    @Transactional
    public CartItemResponse addCartItem(CartItemRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        Cart cart = resolveOwnedCart(request.getCartId(), currentUser);

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));
        if (!product.isEnabled()) {
            throw new BadRequestException("Product '" + product.getName() + "' is currently disabled");
        }

        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId())
                .orElseGet(() -> {
                    CartItem created = new CartItem();
                    created.setCart(cart);
                    created.setProduct(product);
                    created.setQuantity(0);
                    return created;
                });

        int newQuantity = item.getQuantity() + request.getQuantity();
        validateAvailableStock(product, newQuantity);

        item.setQuantity(newQuantity);
        CartItem savedItem = cartItemRepository.save(item);
        return convertToResponse(savedItem);
    }

    @Transactional
    public CartItemResponse updateCartItem(Long id, CartItemRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        CartItem item = getOwnedCartItem(id);

        if (request.getCartId() != null && !request.getCartId().equals(item.getCart().getId())) {
            resolveOwnedCart(request.getCartId(), currentUser);
            throw new BadRequestException("Cannot move a cart item to a different cart");
        }

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));
        if (!product.isEnabled()) {
            throw new BadRequestException("Product '" + product.getName() + "' is currently disabled");
        }

        if (!item.getProduct().getId().equals(product.getId())
                && cartItemRepository.findByCartIdAndProductId(item.getCart().getId(), product.getId()).isPresent()) {
            throw new BadRequestException("Product is already in the cart; update that cart item instead");
        }

        validateAvailableStock(product, request.getQuantity());

        item.setProduct(product);
        item.setQuantity(request.getQuantity());

        CartItem updatedItem = cartItemRepository.save(item);
        return convertToResponse(updatedItem);
    }

    @Transactional
    public CartItemResponse updateCartItemQuantity(Long id, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new BadRequestException("Quantity must be greater than zero");
        }

        CartItem item = getOwnedCartItem(id);
        Product product = item.getProduct();
        if (!product.isEnabled()) {
            throw new BadRequestException("Product '" + product.getName() + "' is currently disabled");
        }

        validateAvailableStock(product, quantity);
        item.setQuantity(quantity);

        CartItem updatedItem = cartItemRepository.save(item);
        return convertToResponse(updatedItem);
    }

    @Transactional
    public void deleteCartItem(Long id) {
        CartItem item = getOwnedCartItem(id);
        cartItemRepository.delete(item);
    }

    private Cart resolveOwnedCart(Long requestedCartId, User currentUser) {
        if (requestedCartId == null) {
            return cartService.getOrCreateCartForUser(currentUser);
        }
        Cart cart = cartRepository.findById(requestedCartId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found with id: " + requestedCartId));
        if (!cart.getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You do not have permission to modify this cart");
        }
        return cart;
    }

    private CartItem getOwnedCartItem(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        CartItem item = cartItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found with id: " + id));
        if (!item.getCart().getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You do not have permission to access this cart item");
        }
        return item;
    }

    private void validateAvailableStock(Product product, int requestedQuantity) {
        int available = inventoryRepository.findByProductId(product.getId())
                .map(Inventory::getQuantity)
                .orElse(0);
        if (requestedQuantity > available) {
            throw new InsufficientStockException(
                    "Insufficient stock for product '" + product.getName()
                    + "'. Available: " + available + ", Requested: " + requestedQuantity);
        }
    }

    private CartItemResponse convertToResponse(CartItem item) {
        CartItemResponse response = new CartItemResponse();
        response.setId(item.getId());
        response.setProductId(item.getProduct().getId());
        response.setProductName(item.getProduct().getName());
        response.setQuantity(item.getQuantity());
        response.setPrice(item.getProduct().getPrice());
        response.setSubtotal(item.getProduct().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        return response;
    }
}
