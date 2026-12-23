package com.kakiku.cakeo.controller;

import com.kakiku.cakeo.exception.BadRequestException;
import com.kakiku.cakeo.model.Order;
import com.kakiku.cakeo.model.OrderStatus;
import com.kakiku.cakeo.model.PaymentMethod;
import com.kakiku.cakeo.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders(@RequestParam(required = false) OrderStatus status) {
        return ResponseEntity.ok(orderService.getAllOrders(status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrderById(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }

    @PostMapping("/checkout")
    public ResponseEntity<Order> createOrder(@RequestBody Map<String, Object> payload) {
        if (payload.get("productId") == null || payload.get("quantity") == null) {
            throw new BadRequestException("productId dan quantity wajib diisi");
        }
        String customerName = payload.get("customerName") != null ? payload.get("customerName").toString() : null;
        Long productId = Long.valueOf(payload.get("productId").toString());
        Integer quantity = Integer.valueOf(payload.get("quantity").toString());
        String notes = payload.get("notes") != null ? payload.get("notes").toString() : "";
        String deliveryAddress = payload.get("deliveryAddress") != null ? payload.get("deliveryAddress").toString() : "";
        PaymentMethod paymentMethod = payload.get("paymentMethod") != null && !payload.get("paymentMethod").toString().isBlank()
                ? PaymentMethod.valueOf(payload.get("paymentMethod").toString().trim().toUpperCase())
                : PaymentMethod.QRIS;

        Order created = orderService.createOrder(customerName, productId, quantity, notes, deliveryAddress, paymentMethod);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PatchMapping("/{id}/pay")
    public ResponseEntity<Order> confirmPayment(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.confirmPayment(id));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<Order> completeOrder(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.completeOrder(id));
    }
    
    @PatchMapping("/{id}/status")
    public ResponseEntity<Order> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload) {
        String statusStr = payload.get("status");
        if (statusStr == null || statusStr.isBlank()) {
            throw new BadRequestException("Status pesanan baru wajib diisi");
        }
        OrderStatus newStatus = OrderStatus.valueOf(statusStr.trim().toUpperCase());
        return ResponseEntity.ok(orderService.updateOrderStatus(id, newStatus));
    }
}