package com.kakiku.cakeo.controller;

import com.kakiku.cakeo.model.*;
import com.kakiku.cakeo.repository.OrderRepository;
import com.kakiku.cakeo.repository.ProductRepository;
import com.kakiku.cakeo.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public OrderController(OrderRepository orderRepository,
                           ProductRepository productRepository,
                           UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<Order> getOrders(Authentication auth) {
        User currentUser = userRepository.findByUsernameIgnoreCase(auth.getName())
                .orElseThrow(() -> new RuntimeException("User tidak ditemukan"));
        return orderRepository.findByUserIdOrderByIdDesc(currentUser.getId());
    }

    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(@RequestBody Map<String, Object> body, Authentication auth) {
        User currentUser = userRepository.findByUsernameIgnoreCase(auth.getName())
                .orElseThrow(() -> new RuntimeException("User tidak ditemukan"));

        Long productId = Long.valueOf(body.get("productId").toString());
        Integer quantity = Integer.valueOf(body.get("quantity").toString());
        String customerName = String.valueOf(body.getOrDefault("customerName", currentUser.getFullName()));
        String notes = body.get("notes") != null ? String.valueOf(body.get("notes")) : "";
        String deliveryAddress = body.get("deliveryAddress") != null ? String.valueOf(body.get("deliveryAddress")) : "Pickup di Toko";
        String paymentStr = body.get("paymentMethod") != null ? String.valueOf(body.get("paymentMethod")) : "QRIS";
        PaymentMethod paymentMethod = PaymentMethod.valueOf(paymentStr.toUpperCase());

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Produk tidak ditemukan"));

        if (product.getStock() < quantity) {
            return ResponseEntity.badRequest().body(Map.of("message", "Stok produk tidak mencukupi."));
        }

        product.setStock(product.getStock() - quantity);
        productRepository.save(product);

        BigDecimal totalPrice = product.getPrice().multiply(BigDecimal.valueOf(quantity));

        Order order = new Order();
        order.setCustomerName(customerName);
        order.setProduct(product);
        order.setUser(currentUser);
        order.setQuantity(quantity);
        order.setTotalPrice(totalPrice);
        order.setNotes(notes);
        order.setDeliveryAddress(deliveryAddress);
        order.setPaymentMethod(paymentMethod);
        order.setStatus(OrderStatus.MENUNGGU_PEMBAYARAN);
        order.setCreatedAt(LocalDateTime.now());

        return ResponseEntity.ok(orderRepository.save(order));
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<?> payOrder(@PathVariable Long id, Authentication auth) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pesanan tidak ditemukan"));

        if (!order.getUser().getUsername().equalsIgnoreCase(auth.getName())) {
            return ResponseEntity.status(403).body(Map.of("message", "Akses ditolak."));
        }

        order.setStatus(OrderStatus.DIPROSES);
        return ResponseEntity.ok(orderRepository.save(order));
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmOrder(@PathVariable Long id, Authentication auth) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pesanan tidak ditemukan"));

        if (!order.getUser().getUsername().equalsIgnoreCase(auth.getName())) {
            return ResponseEntity.status(403).body(Map.of("message", "Akses ditolak."));
        }

        order.setStatus(OrderStatus.SELESAI);
        return ResponseEntity.ok(orderRepository.save(order));
    }
}
