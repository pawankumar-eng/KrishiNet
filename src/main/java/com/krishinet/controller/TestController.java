package com.krishinet.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {

    @GetMapping("/api/test")
    public String test(Authentication authentication) {
        return "JWT authentication successful! Logged in as: "
                + authentication.getName();
    }

    @GetMapping("/api/farmer")
    @PreAuthorize("hasRole('FARMER')")
    public String farmerOnly() {
        return "Farmer access granted!";
    }

    @GetMapping("/api/consumer")
    @PreAuthorize("hasRole('CONSUMER')")
    public String consumerOnly() {
        return "Consumer access granted!";
    }
}