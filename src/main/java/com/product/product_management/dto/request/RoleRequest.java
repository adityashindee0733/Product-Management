
package com.product.product_management.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class RoleRequest {

    @NotBlank(message = "Role name is required")
    @Pattern(
        regexp = "USER|ADMIN|SUPER_ADMIN",
        message = "Role must be USER, ADMIN or SUPER_ADMIN"
    )
    private String name;

    public RoleRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
