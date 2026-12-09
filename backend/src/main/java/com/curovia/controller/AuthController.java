package com.curovia.controller;

import com.curovia.dto.AuthRequest;
import com.curovia.dto.AuthResponse;
import com.curovia.dto.RegisterRequest;
import com.curovia.entity.User;
import com.curovia.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        try {
            AuthResponse response = authService.register(request);
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("success", true);
            res.put("message", "Registration successful");
            res.put("token", response.getToken());
            res.put("id", response.getId());
            res.put("username", response.getUsername());
            res.put("email", response.getEmail());
            res.put("fullName", response.getFullName());
            res.put("phone", response.getPhone());
            res.put("role", response.getRole() != null ? response.getRole().name() : null);
            res.put("user", response.getUser());
            res.put("data", response);
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("success", false);
            err.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(err);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest request) {
        try {
            AuthResponse response = authService.login(request);
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("success", true);
            res.put("message", "Login successful");
            res.put("token", response.getToken());
            res.put("id", response.getId());
            res.put("username", response.getUsername());
            res.put("email", response.getEmail());
            res.put("fullName", response.getFullName());
            res.put("phone", response.getPhone());
            res.put("role", response.getRole() != null ? response.getRole().name() : null);
            res.put("user", response.getUser());
            res.put("data", response);
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("success", false);
            err.put("message", "Invalid email or password");
            return ResponseEntity.badRequest().body(err);
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        try {
            User user = authService.getCurrentAuthenticatedUser();
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("id", user.getId());
            res.put("username", user.getUsername());
            res.put("email", user.getEmail());
            res.put("fullName", user.getFullName());
            res.put("phone", user.getPhone());
            res.put("role", user.getRole() != null ? user.getRole().name() : null);
            res.put("success", true);
            res.put("data", user);
            return ResponseEntity.ok(res);
        } catch (Exception e) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("success", false);
            err.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(err);
        }
    }
}
