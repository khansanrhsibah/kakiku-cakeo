package com.kakiku.cakeo.repository;

import com.kakiku.cakeo.model.Category;
import com.kakiku.cakeo.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByNameContainingIgnoreCase(String name);
    List<Product> findByCategory(Category category);
    List<Product> findByCategoryAndNameContainingIgnoreCase(Category category, String name);
}