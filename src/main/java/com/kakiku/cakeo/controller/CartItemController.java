package com.kakiku.cakeo.controller;

import com.kakiku.cakeo.exception.BadRequestException;
import com.kakiku.cakeo.model.CartItem;
import com.kakiku.cakeo.model.CartItemType;
import com.kakiku.cakeo.service.CartItemService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cart-items")
public class CartItemController {

    private final CartItemService cartItemService;

    public CartItemController(CartItemService cartItemService) {
        this.cartItemService = cartItemService;
    }

    @GetMapping
    public ResponseEntity<List<CartItem>> getItemsByType(@RequestParam CartItemType type) {
        return ResponseEntity.ok(cartItemService.getItemsByType(type));
    }

    @PostMapping
    public ResponseEntity<CartItem> addItem(@RequestBody Map<String, Object> payload) {
        if (payload.get("productId") == null || payload.get("type") == null) {
            throw new BadRequestException("productId dan type wajib diisi");
        }
        Long productId = Long.valueOf(payload.get("productId").toString());
        Integer quantity = payload.get("quantity") != null ? Integer.valueOf(payload.get("quantity").toString()) : 1;
        String notes = payload.get("notes") != null ? payload.get("notes").toString() : "";
        CartItemType type = CartItemType.valueOf(payload.get("type").toString().trim().toUpperCase());

        CartItem created = cartItemService.addItem(productId, quantity, notes, type);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CartItem> updateItem(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        Integer quantity = payload.get("quantity") != null ? Integer.valueOf(payload.get("quantity").toString()) : null;
        String notes = payload.get("notes") != null ? payload.get("notes").toString() : null;

        return ResponseEntity.ok(cartItemService.updateItem(id, quantity, notes));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        cartItemService.deleteItem(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/clear")
    public ResponseEntity<Void> clearByType(@RequestParam CartItemType type) {
        cartItemService.clearByType(type);
        return ResponseEntity.noContent().build();
    }
}