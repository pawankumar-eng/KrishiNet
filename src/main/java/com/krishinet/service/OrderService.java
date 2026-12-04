package com.krishinet.service;

import com.krishinet.entity.Inventory;
import com.krishinet.entity.Order;
import com.krishinet.entity.OrderStatus;
import com.krishinet.entity.User;
import com.krishinet.repository.InventoryRepository;
import com.krishinet.repository.OrderRepository;
import com.krishinet.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;

    public OrderService(
            OrderRepository orderRepository,
            InventoryRepository inventoryRepository,
            UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Order createOrder(Long consumerId, Long inventoryId, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new RuntimeException("Quantity must be greater than 0");
        }

        User consumer = userRepository.findById(consumerId)
                .orElseThrow(() -> new RuntimeException("Consumer not found"));

        Inventory inventory = inventoryRepository.findById(inventoryId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        Double availableQuantity = inventory.getQuantity();
        if (availableQuantity == null || availableQuantity < quantity) {
            throw new RuntimeException("Insufficient product stock. Available: " + availableQuantity);
        }

        Double price = inventory.getPrice();
        if (price == null || price < 0) {
            throw new RuntimeException("Invalid product price");
        }

        inventory.setQuantity(availableQuantity - quantity);
        inventoryRepository.save(inventory);

        Order order = new Order();
        order.setConsumer(consumer);
        order.setInventory(inventory);
        order.setQuantity(quantity);
        order.setTotalAmount(price * quantity);
        order.setStatus(OrderStatus.PENDING);

        return orderRepository.save(order);
    }

    public List<Order> getConsumerOrders(Long consumerId) {
        User consumer = userRepository.findById(consumerId)
                .orElseThrow(() -> new RuntimeException("Consumer not found"));
        return orderRepository.findByConsumerOrderByCreatedAtDesc(consumer);
    }

    public List<Order> getFarmerOrders(Long farmerId) {
        return orderRepository.findByInventoryFarmerIdOrderByCreatedAtDesc(farmerId);
    }

    public Order getOrderById(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
    }

    @Transactional
    public Order updateOrderStatus(Long orderId, Long farmerId, OrderStatus newStatus) {
        Order order = getOrderById(orderId);
        Inventory inventory = order.getInventory();

        if (inventory == null || inventory.getFarmer() == null
                || !inventory.getFarmer().getId().equals(farmerId)) {
            throw new RuntimeException("You are not authorized to update this order");
        }

        OrderStatus currentStatus = order.getStatus();
        if (newStatus == OrderStatus.REJECTED
                && currentStatus != OrderStatus.REJECTED
                && currentStatus != OrderStatus.CANCELLED) {
            double currentQty = inventory.getQuantity() != null ? inventory.getQuantity() : 0.0;
            inventory.setQuantity(currentQty + order.getQuantity());
            inventoryRepository.save(inventory);
        }

        order.setStatus(newStatus);
        return orderRepository.save(order);
    }

    @Transactional
    public Order rateOrderByConsumer(Long orderId, Long consumerId, Integer rating, String feedback) {
        Order order = getOrderById(orderId);
        if (order.getConsumer() == null || !order.getConsumer().getId().equals(consumerId)) {
            throw new RuntimeException("You are not authorized to rate this order");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw new RuntimeException("Rating must be between 1 and 5");
        }

        order.setRating(rating);
        order.setFeedback(feedback != null ? feedback.trim() : "");
        Order savedOrder = orderRepository.save(order);

        User farmer = order.getInventory() != null ? order.getInventory().getFarmer() : null;
        if (farmer != null) {
            List<Order> farmerOrders = orderRepository.findByInventoryFarmerIdOrderByCreatedAtDesc(farmer.getId());
            int sum = 0;
            int count = 0;
            for (Order o : farmerOrders) {
                if (o.getRating() != null) {
                    sum += o.getRating();
                    count++;
                }
            }
            farmer.setRating(count > 0 ? Math.round((sum * 10.0) / count) / 10.0 : 0.0);
            farmer.setRatingCount(count);
            userRepository.save(farmer);
        }

        return savedOrder;
    }

    @Transactional
    public Order rateConsumerByFarmer(Long orderId, Long farmerId, Integer rating, String feedback) {
        Order order = getOrderById(orderId);
        Inventory inventory = order.getInventory();
        if (inventory == null || inventory.getFarmer() == null
                || !inventory.getFarmer().getId().equals(farmerId)) {
            throw new RuntimeException("You are not authorized to rate this consumer");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw new RuntimeException("Rating must be between 1 and 5");
        }

        order.setFarmerRatingForConsumer(rating);
        order.setFarmerFeedbackForConsumer(feedback != null ? feedback.trim() : "");
        Order savedOrder = orderRepository.save(order);

        User consumer = order.getConsumer();
        if (consumer != null) {
            List<Order> consumerOrders = orderRepository.findByConsumer(consumer);
            int sum = 0;
            int count = 0;
            for (Order o : consumerOrders) {
                if (o.getFarmerRatingForConsumer() != null) {
                    sum += o.getFarmerRatingForConsumer();
                    count++;
                }
            }
            consumer.setRating(count > 0 ? Math.round((sum * 10.0) / count) / 10.0 : 0.0);
            consumer.setRatingCount(count);
            userRepository.save(consumer);
        }

        return savedOrder;
    }
}