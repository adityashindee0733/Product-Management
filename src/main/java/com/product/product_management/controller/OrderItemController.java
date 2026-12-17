package com.product.product_management.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.product.product_management.dto.response.OrderItemResponse;
import com.product.product_management.service.OrderItemService;

@RestController
@RequestMapping("/api/order-items")
public class OrderItemController {

    private final OrderItemService orderItemService;

    public OrderItemController(OrderItemService orderItemService) {
        this.orderItemService = orderItemService;
    }

    @GetMapping
    public List<OrderItemResponse> getAllOrderItems() {
        return orderItemService.getAllOrderItems();
    }

    @GetMapping("/order/{orderId}")
    public List<OrderItemResponse> getOrderItemsByOrderId(@PathVariable Long orderId) {
        return orderItemService.getOrderItemsByOrderId(orderId);
    }

    @GetMapping("/{id}")
    public OrderItemResponse getOrderItemById(@PathVariable Long id) {
        return orderItemService.getOrderItemById(id);
    }
}
