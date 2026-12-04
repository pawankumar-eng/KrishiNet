package com.krishinet.controller;

import com.krishinet.entity.Inventory;
import com.krishinet.entity.User;
import com.krishinet.repository.UserRepository;
import com.krishinet.service.InventoryService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/inventory")
@CrossOrigin(origins = "*")
public class InventoryController {

    private final InventoryService inventoryService;
    private final UserRepository userRepository;

    public InventoryController(
            InventoryService inventoryService,
            UserRepository userRepository) {
        this.inventoryService = inventoryService;
        this.userRepository = userRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadProductImage(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        try {
            getFarmer(authentication);

            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Please choose an image file"));
            }

            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Only image files are allowed"));
            }

            Path uploadDir = Paths.get("uploads").toAbsolutePath().normalize();
            Files.createDirectories(uploadDir);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg";
            String safeExtension = "";
            int dotIndex = originalName.lastIndexOf('.');
            if (dotIndex >= 0) {
                safeExtension = originalName.substring(dotIndex).replaceAll("[^a-zA-Z0-9.]", "");
            }
            if (safeExtension.isEmpty()) {
                safeExtension = ".jpg";
            }

            String fileName = UUID.randomUUID() + safeExtension;
            Path targetPath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            return ResponseEntity.ok(Map.of("imageUrl", "/uploads/" + fileName));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to upload image"));
        }
    }

    @PostMapping
    public ResponseEntity<?> addProduct(
            @RequestBody Map<String, Object> request,
            Authentication authentication) {

        try {
            User farmer = getFarmer(authentication);

            if (!farmer.isProfileComplete()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of(
                                "code", "PROFILE_INCOMPLETE",
                                "message", "Please complete your profile and full address details before adding a product."
                        ));
            }

            String name = String.valueOf(request.get("name"));
            Double quantity = Double.valueOf(request.get("quantity").toString());
            Double price = Double.valueOf(request.get("price").toString());
            String quality = String.valueOf(request.get("quality"));
            String category = request.get("category") != null ? String.valueOf(request.get("category")) : "Other";
            String imageUrl = request.get("imageUrl") != null ? String.valueOf(request.get("imageUrl")) : null;

            Inventory inventory = inventoryService.addProduct(
                    name, quantity, price, quality, category, imageUrl, farmer);

            return ResponseEntity.ok(inventory);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null ? e.getMessage() : "Unable to add product"
                    ));
        }
    }

    @GetMapping("/my")
    public ResponseEntity<?> getMyInventory(Authentication authentication) {
        try {
            User farmer = getFarmer(authentication);
            return ResponseEntity.ok(inventoryService.getFarmerInventory(farmer));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null ? e.getMessage() : "Unable to load inventory"
                    ));
        }
    }

    @GetMapping("/all")
    public ResponseEntity<?> getAllProducts() {
        try {
            List<Inventory> products = inventoryService.getAllProducts();
            return ResponseEntity.ok(products);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to load products"));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProduct(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request,
            Authentication authentication) {

        try {
            User farmer = getFarmer(authentication);

            String name = String.valueOf(request.get("name"));
            Double quantity = Double.valueOf(request.get("quantity").toString());
            Double price = Double.valueOf(request.get("price").toString());
            String quality = String.valueOf(request.get("quality"));
            String category = request.get("category") != null ? String.valueOf(request.get("category")) : null;
            String imageUrl = request.get("imageUrl") != null ? String.valueOf(request.get("imageUrl")) : null;

            Inventory updated = inventoryService.updateProduct(
                    id, name, quantity, price, quality, category, imageUrl, farmer);

            return ResponseEntity.ok(updated);

        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().toLowerCase().contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "Product not found"));
            }
            if (e.getMessage() != null && e.getMessage().toLowerCase().contains("not authorized")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "You are not authorized to update this product"));
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to update product"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Server error while updating product"));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(
            @PathVariable Long id,
            Authentication authentication) {

        try {
            User farmer = getFarmer(authentication);
            inventoryService.deleteProduct(id, farmer);
            return ResponseEntity.ok(Map.of("message", "Product deleted successfully", "id", id));
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().toLowerCase().contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("message", "Product not found"));
            }
            if (e.getMessage() != null && e.getMessage().toLowerCase().contains("not authorized")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "You are not authorized to delete this product"));
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unable to delete product"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Server error while deleting product"));
        }
    }

    private User getFarmer(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("User is not authenticated");
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Farmer not found"));
    }
}