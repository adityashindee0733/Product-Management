package com.product.product_management.exception;

/**
 * Exception thrown when authentication fails or credentials are missing/invalid.
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
