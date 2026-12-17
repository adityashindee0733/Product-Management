package com.product.product_management.dto.request;

import jakarta.validation.constraints.NotNull;

/**
 * Request payload for enabling or disabling a product.
 */
public class ProductStatusRequest {

    @NotNull(message = "Enabled status is required")
    private Boolean enabled;

    public ProductStatusRequest() {
    }

    public Boolean getEnabled() {
        return enabled;
    }

    public void setEnabled(Boolean enabled) {
        this.enabled = enabled;
    }
}
