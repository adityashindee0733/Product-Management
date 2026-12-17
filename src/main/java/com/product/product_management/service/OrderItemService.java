package com.product.product_management.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.product.product_management.dto.response.OrderItemResponse;
import com.product.product_management.entity.Order;
import com.product.product_management.entity.OrderItem;
import com.product.product_management.entity.User;
import com.product.product_management.exception.ForbiddenOperationException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.OrderItemRepository;
import com.product.product_management.repository.OrderRepository;

/**
 * Read-only service for inspecting order line items with strict ownership and admin authorization.
 */
@Service
public class OrderItemService {

    private final OrderItemRepository orderItemRepository;
    private final OrderRepository orderRepository;
    private final CurrentUserService currentUserService;

    public OrderItemService(
            OrderItemRepository orderItemRepository,
            OrderRepository orderRepository,
            CurrentUserService currentUserService) {
        this.orderItemRepository = orderItemRepository;
        this.orderRepository = orderRepository;
        this.currentUserService = currentUserService;
    }

    public List<OrderItemResponse> getAllOrderItems() {
        User currentUser = currentUserService.getCurrentUser();
        List<OrderItem> items = currentUserService.isAdminOrSuperAdmin(currentUser)
                ? orderItemRepository.findAll()
                : orderItemRepository.findByOrderUserId(currentUser.getId());

        return items.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<OrderItemResponse> getOrderItemsByOrderId(Long orderId) {
        User currentUser = currentUserService.getCurrentUser();
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        if (!order.getUser().getId().equals(currentUser.getId())
                && !currentUserService.isAdminOrSuperAdmin(currentUser)) {
            throw new ForbiddenOperationException("You do not have permission to access items for this order");
        }

        return orderItemRepository.findByOrderId(orderId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public OrderItemResponse getOrderItemById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        OrderItem item = orderItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found with id: " + id));

        if (!item.getOrder().getUser().getId().equals(currentUser.getId())
                && !currentUserService.isAdminOrSuperAdmin(currentUser)) {
            throw new ForbiddenOperationException("You do not have permission to access this order item");
        }

        return convertToResponse(item);
    }

    private OrderItemResponse convertToResponse(OrderItem item) {
        OrderItemResponse response = new OrderItemResponse();
        response.setId(item.getId());
        response.setProductId(item.getProduct().getId());
        response.setProductName(item.getProduct().getName());
        response.setQuantity(item.getQuantity());
        response.setPrice(item.getPrice());
        response.setSubtotal(item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        return response;
    }
}
