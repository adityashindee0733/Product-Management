package com.product.product_management.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.OrderRequest;
import com.product.product_management.dto.response.OrderItemResponse;
import com.product.product_management.dto.response.OrderResponse;
import com.product.product_management.entity.Address;
import com.product.product_management.entity.Cart;
import com.product.product_management.entity.CartItem;
import com.product.product_management.entity.Inventory;
import com.product.product_management.entity.Order;
import com.product.product_management.entity.OrderItem;
import com.product.product_management.entity.OrderStatus;
import com.product.product_management.entity.Product;
import com.product.product_management.entity.User;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.ForbiddenOperationException;
import com.product.product_management.exception.InsufficientStockException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.AddressRepository;
import com.product.product_management.repository.CartItemRepository;
import com.product.product_management.repository.CartRepository;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.OrderItemRepository;
import com.product.product_management.repository.OrderRepository;

/**
 * Service handling transactional checkout, stock validation, inventory deduction, and order lifecycle.
 */
@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final AddressRepository addressRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final InventoryRepository inventoryRepository;
    private final CurrentUserService currentUserService;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            AddressRepository addressRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            InventoryRepository inventoryRepository,
            CurrentUserService currentUserService) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.addressRepository = addressRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.currentUserService = currentUserService;
    }

    public List<OrderResponse> getAllOrders() {
        User currentUser = currentUserService.getCurrentUser();
        List<Order> orders = currentUserService.isAdminOrSuperAdmin(currentUser)
                ? orderRepository.findAllByOrderByOrderDateDesc()
                : orderRepository.findByUserIdOrderByOrderDateDesc(currentUser.getId());

        return orders.stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<OrderResponse> getMyOrders() {
        User currentUser = currentUserService.getCurrentUser();
        return orderRepository.findByUserIdOrderByOrderDateDesc(currentUser.getId()).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public OrderResponse getOrderById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        if (!order.getUser().getId().equals(currentUser.getId())
                && !currentUserService.isAdminOrSuperAdmin(currentUser)) {
            throw new ForbiddenOperationException("You do not have permission to access this order");
        }
        return convertToResponse(order);
    }

    /**
     * Places an order atomically from the authenticated user's cart:
     * validates address ownership, verifies product availability and stock with pessimistic locks,
     * computes prices and total strictly on the server, persists order & items, deducts inventory, and clears the cart.
     */
    @Transactional
    public OrderResponse placeOrder(OrderRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        if (request.getUserId() != null && !request.getUserId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You can only place orders for your own account");
        }

        Address address = addressRepository.findById(request.getAddressId())
                .orElseThrow(() -> new ResourceNotFoundException("Address not found with id: " + request.getAddressId()));
        if (!address.getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You can only ship orders to your own address");
        }

        Cart cart = cartRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new BadRequestException("Cart is empty. Add products before checkout."));

        List<CartItem> cartItems = cartItemRepository.findByCartId(cart.getId());
        if (cartItems.isEmpty()) {
            throw new BadRequestException("Cart is empty. Add products before checkout.");
        }

        // Lock inventory rows in deterministic product ID order to prevent deadlocks and overselling.
        List<CartItem> sortedItems = cartItems.stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .collect(Collectors.toList());

        List<Inventory> lockedInventories = new ArrayList<>(sortedItems.size());
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (CartItem cartItem : sortedItems) {
            Product product = cartItem.getProduct();
            if (!product.isEnabled()) {
                throw new BadRequestException("Product '" + product.getName() + "' is disabled and cannot be ordered");
            }
            if (cartItem.getQuantity() <= 0) {
                throw new BadRequestException("Invalid quantity for product '" + product.getName() + "'");
            }

            Inventory inventory = inventoryRepository.findByProductIdForUpdate(product.getId())
                    .orElseThrow(() -> new InsufficientStockException(
                            "No inventory available for product '" + product.getName() + "'"));

            if (inventory.getQuantity() < cartItem.getQuantity()) {
                throw new InsufficientStockException(
                        "Insufficient stock for product '" + product.getName()
                        + "'. Available: " + inventory.getQuantity()
                        + ", Requested: " + cartItem.getQuantity());
            }

            lockedInventories.add(inventory);
            BigDecimal lineSubtotal = product.getPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            totalAmount = totalAmount.add(lineSubtotal);
        }

        Order order = new Order();
        order.setUser(currentUser);
        order.setAddress(address);
        order.setTotalAmount(totalAmount);
        order.setStatus(OrderStatus.PLACED.name());
        Order savedOrder = orderRepository.save(order);

        List<OrderItem> savedOrderItems = new ArrayList<>(sortedItems.size());
        for (int i = 0; i < sortedItems.size(); i++) {
            CartItem cartItem = sortedItems.get(i);
            Product product = cartItem.getProduct();
            Inventory inventory = lockedInventories.get(i);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(savedOrder);
            orderItem.setProduct(product);
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setPrice(product.getPrice());
            savedOrderItems.add(orderItemRepository.save(orderItem));

            inventory.setQuantity(inventory.getQuantity() - cartItem.getQuantity());
            inventoryRepository.save(inventory);
        }

        cartItemRepository.deleteByCartId(cart.getId());
        return convertToResponse(savedOrder, savedOrderItems);
    }

    @Transactional
    public OrderResponse cancelOrder(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        if (!order.getUser().getId().equals(currentUser.getId())
                && !currentUserService.isAdminOrSuperAdmin(currentUser)) {
            throw new ForbiddenOperationException("You do not have permission to cancel this order");
        }

        if (OrderStatus.CANCELLED.name().equals(order.getStatus())) {
            throw new BadRequestException("Order is already cancelled");
        }
        if (OrderStatus.SHIPPED.name().equals(order.getStatus())
                || OrderStatus.DELIVERED.name().equals(order.getStatus())) {
            throw new BadRequestException("Cannot cancel an order that has already been " + order.getStatus());
        }

        restoreInventoryForOrder(order.getId());
        order.setStatus(OrderStatus.CANCELLED.name());
        Order updated = orderRepository.save(order);
        return convertToResponse(updated);
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, String newStatus) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        OrderStatus targetStatus;
        try {
            targetStatus = OrderStatus.valueOf(newStatus.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid order status: " + newStatus);
        }

        if (OrderStatus.CANCELLED.name().equals(order.getStatus()) && targetStatus != OrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot change status of a cancelled order");
        }

        if (targetStatus == OrderStatus.CANCELLED && !OrderStatus.CANCELLED.name().equals(order.getStatus())) {
            restoreInventoryForOrder(order.getId());
        }

        order.setStatus(targetStatus.name());
        Order updated = orderRepository.save(order);
        return convertToResponse(updated);
    }

    @Transactional
    public void deleteOrder(Long id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
        List<OrderItem> items = orderItemRepository.findByOrderId(id);
        orderItemRepository.deleteAll(items);
        orderRepository.delete(order);
    }

    private void restoreInventoryForOrder(Long orderId) {
        List<OrderItem> items = orderItemRepository.findByOrderId(orderId).stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .collect(Collectors.toList());

        for (OrderItem item : items) {
            inventoryRepository.findByProductIdForUpdate(item.getProduct().getId())
                    .ifPresent(inventory -> {
                        inventory.setQuantity(inventory.getQuantity() + item.getQuantity());
                        inventoryRepository.save(inventory);
                    });
        }
    }

    private OrderResponse convertToResponse(Order order) {
        List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
        return convertToResponse(order, items);
    }

    private OrderResponse convertToResponse(Order order, List<OrderItem> items) {
        OrderResponse response = new OrderResponse();
        response.setId(order.getId());
        response.setUserId(order.getUser().getId());
        response.setAddressId(order.getAddress().getId());
        response.setTotalAmount(order.getTotalAmount());
        response.setStatus(order.getStatus());
        response.setOrderDate(order.getOrderDate());
        response.setItems(items.stream()
                .map(this::convertOrderItemToResponse)
                .collect(Collectors.toList()));
        return response;
    }

    private OrderItemResponse convertOrderItemToResponse(OrderItem item) {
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
