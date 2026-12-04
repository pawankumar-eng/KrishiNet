package com.krishinet.service;

import com.krishinet.entity.Inventory;
import com.krishinet.entity.User;
import com.krishinet.repository.InventoryRepository;

import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;

    public InventoryService(InventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    @PostConstruct
    public void backfillLegacyCategories() {
        List<Inventory> all = inventoryRepository.findAll();
        boolean changed = false;
        for (Inventory item : all) {
            String current = item.getCategory();
            if ("Vegetable".equalsIgnoreCase(current != null ? current.trim() : "")) {
                item.setCategory("Vegetables");
                inventoryRepository.save(item);
                changed = true;
            } else if (current == null || current.trim().isEmpty() || "Other".equalsIgnoreCase(current.trim())) {
                String inferred = inferCategory(item.getName());
                if (current == null || current.trim().isEmpty() || !"Other".equals(inferred)) {
                    item.setCategory(inferred);
                    inventoryRepository.save(item);
                    changed = true;
                }
            }
        }
        if (changed) {
            System.out.println("Backfilled legacy inventory categories.");
        }
    }

    private String resolveCategory(String category, String productName) {
        String trimmed = category != null ? category.trim() : "";
        if ("Vegetable".equalsIgnoreCase(trimmed)) {
            return "Vegetables";
        }
        if (!trimmed.isEmpty() && !"Other".equalsIgnoreCase(trimmed)) {
            return trimmed;
        }
        return inferCategory(productName);
    }

    private String inferCategory(String productName) {
        if (productName == null) return "Other";
        String n = productName.toLowerCase(Locale.ROOT);
        if (containsAny(n, "wheat", "rice", "paddy", "corn", "maize", "barley", "millet", "bajra", "jowar", "ragi", "oat")) {
            return "Grains";
        }
        if (containsAny(n, "chana", "dal", "lentil", "moong", "masoor", "arhar", "toor", "urad", "rajma", "gram", "peas", "pulses")) {
            return "Pulses";
        }
        if (containsAny(n, "apple", "mango", "banana", "orange", "grape", "papaya", "guava", "pomegranate", "watermelon", "lemon", "litchi", "berry")) {
            return "Fruits";
        }
        if (containsAny(n, "tomato", "potato", "onion", "carrot", "cabbage", "cauliflower", "spinach", "brinjal", "okra", "bhindi", "chili", "garlic", "ginger", "cucumber")) {
            return "Vegetables";
        }
        if (containsAny(n, "turmeric", "cumin", "coriander", "pepper", "cardamom", "clove", "spice", "haldi", "jeera")) {
            return "Spices";
        }
        return "Other";
    }

    private boolean containsAny(String value, String... keywords) {
        for (String keyword : keywords) {
            if (value.contains(keyword)) return true;
        }
        return false;
    }

    public Inventory addProduct(
            String name,
            Double quantity,
            Double price,
            String quality,
            String category,
            String imageUrl,
            User farmer) {

        Inventory inventory = new Inventory();
        inventory.setName(name);
        inventory.setQuantity(quantity);
        inventory.setPrice(price);
        inventory.setQuality(quality);
        inventory.setCategory(resolveCategory(category, name));
        inventory.setImageUrl(imageUrl);
        inventory.setFarmer(farmer);

        return inventoryRepository.save(inventory);
    }

    public List<Inventory> getFarmerInventory(User farmer) {
        return inventoryRepository.findByFarmer(farmer);
    }

    public List<Inventory> getAllProducts() {
        return inventoryRepository.findAllByOrderByIdDesc();
    }

    public Inventory updateProduct(
            Long id,
            String name,
            Double quantity,
            Double price,
            String quality,
            String category,
            String imageUrl,
            User farmer) {

        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        checkOwnership(inventory, farmer);

        inventory.setName(name);
        inventory.setQuantity(quantity);
        inventory.setPrice(price);
        inventory.setQuality(quality);
        if (category != null && !category.trim().isEmpty()) {
            inventory.setCategory(resolveCategory(category, name));
        }
        if (imageUrl != null && !imageUrl.trim().isEmpty()) {
            inventory.setImageUrl(imageUrl.trim());
        }

        return inventoryRepository.save(inventory);
    }

    public void deleteProduct(Long id, User farmer) {
        Inventory inventory = inventoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        checkOwnership(inventory, farmer);
        inventoryRepository.delete(inventory);
    }

    private void checkOwnership(Inventory inventory, User farmer) {
        if (inventory.getFarmer() == null) {
            throw new RuntimeException("Product has no farmer assigned");
        }
        if (farmer == null || farmer.getId() == null) {
            throw new RuntimeException("Invalid farmer");
        }
        if (!inventory.getFarmer().getId().equals(farmer.getId())) {
            throw new RuntimeException("You are not authorized to modify this product");
        }
    }
}