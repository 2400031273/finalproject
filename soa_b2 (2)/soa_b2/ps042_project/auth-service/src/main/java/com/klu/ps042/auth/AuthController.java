package com.klu.ps042.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final Map<String, User> users = new ConcurrentHashMap<>();
    private final JwtService jwtService = new JwtService();

    public AuthController() {
        users.put("creator", new User("creator", "creator123", "CREATOR"));
        users.put("backer", new User("backer", "backer123", "BACKER"));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody LoginRequest request) {
        if (request.username() == null || request.username().isBlank() || request.password() == null || request.password().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username and password are required"));
        }
        if (users.containsKey(request.username())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "User already registered"));
        }
        String role = request.role() == null || request.role().isBlank() ? "BACKER" : request.role().toUpperCase();
        if (!role.equals("BACKER") && !role.equals("CREATOR")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Role must be BACKER or CREATOR"));
        }
        users.put(request.username(), new User(request.username(), request.password(), role));
        return ResponseEntity.ok(Map.of("message", "Registration successful", "username", request.username(), "role", role));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        User user = users.get(request.username());
        if (user == null || !user.password().equals(request.password())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid username or password"));
        }
        String token = jwtService.generate(user.username(), user.role());
        return ResponseEntity.ok(Map.of("token", token, "username", user.username(), "role", user.role(), "type", "Bearer"));
    }

    record LoginRequest(String username, String password, String role) {}
    record User(String username, String password, String role) {}
}
