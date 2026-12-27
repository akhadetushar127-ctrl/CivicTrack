package com.civictrack.service;

import com.civictrack.dto.LoginRequest;
import com.civictrack.dto.LoginResponse;
import com.civictrack.entity.User;
import com.civictrack.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class LoginService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public LoginService(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users; this.encoder = encoder; this.jwt = jwt;
    }

    public LoginResponse login(LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim().toLowerCase(Locale.ROOT))
                .filter(u -> encoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        return new LoginResponse(jwt.createToken(user), "Bearer", user.getId(), user.getEmail(), user.getRole());
    }
}
