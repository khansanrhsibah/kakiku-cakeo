package com.kakiku.cakeo;

import com.kakiku.cakeo.model.Category;
import com.kakiku.cakeo.model.Product;
import com.kakiku.cakeo.model.User;
import com.kakiku.cakeo.repository.ProductRepository;
import com.kakiku.cakeo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(ProductRepository productRepository,
                      UserRepository userRepository,
                      PasswordEncoder passwordEncoder) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // 1. Seed akun demo 'user' agar tidak terjadi error 500 "User tidak ditemukan"
        if (userRepository.findByUsernameIgnoreCase("user").isEmpty()) {
            User demoUser = new User();
            demoUser.setFullName("Demo User");
            demoUser.setUsername("user");
            demoUser.setPassword(passwordEncoder.encode("user123"));
            demoUser.setRole("USER");
            userRepository.save(demoUser);
            log.info("Akun demo 'user' berhasil ditambahkan ke database.");
        }

        // 2. Seed produk awal Cake 'O
        if (productRepository.count() > 0) {
            log.info("Data produk sudah tersedia. Seeder produk dilewati.");
            return;
        }

        List<Product> initialProducts = List.of(
            // === Regular Cake ===
            new Product("Bento Cake", Category.REGULAR, new BigDecimal("59000"), 20, 4.8, 120, true,
                    "https://images.pexels.com/photos/31667145/pexels-photo-31667145.jpeg"),
            new Product("Classic Red Velvet", Category.REGULAR, new BigDecimal("245000"), 10, 4.9, 85, true,
                    "https://images.pexels.com/photos/17112291/pexels-photo-17112291.jpeg"),
            new Product("Chocolate Cake", Category.REGULAR, new BigDecimal("260000"), 8, 4.9, 92, true,
                    "https://images.unsplash.com/photo-1605807646983-377bc5a76493?q=80&w=724&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Strawberry Shortcake", Category.REGULAR, new BigDecimal("235000"), 12, 4.7, 64, false,
                    "https://images.unsplash.com/photo-1611293388250-580b08c4a145?q=80&w=838&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Black Forest Cake", Category.REGULAR, new BigDecimal("255000"), 9, 4.8, 48, false,
                    "https://images.unsplash.com/photo-1779282312464-d556d852daa4?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Strawberry Cheesecake", Category.REGULAR, new BigDecimal("275000"), 7, 4.9, 73, false,
                    "https://images.unsplash.com/photo-1622621746668-59fb299bc4d7?q=80&w=633&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Cookies & Cream Cake", Category.REGULAR, new BigDecimal("230000"), 11, 4.7, 61, false,
                    "https://media.istockphoto.com/id/841207198/photo/cookies-and-cream-cheesecake.jpg?b=1&s=612x612&w=0&k=20&c=k3q_TcYhs2zY5mgC-CM1XWKQCijFPyZkT9nhSYgRNUE="),
            new Product("Lemon Tart", Category.REGULAR, new BigDecimal("250000"), 8, 4.5, 29, false,
                    "https://images.pexels.com/photos/16871505/pexels-photo-16871505.jpeg"),

            // === Slice Cake ===
            new Product("Lotus Mille Crepes", Category.SLICE, new BigDecimal("35000"), 14, 4.6, 12, false,
                    "https://images.unsplash.com/photo-1709089748312-b83b38b4a695?q=80&w=327&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Burnt Cheese Cake", Category.SLICE, new BigDecimal("25000"), 30, 5.0, 65, true,
                    "https://images.unsplash.com/photo-1773632996592-e150b9ed5059?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Classic Tiramisu", Category.SLICE, new BigDecimal("55000"), 10, 4.8, 74, false,
                    "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600"),
            new Product("Red Velvet Cream Cheese Slice", Category.SLICE, new BigDecimal("35000"), 20, 4.8, 56, false,
                    "https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?w=600"),
            new Product("Triple Chocolate Mousse Slice", Category.SLICE, new BigDecimal("36000"), 18, 4.7, 43, false,
                    "https://images.unsplash.com/photo-1517427294546-5aa121f68e8a?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Carrot Cake Slice", Category.SLICE, new BigDecimal("34000"), 15, 4.6, 28, false,
                    "https://images.unsplash.com/photo-1676300186098-9b5ae9916e3c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Matcha Slice", Category.SLICE, new BigDecimal("38000"), 16, 4.8, 37, false,
                    "https://images.pexels.com/photos/13020803/pexels-photo-13020803.jpeg"),
            new Product("Blueberry Cheesecake Slice", Category.SLICE, new BigDecimal("36000"), 14, 4.7, 49, false,
                    "https://images.unsplash.com/photo-1779282159217-226d9e831c03?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Salted Caramel Chocolate Slice", Category.SLICE, new BigDecimal("37000"), 16, 4.8, 51, false,
                    "https://images.unsplash.com/photo-1713274785893-8879f807aff6?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),

            // === Snack ===
            new Product("Macaron - Box of 6", Category.SNACK, new BigDecimal("62000"), 18, 4.5, 11, false,
                    "https://images.unsplash.com/photo-1771333336693-320011403561?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Donut Box of 4", Category.SNACK, new BigDecimal("48000"), 18, 4.5, 34, false,
                    "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600"),
            new Product("Fudgy Brownies", Category.SNACK, new BigDecimal("40000"), 25, 4.7, 45, false,
                    "https://images.unsplash.com/photo-1604761483402-1e07d167c09b?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Vanilla Choux", Category.SNACK, new BigDecimal("20000"), 14, 4.7, 41, false,
                    "https://images.unsplash.com/photo-1655487611723-9eff4d57633f?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Cinnamon Roll", Category.SNACK, new BigDecimal("35000"), 20, 4.8, 63, false,
                    "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=600"),
            new Product("Matcha Soft Cookies", Category.SNACK, new BigDecimal("22000"), 15, 4.6, 52, false,
                    "https://images.pexels.com/photos/38594732/pexels-photo-38594732.jpeg"),
            new Product("Cupcake - Box of 4", Category.SNACK, new BigDecimal("86000"), 15, 4.9, 108, true,
                    "https://images.unsplash.com/photo-1771016833938-689cc04dd390?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"),
            new Product("Chocolate Chip Cookies", Category.SNACK, new BigDecimal("20000"), 16, 4.6, 23, true,
                    "https://media.istockphoto.com/id/183755648/photo/choc-chip-cookie-isolated-clipping-path.jpg?b=1&s=612x612&w=0&k=20&c=1NfVNoIsnlQsIe-NcGWlOsSPTu0BfUOaxow_pD_GZeI="),
            new Product("Red Velvet White Choc Cookies", Category.SNACK, new BigDecimal("22000"), 22, 4.8, 39, false,
                    "https://images.pexels.com/photos/14133144/pexels-photo-14133144.jpeg")
        );

        productRepository.saveAll(initialProducts);
        log.info("Berhasil mengisi {} produk ke database Cake 'O.", initialProducts.size());
    }
}
