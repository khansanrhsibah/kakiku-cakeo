package com.kakiku.cakeo;

import com.kakiku.cakeo.model.Category;
import com.kakiku.cakeo.model.Product;
import com.kakiku.cakeo.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final ProductRepository productRepository;

    public DataSeeder(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            log.info("Data produk sudah tersedia. Seeder dilewati.");
            return;
        }

       List<Product> initialProducts = List.of(
        // === Regular Cake ===
        new Product("Bento Cake", Category.REGULAR, new BigDecimal("59000"), 20, 4.8, 120, true,
                "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"),
        new Product("Glazed Mirror Cake", Category.REGULAR, new BigDecimal("325000"), 6, 4.2, 16, false,
                "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600"),

        // === Slice Cake ===
        new Product("Mille Crepes", Category.SLICE, new BigDecimal("49000"), 14, 4.6, 12, false,
                "https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=600"),
        new Product("Burnt Cheese Cake", Category.SLICE, new BigDecimal("25000"), 30, 5.0, 65, false,
                "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600"),
        new Product("Japanese Strawberry Shortcake", Category.SLICE, new BigDecimal("48000"), 12, 4.9, 89, false,
                "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600"),
        new Product("Classic Italian Tiramisu", Category.SLICE, new BigDecimal("55000"), 10, 4.8, 74, false,
                "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600"),

        // === Snack ===
        new Product("Macaron - Box of 4", Category.SNACK, new BigDecimal("62000"), 18, 4.5, 11, false,
                "https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=600"),
        new Product("Kwasong - Box of 2", Category.SNACK, new BigDecimal("52500"), 22, 4.9, 115, false,
                "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600"),
        new Product("Donut Box of 4", Category.SNACK, new BigDecimal("78000"), 18, 4.5, 34, false,
                "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600"),
        new Product("Fudgy Brownies", Category.SNACK, new BigDecimal("40000"), 25, 4.7, 45, false,
                "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600"),
        new Product("Choux au Craquelin Box", Category.SNACK, new BigDecimal("58000"), 14, 4.7, 41, false,
                "https://images.unsplash.com/photo-1558326567-98ae24055f6b?w=600"),
        new Product("Lotus Biscoff Cinnamon Roll", Category.SNACK, new BigDecimal("35000"), 20, 4.8, 63, false,
                "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=600"),
        new Product("Matcha Soft Cookies (Box of 4)", Category.SNACK, new BigDecimal("64000"), 15, 4.6, 52, false,
                "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600"),
        new Product("Cupcake", Category.SNACK, new BigDecimal("86000"), 15, 4.9, 108, true,
                "https://images.unsplash.com/photo-1587668178277-295251f900ce?w=600"),
        new Product("Cookies", Category.SNACK, new BigDecimal("69000"), 16, 4.6, 23, true,
                "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600")
);
        productRepository.saveAll(initialProducts);
        log.info("Berhasil mengisi {} produk modern & DIY Kit ke database Kakiku Cake 'O.", initialProducts.size());
    }
}