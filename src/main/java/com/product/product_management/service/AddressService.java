package com.product.product_management.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.AddressRequest;
import com.product.product_management.dto.response.AddressResponse;
import com.product.product_management.entity.Address;
import com.product.product_management.entity.User;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.ForbiddenOperationException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.AddressRepository;
import com.product.product_management.repository.OrderRepository;

@Service
public class AddressService {

    private final AddressRepository addressRepository;
    private final OrderRepository orderRepository;
    private final CurrentUserService currentUserService;

    public AddressService(
            AddressRepository addressRepository,
            OrderRepository orderRepository,
            CurrentUserService currentUserService) {
        this.addressRepository = addressRepository;
        this.orderRepository = orderRepository;
        this.currentUserService = currentUserService;
    }

    public List<AddressResponse> getAllAddresses() {
        User currentUser = currentUserService.getCurrentUser();
        return addressRepository.findByUserId(currentUser.getId()).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public AddressResponse getAddressById(Long id) {
        Address address = getOwnedAddress(id);
        return convertToResponse(address);
    }

    @Transactional
    public AddressResponse addAddress(AddressRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        validateRequestedOwner(request.getUserId(), currentUser);

        Address address = new Address();
        address.setUser(currentUser);
        address.setStreet(request.getStreet().trim());
        address.setCity(request.getCity().trim());
        address.setState(request.getState().trim());
        address.setPincode(request.getPincode().trim());

        Address savedAddress = addressRepository.save(address);
        return convertToResponse(savedAddress);
    }

    @Transactional
    public AddressResponse updateAddress(Long id, AddressRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        validateRequestedOwner(request.getUserId(), currentUser);
        Address address = getOwnedAddress(id);

        address.setStreet(request.getStreet().trim());
        address.setCity(request.getCity().trim());
        address.setState(request.getState().trim());
        address.setPincode(request.getPincode().trim());

        Address updatedAddress = addressRepository.save(address);
        return convertToResponse(updatedAddress);
    }

    @Transactional
    public void deleteAddress(Long id) {
        Address address = getOwnedAddress(id);
        if (orderRepository.existsByAddressId(id)) {
            throw new BadRequestException("Cannot delete an address associated with existing orders");
        }
        addressRepository.delete(address);
    }

    private Address getOwnedAddress(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Address address = addressRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found with id: " + id));
        if (!address.getUser().getId().equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You do not have permission to access this address");
        }
        return address;
    }

    private void validateRequestedOwner(Long requestedUserId, User currentUser) {
        if (requestedUserId != null && !requestedUserId.equals(currentUser.getId())) {
            throw new ForbiddenOperationException("You can only manage your own addresses");
        }
    }

    private AddressResponse convertToResponse(Address address) {
        AddressResponse response = new AddressResponse();
        response.setId(address.getId());
        response.setUserId(address.getUser().getId());
        response.setStreet(address.getStreet());
        response.setCity(address.getCity());
        response.setState(address.getState());
        response.setPincode(address.getPincode());
        return response;
    }
}
