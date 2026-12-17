package com.product.product_management.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.product.product_management.dto.request.CartRequest;
import com.product.product_management.dto.response.CartResponse;
import com.product.product_management.service.CartService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/carts")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping("/my")
    public CartResponse getMyCart() {
        return cartService.getMyCart();
    }

    @GetMapping
    public List<CartResponse> getAllCarts() {
        return cartService.getAllCarts();
    }

    @GetMapping("/{id}")
    public CartResponse getCartById(@PathVariable Long id) {
        return cartService.getCartById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CartResponse addCart(@Valid @RequestBody(required = false) CartRequest request) {
        return cartService.addCart(request == null ? new CartRequest() : request);
    }

    @PutMapping("/{id}")
    public CartResponse updateCart(
            @PathVariable Long id,
            @Valid @RequestBody CartRequest request) {
        return cartService.updateCart(id, request);
    }

    @DeleteMapping("/my/clear")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearMyCart() {
        cartService.clearMyCart();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCart(@PathVariable Long id) {
        cartService.deleteCart(id);
    }
}
