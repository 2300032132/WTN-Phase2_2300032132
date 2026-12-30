package com.inventory.inventoryservice.service;

import com.inventory.inventoryservice.dto.AuthDtos.*;
import com.inventory.inventoryservice.entity.Role;
import com.inventory.inventoryservice.entity.User;
import com.inventory.inventoryservice.exception.BusinessRuleException;
import com.inventory.inventoryservice.exception.DuplicateResourceException;
import com.inventory.inventoryservice.exception.ResourceNotFoundException;
import com.inventory.inventoryservice.repository.RoleRepository;
import com.inventory.inventoryservice.repository.UserRepository;
import com.inventory.inventoryservice.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password()));

        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String roleName = user.getRole().getName().toUpperCase();
        String token = jwtService.generateToken(user.getEmail(), roleName, user.getId());
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toResponse(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        // Self-registration always assigns EMPLOYEE role to prevent privilege escalation
        Role employeeRole = roleRepository.findByNameIgnoreCase("EMPLOYEE")
                .orElseGet(() -> roleRepository.save(new Role("EMPLOYEE", "Warehouse & inventory operations staff")));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setDepartment(request.department() != null && !request.department().isBlank()
                ? request.department().trim()
                : "Warehouse Operations");
        user.setRole(employeeRole);
        user.setActive(true);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved.getEmail(), employeeRole.getName().toUpperCase(), saved.getId());
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toResponse(saved));
    }

    public UserResponse getProfile(String email) {
        return toResponse(findByEmail(email));
    }

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = findByEmail(email);
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone());
        user.setDepartment(request.department());
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = findByEmail(email);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new BusinessRuleException("Current password is incorrect");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new BusinessRuleException("New password must differ from the current password");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public UserResponse updateUserRole(Long userId, String roleName) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        String normalized = roleName.trim().toUpperCase();
        if (!List.of("ADMIN", "EMPLOYEE").contains(normalized)) {
            throw new BusinessRuleException("Invalid role. Use ADMIN or EMPLOYEE.");
        }
        Role role = roleRepository.findByNameIgnoreCase(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + normalized));
        user.setRole(role);
        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserStatus(Long userId, boolean active, String actorEmail) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (!active && user.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new BusinessRuleException("You cannot deactivate your own account");
        }
        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    private User findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getDepartment(),
                user.getRole() != null ? user.getRole().getName().toUpperCase() : "EMPLOYEE",
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
