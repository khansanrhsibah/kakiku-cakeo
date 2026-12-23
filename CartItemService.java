package com.kakiku.cakeo.service;

import com.kakiku.cakeo.exception.BadRequestException;
import com.kakiku.cakeo.exception.ResourceNotFoundException;
import com.kakiku.cakeo.model.CartItem;
import com.kakiku.cakeo.model.CartItemType;
import com.kakiku.cakeo.model.Product;
import com.kakiku.cakeo.repository.CartItemRepository;
import com.kakiku.cakeo.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CartItemService {

    private static final Logger log = LoggerFactory.getLogger(CartItemService.class);
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    public CartItemService(CartItemRepository cartItemRepository, ProductRepository productRepository) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
    }

    public List<CartItem> getItemsByType(CartItemType type) {
        return cartItemRepository.findByType(type);
    }

    public CartItem addItem(Long productId, Integer quantity, String notes, CartItemType type) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Produk dengan ID " + productId + " tidak ditemukan"));

        int qty = (quantity == null || quantity <= 0) ? 1 : quantity;
        if (type == CartItemType.CART && product.getStock() < qty) {
            throw new BadRequestException("Stok tidak mencukupi. Sisa stok " + product.getName() + ": " + product.getStock());
        }

        CartItem item = new CartItem(product, qty, notes, type);
        CartItem saved = cartItemRepository.save(item);
        log.info("Item ditambahkan ke {}: {} (qty: {})", type, product.getName(), qty);
        return saved;
    }

    public CartItem updateItem(Long id, Integer quantity, String notes) {
        CartItem existing = cartItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item dengan ID " + id + " tidak ditemukan"));

        if (quantity != null) {
            if (quantity <= 0) {
                throw new BadRequestException("Jumlah (quantity) minimal 1");
            }
            if (existing.getType() == CartItemType.CART && existing.getProduct().getStock() < quantity) {
                throw new BadRequestException("Stok tidak mencukupi. Sisa stok: " + existing.getProduct().getStock());
            }
            existing.setQuantity(quantity);
        }

        if (notes != null) {
            existing.setNotes(notes);
        }

        log.info("Item {} diperbarui (ID: {})", existing.getType(), id);
        return cartItemRepository.save(existing);
    }

    public void deleteItem(Long id) {
        CartItem existing = cartItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Item dengan ID " + id + " tidak ditemukan"));
        cartItemRepository.delete(existing);
        log.info("Item dihapus dari {} (ID: {})", existing.getType(), id);
    }

    @Transactional
    public void clearByType(CartItemType type) {
        cartItemRepository.deleteByType(type);
        log.info("Semua item {} telah dikosongkan", type);
    }
}