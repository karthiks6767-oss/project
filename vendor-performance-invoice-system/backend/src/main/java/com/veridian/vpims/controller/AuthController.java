package com.veridian.vpims.controller;

import com.veridian.vpims.service.ProcurementService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final ProcurementService service;

    public AuthController(ProcurementService service) {
        this.service = service;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        return service.login(
                body.getOrDefault("role", "buyer"),
                body.getOrDefault("email", ""),
                body.getOrDefault("password", "")
        );
    }

    @PostMapping("/register-vendor")
    public Map<String, Object> registerVendor(@RequestBody Map<String, String> body) {
        return service.registerVendor(body);
    }
}
