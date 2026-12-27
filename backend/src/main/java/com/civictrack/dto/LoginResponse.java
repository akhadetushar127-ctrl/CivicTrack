package com.civictrack.dto;

import com.civictrack.enums.UserRole;

public record LoginResponse(String token, String tokenType, Long userId, String email, UserRole role) {}
