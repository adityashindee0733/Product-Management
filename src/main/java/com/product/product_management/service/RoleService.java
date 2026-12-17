package com.product.product_management.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.dto.request.RoleRequest;
import com.product.product_management.dto.response.RoleResponse;
import com.product.product_management.entity.Role;
import com.product.product_management.exception.BadRequestException;
import com.product.product_management.exception.DuplicateResourceException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.RoleRepository;
import com.product.product_management.repository.UserRepository;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;

    public RoleService(RoleRepository roleRepository, UserRepository userRepository) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
    }

    public List<RoleResponse> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public RoleResponse getRoleById(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found with id: " + id));
        return convertToResponse(role);
    }

    @Transactional
    public RoleResponse addRole(RoleRequest request) {
        String roleName = request.getName().trim();
        if (roleRepository.existsByName(roleName)) {
            throw new DuplicateResourceException("Role already exists: " + roleName);
        }

        Role role = new Role();
        role.setName(roleName);

        Role savedRole = roleRepository.save(role);
        return convertToResponse(savedRole);
    }

    @Transactional
    public void deleteRole(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found with id: " + id));
        if (userRepository.existsByRoleId(id)) {
            throw new BadRequestException("Cannot delete role assigned to existing users");
        }
        roleRepository.delete(role);
    }

    private RoleResponse convertToResponse(Role role) {
        RoleResponse response = new RoleResponse();
        response.setId(role.getId());
        response.setName(role.getName());
        return response;
    }
}
