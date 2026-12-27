const API_BASE = "https://kakiku-cakeo-production.up.railway.app";
const SHIPPING_FEE = 15000;
const STATUS_FLOW = ["MENUNGGU_PEMBAYARAN", "DIPROSES", "DALAM_PENGIRIMAN", "SELESAI"];

let products = [];
let cart = JSON.parse(localStorage.getItem("cakeo_cart") || "[]");
let authUser = JSON.parse(localStorage.getItem("cakeo_user") || "null");
let currentCategory = "ALL";
let searchQuery = "";
let ordersAutoRefresh = null;

// === HELPER ===
function formatRupiah(amount) {
  return "Rp" + Number(amount || 0).toLocaleString("id-ID");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function saveCart() {
  localStorage.setItem("cakeo_cart", JSON.stringify(cart));
  updateCartBadge();
}

function getSavedAccounts() {
  return JSON.parse(localStorage.getItem("cakeo_accounts") || "{}");
}

function saveUser(user) {
  authUser = user;
  if (user) {
    localStorage.setItem("cakeo_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("cakeo_user");
  }
  updateAuthUI();
}

// === API REQUEST ===
async function apiRequest(endpoint, options = {}) {
  const isPublicProduct = endpoint.startsWith("/api/products");
  const headers = {
    "Content-Type": "application/json",
    ...(!isPublicProduct && authUser
      ? {
          Authorization: "Basic " + btoa("user:user123"),
          "X-User": authUser.username,
        }
      : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request gagal (${res.status})`;
    try {
      const errData = await res.json();
      errMsg = errData.message || errData.error || errMsg;
    } catch (_) {}
    throw new Error(errMsg);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// === NAVIGATION ===
function showPage(pageId) {
  document.querySelectorAll(".page-section").forEach((el) => el.classList.add("hidden"));
  const target = document.getElementById(pageId);
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === pageId);
  });

  if (pageId === "shop") fetchProducts();
  if (pageId === "cart") renderCart();
  if (pageId === "orders") {
    fetchOrders();
    startOrdersAutoRefresh();
  } else {
    stopOrdersAutoRefresh();
  }
}

function startOrdersAutoRefresh() {
  stopOrdersAutoRefresh();
  ordersAutoRefresh = setInterval(() => {
    if (authUser) fetchOrders(true);
  }, 4000);
}

function stopOrdersAutoRefresh() {
  if (ordersAutoRefresh) {
    clearInterval(ordersAutoRefresh);
    ordersAutoRefresh = null;
  }
}

// === AUTH ===
function updateAuthUI() {
  const btnAuth = document.getElementById("btn-auth");
  const btnLogout = document.getElementById("btn-logout");
  const loggedUsername = document.getElementById("logged-username");
  const customerNameInput = document.getElementById("customer-name");

  if (authUser) {
    if (btnAuth) btnAuth.classList.add("hidden");
    if (btnLogout) btnLogout.classList.remove("hidden");
    if (loggedUsername) loggedUsername.textContent = authUser.fullName || authUser.username;
    if (customerNameInput && !customerNameInput.value && authUser.fullName) {
      customerNameInput.value = authUser.fullName;
    }
  } else {
    if (btnAuth) btnAuth.classList.remove("hidden");
    if (btnLogout) btnLogout.classList.add("hidden");
  }
}

function openLoginModal() {
  const modal = document.getElementById("login-modal");
  if (modal) {
    modal.classList.remove("hidden");
    switchAuthTab("login");
  }
}

function closeLoginModal() {
  const modal = document.getElementById("login-modal");
  if (modal) modal.classList.add("hidden");
}

function switchAuthTab(tab) {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");

  if (tabLogin) tabLogin.classList.toggle("active", tab === "login");
  if (tabRegister) tabRegister.classList.toggle("active", tab === "register");
  if (loginForm) loginForm.classList.toggle("hidden", tab !== "login");
  if (registerForm) registerForm.classList.toggle("hidden", tab !== "register");
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value.trim();
  if (!username || !password) {
    showToast("Isi email dan password terlebih dahulu.", "error");
    return;
  }

  const accounts = getSavedAccounts();
  const fullName = accounts[username]?.fullName || undefined;

  saveUser({ username, fullName });
  closeLoginModal();
  showToast(`Selamat datang, ${fullName || username}!`, "success");
  const ordersSection = document.getElementById("orders");
  if (ordersSection && !ordersSection.classList.contains("hidden")) fetchOrders();
}

function handleRegister(e) {
  e.preventDefault();
  const fullName = document.getElementById("reg-fullname").value.trim();
  const username = document.getElementById("reg-username").value.trim();
  const password = document.getElementById("reg-password").value.trim();
  if (!fullName || !username || !password) {
    showToast("Lengkapi semua data pendaftaran.", "error");
    return;
  }

  const accounts = getSavedAccounts();
  accounts[username] = { fullName, password };
  localStorage.setItem("cakeo_accounts", JSON.stringify(accounts));

  saveUser({ username, fullName });
  closeLoginModal();
  showToast(`Akun ${fullName} berhasil dibuat!`, "success");
}

function handleLogout() {
  saveUser(null);
  stopOrdersAutoRefresh();
  showToast("Berhasil logout.", "info");
  showPage("home");
}

// === PRODUCTS ===
async function fetchProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  try {
    products = await apiRequest("/api/products");
    renderProducts();
  } catch (err) {
    grid.innerHTML = `<p class="empty-text">Gagal memuat produk: ${err.message}</p>`;
  }
}

function setCategory(category) {
  currentCategory = category;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === category);
  });
  renderProducts();
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const filtered = products.filter((p) => {
    const matchCategory = currentCategory === "ALL" || p.category === currentCategory;
    const matchSearch = (p.name || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="empty-text">Produk tidak ditemukan.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (p) => `
      <div class="product-card">
        <div class="product-img-wrap">
          <img src="${p.imageUrl || ""}" alt="${p.name}" loading="lazy" />
        </div>
        <div class="product-body">
          <div class="product-title">${p.name}</div>
          <div class="product-price">${formatRupiah(p.price)}</div>
          <div class="product-meta">
            <span>⭐ ${p.rating ?? 4.8} • Terjual ${p.sold ?? 0}</span>
            <span>Stok: ${p.stock ?? 0}</span>
          </div>
          ${p.diy ? `<div class="muted" style="font-size:0.78rem;font-weight:600;color:var(--pink-dark);">DIY Kit Available</div>` : ""}
          <div class="product-actions">
            <button class="btn btn-primary btn-sm" onclick="addToCart(${p.id})" ${p.stock <= 0 ? "disabled" : ""}>
              ${p.stock <= 0 ? "Stok Habis" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

// === CART ===
function updateCartBadge() {
  const badge = document.getElementById("cart-badge");
  if (!badge) return;
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = totalQty;
}

function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.quantity += 1;
    existing.selected = true;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: 1,
      selected: true,
    });
  }
  saveCart();
  showToast(`${product.name} ditambahkan ke keranjang!`, "success");
}

function toggleCartItem(index) {
  cart[index].selected = !cart[index].selected;
  saveCart();
  renderCart();
}

function toggleSelectAll(checked) {
  cart.forEach((item) => (item.selected = checked));
  saveCart();
  renderCart();
}

function updateQty(index, value) {
  const qty = parseInt(value, 10);
  if (isNaN(qty) || qty < 1) return;
  cart[index].quantity = qty;
  saveCart();
  renderCart();
}

function removeCartItem(index) {
  cart.splice(index, 1);
  saveCart();
  renderCart();
}

function clearCart() {
  cart = [];
  saveCart();
  renderCart();
}

function toggleDeliveryAddress() {
  const deliveryType = document.getElementById("delivery-type");
  const addressInput = document.getElementById("delivery-address");
  const detailInput = document.getElementById("delivery-detail");
  const isDelivery = deliveryType && deliveryType.value === "DELIVERY";

  if (addressInput) {
    addressInput.disabled = !isDelivery;
    if (!isDelivery) addressInput.value = "Pickup di Toko";
    else if (addressInput.value === "Pickup di Toko") addressInput.value = "";
  }
  if (detailInput) {
    detailInput.disabled = !isDelivery;
  }
  updateSummary();
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const selectAll = document.getElementById("select-all-cart");
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `<p class="empty-text">Keranjang masih kosong.</p>`;
    if (selectAll) selectAll.checked = false;
    updateSummary();
    return;
  }

  if (selectAll) selectAll.checked = cart.every((i) => i.selected);

  container.innerHTML = cart
    .map(
      (item, idx) => `
      <div class="cart-item">
        <div class="cart-item-top">
          <label class="checkbox-label">
            <input type="checkbox" ${item.selected ? "checked" : ""} onchange="toggleCartItem(${idx})" />
            <strong>${item.name}</strong>
          </label>
          <button type="button" class="text-danger-btn" onclick="removeCartItem(${idx})">Hapus</button>
        </div>
        <div class="cart-item-controls" style="justify-content: space-between; display: flex; align-items: center; margin-top: 8px;">
          <span class="product-price">${formatRupiah(item.price)}</span>
          <div style="display:flex;align-items:center;gap:8px;">
            <input type="number" min="1" class="qty-input" value="${item.quantity}" onchange="updateQty(${idx}, this.value)" />
            <span class="muted">${formatRupiah(item.price * item.quantity)}</span>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  updateSummary();
}

function updateSummary() {
  const selectedItems = cart.filter((i) => i.selected);
  const totalCount = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = selectedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const deliveryType = document.getElementById("delivery-type");
  const isDelivery = deliveryType && deliveryType.value === "DELIVERY";
  const shipping = selectedItems.length > 0 && isDelivery ? SHIPPING_FEE : 0;
  const grandTotal = subtotal + shipping;

  const countTitle = document.getElementById("cart-count-title");
  const subtotalEl = document.getElementById("cart-subtotal");
  const totalEl = document.getElementById("cart-total");
  const buyCount = document.getElementById("buy-count");

  if (countTitle) countTitle.textContent = totalCount;
  if (subtotalEl) subtotalEl.textContent = formatRupiah(subtotal);
  if (totalEl) totalEl.textContent = formatRupiah(grandTotal);
  if (buyCount) buyCount.textContent = totalCount;
}

async function handleCheckout() {
  if (!authUser) {
    showToast("Silakan masuk/daftar terlebih dahulu untuk checkout.", "info");
    openLoginModal();
    return;
  }

  const selectedItems = cart.filter((i) => i.selected);
  if (selectedItems.length === 0) {
    showToast("Pilih minimal 1 produk di keranjang.", "error");
    return;
  }

  const customerName = document.getElementById("customer-name")?.value.trim() || authUser.fullName || authUser.username;
  const deliveryType = document.getElementById("delivery-type")?.value || "PICKUP";
  const customerPhone = document.getElementById("customer-phone")?.value.trim() || "-";
  const deliveryAddress = document.getElementById("delivery-address")?.value.trim() || "Pickup di Toko";
  const deliveryDetail = document.getElementById("delivery-detail")?.value.trim() || "";
  const paymentMethod = document.getElementById("payment-method")?.value || "QRIS";

  const fullAddress =
    deliveryType === "DELIVERY"
      ? `${deliveryAddress}${deliveryDetail ? " (" + deliveryDetail + ")" : ""} | Telp: ${customerPhone}`
      : `Pickup di Toko | Telp: ${customerPhone}`;

  const payload = {
    customerName,
    deliveryMethod: deliveryType,
    deliveryAddress: fullAddress,
    paymentMethod,
    items: selectedItems.map((i) => ({
      productId: i.id,
      quantity: i.quantity,
    })),
  };

  try {
    await apiRequest("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    cart = cart.filter((i) => !i.selected);
    saveCart();
    showToast("Pesanan berhasil dibuat!", "success");
    showPage("orders");
  } catch (err) {
    showToast(`Gagal checkout: ${err.message}`, "error");
  }
}

// === ORDERS ===
async function fetchOrders(silent = false) {
  const list = document.getElementById("orders-list");
  if (!list) return;

  if (!authUser) {
    list.innerHTML = `<div class="empty-state-card"><p class="empty-text">Silakan login terlebih dahulu untuk melihat riwayat pesanan.</p></div>`;
    return;
  }

  try {
    const orders = await apiRequest("/api/orders");
    if (!orders || orders.length === 0) {
      list.innerHTML = `<div class="empty-state-card"><p class="empty-text">Belum ada pesanan.</p></div>`;
      return;
    }

    list.innerHTML = orders
      .slice()
      .reverse()
      .map((order) => {
        const status = order.status || "MENUNGGU_PEMBAYARAN";
        const currentIdx = STATUS_FLOW.indexOf(status);
        const nextStatus = currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIdx + 1] : null;
        const itemsText = Array.isArray(order.items)
          ? order.items.map((i) => `${i.productName || i.name || "Produk"} (x${i.quantity})`).join(", ")
          : "-";

        return `
        <div class="order-card" id="order-card-${order.id}">
          <div class="order-summary" onclick="document.getElementById('order-card-${order.id}').classList.toggle('open')">
            <div class="order-summary-left">
              <span class="order-id">#${order.id}</span>
              <span>${itemsText}</span>
            </div>
            <div class="order-summary-right">
              <strong>${formatRupiah(order.totalPrice || order.totalAmount || 0)}</strong>
              <span class="status-badge status-${status}">${status.replace(/_/g, " ")}</span>
              <span class="order-chevron">▼</span>
            </div>
          </div>
          <div class="order-detail">
            <div class="order-detail-item">
              <strong>Pelanggan</strong>
              <span>${order.customerName || authUser.fullName || authUser.username}</span>
            </div>
            <div class="order-detail-item">
              <strong>Pengiriman</strong>
              <span>${order.deliveryMethod || "-"} — ${order.deliveryAddress || "-"}</span>
            </div>
            <div class="order-detail-item">
              <strong>Pembayaran</strong>
              <span>${order.paymentMethod || "-"}</span>
            </div>
            ${
              nextStatus
                ? `<div class="order-detail-actions">
                    <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); advanceOrderStatus(${order.id}, '${nextStatus}')">
                      Update ke ${nextStatus.replace(/_/g, " ")}
                    </button>
                  </div>`
                : ""
            }
          </div>
        </div>`;
      })
      .join("");
  } catch (err) {
    if (!silent) {
      list.innerHTML = `<div class="empty-state-card"><p class="empty-text">Terjadi kesalahan: ${err.message}</p></div>`;
    }
  }
}

async function advanceOrderStatus(orderId, nextStatus) {
  try {
    await apiRequest(`/api/orders/${orderId}/status?status=${encodeURIComponent(nextStatus)}`, {
      method: "POST",
    });
    showToast(`Status pesanan #${orderId} diperbarui ke ${nextStatus.replace(/_/g, " ")}`, "success");
    fetchOrders();
  } catch (err) {
    showToast(`Terjadi kesalahan: ${err.message}`, "error");
  }
}

// === INIT ===
document.addEventListener("DOMContentLoaded", () => {
  updateAuthUI();
  updateCartBadge();

  const searchInput = document.getElementById("search-input");
  const searchBtn = document.getElementById("search-btn");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }
  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      if (searchInput) {
        searchQuery = searchInput.value;
        showPage("shop");
        renderProducts();
      }
    });
  }

  const loginForm = document.getElementById("login-form");
  if (loginForm) loginForm.addEventListener("submit", handleLogin);

  const registerForm = document.getElementById("register-form");
  if (registerForm) registerForm.addEventListener("submit", handleRegister);

  fetchProducts();
  toggleDeliveryAddress();
  showPage("home");
});
