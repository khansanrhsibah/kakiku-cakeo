package com.kakiku.cakeo.service;

import com.kakiku.cakeo.exception.BadRequestException;
import com.kakiku.cakeo.exception.ResourceNotFoundException;
import com.kakiku.cakeo.model.Order;
import com.kakiku.cakeo.model.OrderStatus;
import com.kakiku.cakeo.model.PaymentMethod;
import com.kakiku.cakeo.model.Product;
import com.kakiku.cakeo.repository.OrderRepository;
import com.kakiku.cakeo.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    public List<Order> getAllOrders(OrderStatus status) {
        if (status != null) {
            return orderRepository.findByStatusOrderByCreatedAtDesc(status);
        }
        return orderRepository.findByOrderByCreatedAtDesc();
    }

    public Order getOrderById(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pesanan dengan ID " + id + " tidak ditemukan"));
    }

    @Transactional
    public Order createOrder(String customerName, Long productId, Integer quantity,
                             String notes, String deliveryAddress, PaymentMethod paymentMethod) {
        if (customerName == null || customerName.isBlank()) {
            throw new BadRequestException("Nama pelanggan wajib diisi");
        }
        if (quantity == null || quantity <= 0) {
            throw new BadRequestException("Jumlah pesanan minimal 1");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Produk dengan ID " + productId + " tidak ditemukan"));

        if (product.getStock() < quantity) {
            throw new BadRequestException("Stok " + product.getName() + " tidak mencukupi. Tersedia: " + product.getStock());
        }

        BigDecimal totalPrice = product.getPrice().multiply(BigDecimal.valueOf(quantity));
        product.setStock(product.getStock() - quantity);
        product.setSoldCount((product.getSoldCount() == null ? 0 : product.getSoldCount()) + quantity);
        productRepository.save(product);

        Order order = new Order();
        order.setCustomerName(customerName.trim());
        order.setProduct(product);
        order.setQuantity(quantity);
        order.setNotes(notes);
        order.setDeliveryAddress(deliveryAddress != null && !deliveryAddress.isBlank() ? deliveryAddress.trim() : "Pickup di Toko");
        order.setPaymentMethod(paymentMethod != null ? paymentMethod : PaymentMethod.QRIS);
        order.setTotalPrice(totalPrice);
        order.setStatus(OrderStatus.MENUNGGU_PEMBAYARAN);

        Order saved = orderRepository.save(order);
        log.info("Order #{} dibuat oleh {} | Status: MENUNGGU_PEMBAYARAN", saved.getId(), saved.getCustomerName());
        return saved;
    }

    public Order confirmPayment(Long id) {
        Order order = getOrderById(id);
        if (order.getStatus() != OrderStatus.MENUNGGU_PEMBAYARAN) {
            throw new BadRequestException("Pesanan #" + id + " tidak dalam status menunggu pembayaran.");
        }
        order.setStatus(OrderStatus.DIPROSES);
        Order saved = orderRepository.save(order);
        log.info("Pembayaran Order #{} dikonfirmasi -> DIPROSES (otomatis ke DALAM_PENGIRIMAN dalam 10 detik)", id);

        scheduler.schedule(() -> {
            orderRepository.findById(id).ifPresent(o -> {
                if (o.getStatus() == OrderStatus.DIPROSES) {
                    o.setStatus(OrderStatus.DALAM_PENGIRIMAN);
                    orderRepository.save(o);
                    log.info("Auto-progress: Order #{} sekarang DALAM_PENGIRIMAN", id);
                }
            });
        }, 10, TimeUnit.SECONDS);

        return saved;
    }

    public Order completeOrder(Long id) {
        Order order = getOrderById(id);
        if (order.getStatus() == OrderStatus.MENUNGGU_PEMBAYARAN) {
            throw new BadRequestException("Selesaikan pembayaran terlebih dahulu.");
        }
        order.setStatus(OrderStatus.SELESAI);
        log.info("Order #{} diterima pelanggan -> SELESAI", id);
        return orderRepository.save(order);
    }

    public Order updateOrderStatus(Long id, OrderStatus newStatus) {
        if (newStatus == null) {
            throw new BadRequestException("Status pesanan baru wajib diisi");
        }
        Order order = getOrderById(id);
        order.setStatus(newStatus);
        return orderRepository.save(order);
    }
}
