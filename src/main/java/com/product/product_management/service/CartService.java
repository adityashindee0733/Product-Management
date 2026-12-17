package com.product.product_management.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.CartRequest;
import com.product.product_management.dto.response.CartItemResponse;
import com.product.product_management.dto.response.CartResponse;
import com.product.product_management.entity.Cart;
import com.product.product_management.entity.CartItem;
import com.product.product_management.entity.User;
import com.product.product_management.exception.DuplicateResourceException;
import com.product.product_management.exception.ForbiddenOperationException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.CartItemRepository;
import com.product.product_management.repository.CartRepository;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final CurrentUserService currentUserService;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            CurrentUserService currentUserService) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.currentUserService = currentUserService;
    }

    public List<CartResponse> getAllCarts() {
        User currentUser = currentUserService.getCurrentUser();
        return cartRepository.findByUserId(currentUser.getId())
                .map(cart -> List.of(convertToResponse(cart)))
                .orElseGet(List::of);
    }

    @Transactional
    public CartResponse getMyCart() {
        User currentUser = currentUserService.getCurrentUser();
        Cart cart = getOrCreateCartForUser(currentUser);
        return convertToResponse(cart);
    }

    public CartResponse getCartById(Long id) {
        Cart cart = getOwnedCart(id);
        return convertToResponse(cart);
    }

    @Transactional
    public CartResponse addCart(CartRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        if (request.getUserId() != null && !request.getUserId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You can only create a cart for yourself");
        }
        if (cartRepository.existsByUserId(currentUser.getId())) {
            throw new DuplicateResourceException("A cart already exists for this user");
        }

        Cart cart = new Cart();
        cart.setUser(currentUser);

        Cart savedCart = cartRepository.save(cart);
        return convertToResponse(savedCart);
    }

    @Transactional
    public CartResponse updateCart(Long id, CartRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        if (request.getUserId() != null && !request.getUserId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You cannot reassign a cart to another user");
        }
        Cart cart = getOwnedCart(id);
        return convertToResponse(cart);
    }

    @Transactional
    public void clearMyCart() {
        User currentUser = currentUserService.getCurrentUser();
        cartRepository.findByUserId(currentUser.getId())
                .ifPresent(cart -> cartItemRepository.deleteByCartId(cart.getId()));
    }

    @Transactional
    public void deleteCart(Long id) {
        Cart cart = getOwnedCart(id);
        cartItemRepository.deleteByCartId(cart.getId());
        cartRepository.delete(cart);
    }

    public Cart getOrCreateCartForUser(User user) {
        return cartRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    Cart cart = new Cart();
                    cart.setUser(user);
                    return cartRepository.save(cart);
                });
    }

    private Cart getOwnedCart(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Cart cart = cartRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found with id: " + id));
        if (!cart.getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You do not have permission to access this cart");
        }
        return cart;
    }

    public CartResponse convertToResponse(Cart cart) {
        List<CartItemResponse> items = cartItemRepository.findByCartId(cart.getId()).stream()
                .map(this::convertItemToResponse)
                .collect(Collectors.toList());

        BigDecimal totalAmount = items.stream()
                .map(CartItemResponse::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        CartResponse response = new CartResponse();
        response.setId(cart.getId());
        response.setUserId(cart.getUser().getId());
        response.setItems(items);
        response.setTotalAmount(totalAmount);
        return response;
    }

    private CartItemResponse convertItemToResponse(CartItem item) {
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
