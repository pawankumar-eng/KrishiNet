package com.krishinet.repository;

import com.krishinet.entity.Inventory;
import com.krishinet.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    List<Inventory> findByFarmer(User farmer);

    List<Inventory> findAllByOrderByIdDesc();
}