package com.product.product_management.exception;

/**
 * Exception thrown when attempting to create a resource that violates uniqueness rules.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
