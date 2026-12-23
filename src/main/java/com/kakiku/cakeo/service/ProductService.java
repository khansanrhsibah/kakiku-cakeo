package com.kakiku.cakeo.service;

import com.kakiku.cakeo.exception.BadRequestException;
import com.kakiku.cakeo.exception.ResourceNotFoundException;
import com.kakiku.cakeo.model.Category;
import com.kakiku.cakeo.model.Product;
import com.kakiku.cakeo.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductService.class);
    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public List<Product> getAllProducts(Category category, String search) {
        if (category != null && search != null && !search.isBlank()) {
            log.info("Mencari produk kategori {} dengan kata kunci '{}'", category, search);
            return productRepository.findByCategoryAndNameContainingIgnoreCase(category, search.trim());
        } else if (category != null) {
            log.info("Mengambil produk kategori {}", category);
            return productRepository.findByCategory(category);
        } else if (search != null && !search.isBlank()) {
            log.info("Mencari produk dengan kata kunci '{}'", search);
            return productRepository.findByNameContainingIgnoreCase(search.trim());
        }
        return productRepository.findAll();
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produk dengan ID " + id + " tidak ditemukan"));
    }

    public Product createProduct(Product product) {
        validateProduct(product);
        if (product.getIsDiy() == null) {
            product.setIsDiy(false);
        }
        if (product.getRating() == null) {
            product.setRating(0.0);
        }
        if (product.getSoldCount() == null) {
            product.setSoldCount(0);
        }
        Product saved = productRepository.save(product);
        log.info("Produk baru ditambahkan: {} (ID: {})", saved.getName(), saved.getId());
        return saved;
    }

    public Product updateProduct(Long id, Product updated) {
        validateProduct(updated);
        Product existing = getProductById(id);
        existing.setName(updated.getName());
        existing.setCategory(updated.getCategory());
        existing.setPrice(updated.getPrice());
        existing.setStock(updated.getStock());
             if (updated.getRating() != null) {
            existing.setRating(updated.getRating());
        }
        if (updated.getSoldCount() != null) {
            existing.setSoldCount(updated.getSoldCount());
        }
        existing.setIsDiy(Boolean.TRUE.equals(updated.getIsDiy()));
        existing.setImageUrl(updated.getImageUrl());

        Product saved = productRepository.save(existing);
        log.info("Produk diperbarui: {} (ID: {})", saved.getName(), saved.getId());
        return saved;
    }

    public void deleteProduct(Long id) {
        Product existing = getProductById(id);
        productRepository.delete(existing);
        log.info("Produk dihapus: {} (ID: {})", existing.getName(), id);
    }

    private void validateProduct(Product product) {
        if (product.getName() == null || product.getName().isBlank()) {
            throw new BadRequestException("Nama produk wajib diisi");
        }
        if (product.getPrice() == null || product.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Harga produk harus lebih dari 0");
        }
        if (product.getStock() == null || product.getStock() < 0) {
            throw new BadRequestException("Stok produk tidak boleh negatif");
        }
        if (product.getCategory() == null) {
            throw new BadRequestException("Kategori produk wajib dipilih");
        }
    }
}