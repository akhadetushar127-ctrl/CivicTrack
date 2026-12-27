package com.civictrack.controller;

import com.civictrack.dto.RegisterRequestDTO;
import com.civictrack.dto.RegisterResponseDTO;
import com.civictrack.dto.LoginRequest;
import com.civictrack.dto.LoginResponse;
import com.civictrack.service.UserService;
import com.civictrack.service.LoginService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final LoginService loginService;

    public AuthController(
            UserService userService,
            LoginService loginService) {
        this.userService = userService;
        this.loginService = loginService;
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponseDTO> register(
            @Valid @RequestBody RegisterRequestDTO request) {

        RegisterResponseDTO response =
                userService.registerUser(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        return ResponseEntity.ok(loginService.login(request));
    }
}
