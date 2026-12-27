package com.civictrack.dto;

import com.civictrack.enums.UserRole;

public record UserResponse(Long id, String email, UserRole role) {}
