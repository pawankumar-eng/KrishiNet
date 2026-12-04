package com.krishinet.controller;

import com.krishinet.entity.Order;
import com.krishinet.entity.Role;
import com.krishinet.entity.User;
import com.krishinet.repository.OrderRepository;
import com.krishinet.repository.UserRepository;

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
@RequestMapping("/api/profile")
@CrossOrigin(origins = "*")
public class ProfileController {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public ProfileController(UserRepository userRepository, OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Authentication authentication) {
        User user = getCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please login first"));
        }

        syncUserRating(user);
        return ResponseEntity.ok(user);
    }

    private void syncUserRating(User user) {
        int sum = 0;
        int count = 0;

        if (user.getRole() == Role.FARMER) {
            List<Order> orders = orderRepository.findByInventoryFarmerIdOrderByCreatedAtDesc(user.getId());
            for (Order o : orders) {
                if (o.getRating() != null) {
                    sum += o.getRating();
                    count++;
                }
            }
        } else if (user.getRole() == Role.CONSUMER) {
            List<Order> orders = orderRepository.findByConsumer(user);
            for (Order o : orders) {
                if (o.getFarmerRatingForConsumer() != null) {
                    sum += o.getFarmerRatingForConsumer();
                    count++;
                }
            }
        }

        double avg = count > 0 ? Math.round((sum * 10.0) / count) / 10.0 : 0.0;
        if (!Double.valueOf(avg).equals(user.getRating()) || !Integer.valueOf(count).equals(user.getRatingCount())) {
            user.setRating(avg);
            user.setRatingCount(count);
            userRepository.save(user);
        }
    }

    @PostMapping("/upload-photo")
    public ResponseEntity<?> uploadProfilePhoto(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        User user = getCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please login first"));
        }

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please choose an image file"));
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only image files are allowed"));
        }

        try {
            Path uploadDir = Paths.get("uploads").toAbsolutePath().normalize();
            Files.createDirectories(uploadDir);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "avatar.jpg";
            String safeExtension = "";
            int dotIndex = originalName.lastIndexOf('.');
            if (dotIndex >= 0) {
                safeExtension = originalName.substring(dotIndex).replaceAll("[^a-zA-Z0-9.]", "");
            }
            if (safeExtension.isEmpty()) {
                safeExtension = ".jpg";
            }

            String fileName = "profile_" + UUID.randomUUID() + safeExtension;
            Path targetPath = uploadDir.resolve(fileName);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String url = "/uploads/" + fileName;
            user.setProfilePhotoUrl(url);
            userRepository.save(user);

            return ResponseEntity.ok(Map.of("profilePhotoUrl", url));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Failed to upload profile photo"));
        }
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateMyProfile(
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        User user = getCurrentUser(authentication);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please login first"));
        }

        if (body.containsKey("name") && body.get("name") != null && !body.get("name").trim().isEmpty()) {
            user.setName(body.get("name").trim());
        }
        if (body.containsKey("phone")) {
            user.setPhone(trimOrNull(body.get("phone")));
        }
        if (body.containsKey("gender")) {
            user.setGender(trimOrNull(body.get("gender")));
        }
        if (body.containsKey("address")) {
            user.setAddress(trimOrNull(body.get("address")));
        }
        if (body.containsKey("city")) {
            user.setCity(trimOrNull(body.get("city")));
        }
        if (body.containsKey("district")) {
            user.setDistrict(trimOrNull(body.get("district")));
        }
        if (body.containsKey("state")) {
            user.setState(trimOrNull(body.get("state")));
        }
        if (body.containsKey("pincode")) {
            user.setPincode(trimOrNull(body.get("pincode")));
        }
        if (body.containsKey("profilePhotoUrl") && body.get("profilePhotoUrl") != null) {
            user.setProfilePhotoUrl(trimOrNull(body.get("profilePhotoUrl")));
        }

        User saved = userRepository.save(user);
        return ResponseEntity.ok(saved);
    }

    private User getCurrentUser(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return null;
        }
        return userRepository.findByEmail(authentication.getName()).orElse(null);
    }

    private String trimOrNull(String value) {
        return value != null ? value.trim() : null;
    }
}
