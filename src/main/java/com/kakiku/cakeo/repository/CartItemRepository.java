package com.kakiku.cakeo.repository;

import com.kakiku.cakeo.model.CartItem;
import com.kakiku.cakeo.model.CartItemType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByType(CartItemType type);
    void deleteByType(CartItemType type);
}