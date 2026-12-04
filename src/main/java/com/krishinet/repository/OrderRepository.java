package com.krishinet.repository;

import com.krishinet.entity.Order;
import com.krishinet.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByConsumerOrderByCreatedAtDesc(User consumer);

    List<Order> findByConsumer(User consumer);

    List<Order> findByConsumerId(Long consumerId);

    List<Order> findByInventoryFarmerIdOrderByCreatedAtDesc(Long farmerId);
}