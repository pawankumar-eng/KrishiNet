package com.krishinet.controller;

import com.krishinet.entity.Order;
import com.krishinet.entity.OrderStatus;
import com.krishinet.entity.User;
import com.krishinet.repository.UserRepository;
import com.krishinet.service.OrderService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderService orderService;
    private final UserRepository userRepository;

    public OrderController(OrderService orderService, UserRepository userRepository) {
        this.orderService = orderService;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<?> createOrder(
            @RequestParam Long inventoryId,
            @RequestParam Integer quantity,
            Authentication authentication) {
        try {
            User consumer = getAuthenticatedUser(authentication);
            if (consumer.getRole() == null || !consumer.getRole().name().equalsIgnoreCase("CONSUMER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Only consumers can place orders"));
            }

            Order order = orderService.createOrder(consumer.getId(), inventoryId, quantity);
            return ResponseEntity.status(HttpStatus.CREATED).body(order);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to create order"));
        }
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyOrders(Authentication authentication) {
        try {
            User consumer = getAuthenticatedUser(authentication);
            if (consumer.getRole() == null || !consumer.getRole().name().equalsIgnoreCase("CONSUMER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Only consumers can view orders"));
            }

            List<Order> orders = orderService.getConsumerOrders(consumer.getId());
            return ResponseEntity.ok(orders);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to load orders"));
        }
    }

    @GetMapping("/farmer")
    public ResponseEntity<?> getFarmerOrders(Authentication authentication) {
        try {
            User farmer = getAuthenticatedUser(authentication);
            if (farmer.getRole() == null || !farmer.getRole().name().equalsIgnoreCase("FARMER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Only farmers can view incoming orders"));
            }

            return ResponseEntity.ok(orderService.getFarmerOrders(farmer.getId()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to load farmer orders"));
        }
    }

    @PutMapping("/farmer/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable Long orderId,
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        try {
            User farmer = getAuthenticatedUser(authentication);
            if (farmer.getRole() == null || !farmer.getRole().name().equalsIgnoreCase("FARMER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Only farmers can update order status"));
            }

            String statusStr = body.get("status");
            if (statusStr == null || statusStr.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Status is required"));
            }

            OrderStatus status = OrderStatus.valueOf(statusStr.trim().toUpperCase());
            Order updated = orderService.updateOrderStatus(orderId, farmer.getId(), status);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid order status"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to update order status"));
        }
    }

    @PostMapping("/{orderId}/rate")
    public ResponseEntity<?> rateOrderByConsumer(
            @PathVariable Long orderId,
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        try {
            User consumer = getAuthenticatedUser(authentication);
            Integer rating = body.get("rating") != null ? Integer.valueOf(body.get("rating").toString()) : null;
            String feedback = body.get("feedback") != null ? String.valueOf(body.get("feedback")) : "";

            Order updated = orderService.rateOrderByConsumer(orderId, consumer.getId(), rating, feedback);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to submit rating"));
        }
    }

    @PostMapping("/farmer/{orderId}/rate-consumer")
    public ResponseEntity<?> rateConsumerByFarmer(
            @PathVariable Long orderId,
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        try {
            User farmer = getAuthenticatedUser(authentication);
            Integer rating = body.get("rating") != null ? Integer.valueOf(body.get("rating").toString()) : null;
            String feedback = body.get("feedback") != null ? String.valueOf(body.get("feedback")) : "";

            Order updated = orderService.rateConsumerByFarmer(orderId, farmer.getId(), rating, feedback);
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to submit consumer rating"));
        }
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<?> getOrderById(
            @PathVariable Long orderId,
            Authentication authentication) {
        try {
            User user = getAuthenticatedUser(authentication);
            Order order = orderService.getOrderById(orderId);

            boolean isConsumer = order.getConsumer() != null && order.getConsumer().getId().equals(user.getId());
            boolean isFarmer = order.getInventory() != null
                    && order.getInventory().getFarmer() != null
                    && order.getInventory().getFarmer().getId().equals(user.getId());

            if (!isConsumer && !isFarmer) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "You are not authorized to view this order"));
            }
            return ResponseEntity.ok(order);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to load order"));
        }
    }

    private User getAuthenticatedUser(Authentication authentication) {
        if (authentication == null || authentication.getName() == null || authentication.getName().isBlank()) {
            throw new RuntimeException("Please login first");
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found for email: " + email));
    }
}
