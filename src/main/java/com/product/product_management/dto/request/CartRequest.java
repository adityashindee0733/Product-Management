
package com.product.product_management.dto.request;

import jakarta.validation.constraints.Positive;

public class CartRequest {

    @Positive(message = "User ID must be positive")
    private Long userId;

    public CartRequest() {
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }
}
