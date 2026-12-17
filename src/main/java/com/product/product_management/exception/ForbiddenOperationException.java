package com.product.product_management.exception;

/**
 * Exception thrown when an authenticated user attempts an action outside their permissions or ownership.
 */
public class ForbiddenOperationException extends RuntimeException {

    public ForbiddenOperationException(String message) {
        super(message);
    }
}
