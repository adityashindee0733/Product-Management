package com.product.product_management.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Request payload for updating an order's lifecycle status.
 */
public class OrderStatusRequest {

    @NotBlank(message = "Order status is required")
    @Pattern(
        regexp = "PLACED|CONFIRMED|SHIPPED|DELIVERED|CANCELLED",
        message = "Status must be PLACED, CONFIRMED, SHIPPED, DELIVERED, or CANCELLED"
    )
    private String status;

    public OrderStatusRequest() {
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
