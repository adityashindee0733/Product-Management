package com.product.product_management.exception;

/**
 * Exception thrown when requested quantity exceeds available product inventory.
 */
public class InsufficientStockException extends RuntimeException {

    public InsufficientStockException(String message) {
        super(message);
    }
}
