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
        // === Regular Cake (10) ===
        new Product("Bento Cake", Category.REGULAR, new BigDecimal("59000"), 20, 4.8, 120, true,
                "https://images.unsplash.com/photo-1675111039800-5febe890b7b7?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
        new Product("Classic Red Velvet Whole", Category.REGULAR, new BigDecimal("245000"), 10, 4.9, 85, true,
                "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"),
        new Product("Belgian Dark Chocolate Ganache", Category.REGULAR, new BigDecimal("260000"), 8, 4.9, 92, true,
                "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=600"),
        new Product("Strawberry Shortcake Whole", Category.REGULAR, new BigDecimal("235000"), 12, 4.7, 64, false,
                "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600"),
        new Product("Matcha Tiramisu Whole Cake", Category.REGULAR, new BigDecimal("255000"), 9, 4.8, 48, false,
                "https://images.unsplash.com/photo-1536204004462-160f30f200e0?w=600"),
        new Product("Lotus Biscoff Drip Cake", Category.REGULAR, new BigDecimal("275000"), 7, 4.9, 73, false,
                "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=600"),
        new Product("Classic Black Forest Cake", Category.REGULAR, new BigDecimal("240000"), 10, 4.6, 55, false,
                "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=600"),
        new Product("Oreo Cookies & Cream Cake", Category.REGULAR, new BigDecimal("230000"), 11, 4.7, 61, false,
                "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=600"),
        new Product("Lemon Blueberry Naked Cake", Category.REGULAR, new BigDecimal("250000"), 8, 4.5, 29, false,
                "https://images.unsplash.com/photo-1519340333755-56e9c1d04579?w=600"),
        new Product("Pink Ribbon Vintage Cake", Category.REGULAR, new BigDecimal("285000"), 6, 4.9, 42, false,
                "https://images.unsplash.com/photo-1621303837174-89787a7d4729?w=600"),

        // === Slice Cake (10) ===
        new Product("Mille Crepes", Category.SLICE, new BigDecimal("49000"), 14, 4.6, 12, false,
                "https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=600"),
        new Product("Burnt Cheese Cake", Category.SLICE, new BigDecimal("25000"), 30, 5.0, 65, true,
                "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600"),
        new Product("Japanese Strawberry Shortcake", Category.SLICE, new BigDecimal("48000"), 12, 4.9, 89, false,
                "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600"),
        new Product("Classic Italian Tiramisu", Category.SLICE, new BigDecimal("55000"), 10, 4.8, 74, false,
                "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600"),
        new Product("Red Velvet Cream Cheese Slice", Category.SLICE, new BigDecimal("35000"), 20, 4.8, 56, false,
                "https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?w=600"),
        new Product("Triple Chocolate Mousse Slice", Category.SLICE, new BigDecimal("36000"), 18, 4.7, 43, false,
                "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"),
        new Product("Carrot Walnut Cake Slice", Category.SLICE, new BigDecimal("34000"), 15, 4.6, 28, false,
                "https://images.unsplash.com/photo-1622926421334-6829deee4b4b?w=600"),
        new Product("Matcha Opera Cake Slice", Category.SLICE, new BigDecimal("38000"), 16, 4.8, 37, false,
                "https://images.unsplash.com/photo-1515037893149-de7f840978e2?w=600"),
        new Product("Blueberry Cheesecake Slice", Category.SLICE, new BigDecimal("36000"), 14, 4.7, 49, false,
                "https://images.unsplash.com/photo-1524351199678-941a58a3df50?w=600"),
        new Product("Salted Caramel Chocolate Slice", Category.SLICE, new BigDecimal("37000"), 16, 4.8, 51, false,
                "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600"),

        // === Snack (10) ===
        new Product("Macaron - Box of 4", Category.SNACK, new BigDecimal("62000"), 18, 4.5, 11, false,
                "https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=600"),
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
                "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=600"),
        new Product("Red Velvet White Choc Cookies", Category.SNACK, new BigDecimal("24000"), 22, 4.8, 39, false,
                "https://images.unsplash.com/photo-1618923850107-d1a234d7a73a?w=600"),
        new Product("Mini Fruit Tartlets (Isi 3)", Category.SNACK, new BigDecimal("35000"), 15, 4.7, 31, false,
                "https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=600")
);
        productRepository.saveAll(initialProducts);
        log.info("Berhasil mengisi {} produk modern & DIY Kit ke database Kakiku Cake 'O.", initialProducts.size());
    }
}
