package com.product.product_management.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.product.product_management.config.CustomUserDetails;
import com.product.product_management.config.JwtUtil;
import com.product.product_management.dto.request.LoginRequest;
import com.product.product_management.dto.request.RegisterRequest;
import com.product.product_management.dto.response.AuthResponse;
import com.product.product_management.dto.response.UserResponse;
import com.product.product_management.entity.Role;
import com.product.product_management.entity.User;
import com.product.product_management.exception.DuplicateResourceException;
import com.product.product_management.exception.ResourceNotFoundException;
import com.product.product_management.repository.RoleRepository;
import com.product.product_management.repository.UserRepository;

/**
 * Service handling user registration, authentication, and JWT token issuance.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UserService userService;
    private final CurrentUserService currentUserService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtUtil jwtUtil,
            UserService userService,
            CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.userService = userService;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Email is already registered: " + normalizedEmail);
        }

        Role userRole = roleRepository.findByName("USER")
                .orElseThrow(() -> new ResourceNotFoundException("Default USER role not found"));

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(userRole);

        User savedUser = userRepository.save(user);
        return buildAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword()));

        CustomUserDetails details = (CustomUserDetails) authentication.getPrincipal();
        return buildAuthResponse(details.getUser());
    }

    public UserResponse getCurrentProfile() {
        return userService.convertToResponse(currentUserService.getCurrentUser());
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtUtil.generateToken(user);
        return new AuthResponse(
                token,
                "Bearer",
                jwtUtil.getExpirationMs(),
                userService.convertToResponse(user));
    }
}
