package com.civictrack.service;

import com.civictrack.dto.UserRegistrationRequest;
import com.civictrack.dto.UserResponse;
import com.civictrack.entity.User;
import com.civictrack.enums.UserRole;
import com.civictrack.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class UserRegistrationService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public UserRegistrationService(
            UserRepository users,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse register(UserRegistrationRequest request) {

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        User user = new User();
        user.setName(email.substring(0, email.indexOf("@")));
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(UserRole.CITIZEN);

        User savedUser = users.save(user);

        return new UserResponse(
                savedUser.getId(),
                savedUser.getEmail(),
                savedUser.getRole()
        );
    }
}
