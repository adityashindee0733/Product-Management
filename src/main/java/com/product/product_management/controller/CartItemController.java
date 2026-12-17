package com.product.product_management.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.product.product_management.dto.request.CartItemRequest;
import com.product.product_management.dto.request.UpdateCartItemRequest;
import com.product.product_management.dto.response.CartItemResponse;
import com.product.product_management.service.CartItemService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/cart-items")
public class CartItemController {

    private final CartItemService cartItemService;

    public CartItemController(CartItemService cartItemService) {
        this.cartItemService = cartItemService;
    }

    @GetMapping
    public List<CartItemResponse> getAllCartItems() {
        return cartItemService.getAllCartItems();
    }

    @GetMapping("/{id}")
    public CartItemResponse getCartItemById(@PathVariable Long id) {
        return cartItemService.getCartItemById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartItemResponse addCartItem(@Valid @RequestBody CartItemRequest request) {
        return cartItemService.addCartItem(request);
    }

    @PutMapping("/{id}")
    public CartItemResponse updateCartItem(
            @PathVariable Long id,
            @Valid @RequestBody CartItemRequest request) {
        return cartItemService.updateCartItem(id, request);
    }

    @PatchMapping("/{id}")
    public CartItemResponse updateCartItemQuantity(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCartItemRequest request) {
        return cartItemService.updateCartItemQuantity(id, request.getQuantity());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCartItem(@PathVariable Long id) {
        cartItemService.deleteCartItem(id);
    }
}
