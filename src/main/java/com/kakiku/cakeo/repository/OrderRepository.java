package com.kakiku.cakeo.repository;

import com.kakiku.cakeo.model.Order;
import com.kakiku.cakeo.model.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByIdDesc(Long userId);
    List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);
    List<Order> findByOrderByCreatedAtDesc();
}
