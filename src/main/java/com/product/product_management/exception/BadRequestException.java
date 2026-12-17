package com.product.product_management.exception;

/**
 * Exception thrown when a client request violates business rules or contains invalid state.
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
