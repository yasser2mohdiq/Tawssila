package com.tawssila.backend.controller;

import com.tawssila.backend.dto.CreateUserRequest;
import com.tawssila.backend.dto.UserResponse;
import com.tawssila.backend.service.AuthService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AdminUserController {

    private final AuthService authService;

    @GetMapping
    public List<UserResponse> listUsers() {
        return authService.listUsers();
    }

    @PatchMapping("/{id}/actif")
    public UserResponse setActive(@PathVariable Long id,
                                  @RequestParam boolean actif,
                                  Authentication authentication) {
        return authService.setUserActive(id, actif, authentication.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest request) {
        return authService.createUser(request);
    }
}
