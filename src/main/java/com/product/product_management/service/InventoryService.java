package com.product.product_management.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.InventoryRequest;
import com.product.product_management.dto.response.InventoryResponse;
import com.product.product_management.entity.Inventory;
import com.product.product_management.entity.Product;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.DuplicateResourceException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.InventoryRepository;
import com.product.product_management.repository.ProductRepository;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;

    public InventoryService(
            InventoryRepository inventoryRepository,
            ProductRepository productRepository) {
        this.inventoryRepository = inventoryRepository;
        this.productRepository = productRepository;
    }

    public List<InventoryResponse> getAllInventory() {
        return inventoryRepository.findAll().stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public InventoryResponse getInventoryById(Long id) {
        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found with id: " + id));
        return convertToResponse(inventory);
    }

    public InventoryResponse getInventoryByProductId(Long productId) {
        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found for product id: " + productId));
        return convertToResponse(inventory);
    }

    @Transactional
    public InventoryResponse addInventory(InventoryRequest request) {
        if (request.getQuantity() < 0) {
            throw new BadRequestException("Inventory quantity cannot be negative");
        }

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));

        if (inventoryRepository.existsByProductId(product.getId())) {
            throw new DuplicateResourceException("Inventory record already exists for product id: " + product.getId());
        }

        Inventory inventory = new Inventory();
        inventory.setProduct(product);
        inventory.setQuantity(request.getQuantity());

        Inventory savedInventory = inventoryRepository.save(inventory);
        return convertToResponse(savedInventory);
    }

    @Transactional
    public InventoryResponse updateInventory(Long id, InventoryRequest request) {
        if (request.getQuantity() < 0) {
            throw new BadRequestException("Inventory quantity cannot be negative");
        }

        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found with id: " + id));

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));

        if (inventoryRepository.existsByProductIdAndIdNot(product.getId(), id)) {
            throw new DuplicateResourceException("Another inventory record already exists for product id: " + product.getId());
        }

        inventory.setProduct(product);
        inventory.setQuantity(request.getQuantity());

        Inventory updatedInventory = inventoryRepository.save(inventory);
        return convertToResponse(updatedInventory);
    }

    @Transactional
    public InventoryResponse updateInventoryByProductId(Long productId, Integer quantity) {
        if (quantity == null || quantity < 0) {
            throw new BadRequestException("Inventory quantity cannot be negative");
        }

        Inventory inventory = inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found for product id: " + productId));

        inventory.setQuantity(quantity);
        Inventory updatedInventory = inventoryRepository.save(inventory);
        return convertToResponse(updatedInventory);
    }

    @Transactional
    public void deleteInventory(Long id) {
        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found with id: " + id));
        inventoryRepository.delete(inventory);
    }

    private InventoryResponse convertToResponse(Inventory inventory) {
        InventoryResponse response = new InventoryResponse();
        response.setId(inventory.getId());
        response.setProductId(inventory.getProduct().getId());
        response.setProductName(inventory.getProduct().getName());
        response.setQuantity(inventory.getQuantity());
        return response;
    }
}
