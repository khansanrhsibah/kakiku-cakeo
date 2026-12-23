const API_BASE = "https://kakiku-cakeo-production.up.railway.app";

let authUser = null; // { username, password, role }
let currentCategory = "ALL";
let products = [];
let cart = [];
let wishlist = [];

function getAuthHeader() {
  if (!authUser) return null;
  return "Basic " + btoa(`${authUser.username}:${authUser.password}`);
}

function isAdmin() {
  return authUser && authUser.role === "ADMIN";
}

function formatRupiah(amount) {
  return "Rp" + Number(amount || 0).toLocaleString("id-ID");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// === Navigasi Halaman Terpisah (SPA) ===
function showPage(pageId) {
  document.querySelectorAll(".page-section").forEach(sec => sec.classList.add("hidden"));
  const target = document.getElementById(pageId);
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === pageId);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });

  if (pageId === "shop") fetchProducts();
  if (pageId === "orders" && authUser) fetchOrders();
}

async function apiRequest(endpoint, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const authHeader = getAuthHeader();
  if (authHeader) headers["Authorization"] = authHeader;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  if (!res.ok) {
    let msg = `Request gagal (${res.status})`;
    try {
      const err = await res.json();
      msg = err.message || err.error || msg;
    } catch (_) {
      if (res.status === 401) msg = "Username atau password salah (401).";
      if (res.status === 403) msg = "Akses ditolak (403): Fitur khusus ADMIN.";
    }
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

// === Modal Login & Logout ===
function openLoginModal() {
  document.getElementById("login-modal").classList.remove("hidden");
  document.getElementById("login-username").focus();
}

function closeLoginModal() {
  document.getElementById("login-modal").classList.add("hidden");
  document.getElementById("login-form").reset();
}

function toggleOrderDetail(orderId) {
  const card = document.getElementById(`order-card-${orderId}`);
  if (!card) return;
  card.classList.toggle("open");
  const detail = card.querySelector(".order-detail");
  if (detail) detail.classList.toggle("hidden");
}

function updateAuthUI() {
  const loggedIn = authUser !== null;
  document.getElementById("btn-auth").classList.toggle("hidden", loggedIn);
  document.getElementById("btn-logout").classList.toggle("hidden", !loggedIn);
  if (loggedIn) {
    document.getElementById("logged-username").textContent = authUser.username;
  }

  document.getElementById("admin-panel").classList.toggle("hidden", !isAdmin());
  renderProducts();

  if (loggedIn) {
    fetchOrders();
  } else {
    document.getElementById("orders-list").innerHTML = `
      <div class="empty-state-card">
        <p class="empty-text">Silakan login terlebih dahulu untuk melihat riwayat pesanan.</p>
      </div>`;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;
  const testHeader = "Basic " + btoa(`${username}:${password}`);

  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      headers: { "Authorization": testHeader }
    });
    if (res.status === 401) throw new Error("Username atau password salah!");
    if (!res.ok) throw new Error("Gagal login ke server.");

    const role = username.toLowerCase() === "admin" ? "ADMIN" : "USER";
    authUser = { username, password, role };
    closeLoginModal();
    updateAuthUI();
    showToast(`Berhasil login sebagai ${username} (${role})`, "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

function handleLogout() {
  authUser = null;
  updateAuthUI();
  showToast("Berhasil logout.", "info");
}

// === Produk & Filter ===
function setCategory(category) {
  currentCategory = category;
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.category === category);
  });
  fetchProducts();
}

async function fetchProducts() {
  const search = document.getElementById("search-input").value.trim();
  const params = new URLSearchParams();
  if (currentCategory !== "ALL") params.append("category", currentCategory);
  if (search) params.append("search", search);

  try {
    const query = params.toString() ? `?${params.toString()}` : "";
    products = await apiRequest(`/api/products${query}`);
    renderProducts();
  } catch (err) {
    showToast(err.message, "error");
    document.getElementById("product-grid").innerHTML = `<p class="empty-text">${err.message}</p>`;
  }
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  if (!products.length) {
    grid.innerHTML = `<p class="empty-text">Produk tidak ditemukan.</p>`;
    return;
  }

  const adminMode = isAdmin();
  grid.innerHTML = products.map(p => `
    <article class="product-card">
      <div class="product-img-wrap">
        <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'}" alt="${p.name}" />
      </div>
      <div class="product-body">
        <div class="product-title-row">
          <h3 class="product-title">${p.name}</h3>
          ${p.isDiy ? `<span class="badge-diy">DIY</span>` : ""}
        </div>
        <div class="product-price">${formatRupiah(p.price)}</div>
        <div class="product-meta">
          <span>⭐ ${p.rating ?? 0} | Sold ${p.soldCount ?? 0}</span>
          <span>Stok: ${p.stock}</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-primary" onclick="addToCart(${p.id})">+ Cart</button>
          <button class="btn btn-outline" onclick="addToWishlist(${p.id})">Wishlist</button>
        </div>
        ${adminMode ? `<button class="btn-danger" style="margin-top:6px;" onclick="deleteProduct(${p.id})">Hapus (Admin)</button>` : ""}
      </div>
    </article>
  `).join("");
}

async function handleAddProduct(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById("prod-name").value.trim(),
    category: document.getElementById("prod-category").value,
    price: Number(document.getElementById("prod-price").value),
    stock: Number(document.getElementById("prod-stock").value),
    imageUrl: document.getElementById("prod-image").value.trim() || "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=600",
    isDiy: document.getElementById("prod-is-diy").checked,
    rating: 5.0,
    soldCount: 0
  };
  try {
    await apiRequest("/api/products", { method: "POST", body: JSON.stringify(payload) });
    showToast("Produk berhasil ditambahkan!", "success");
    document.getElementById("add-product-form").reset();
    fetchProducts();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteProduct(id) {
  if (!confirm("Hapus produk ini?")) return;
  try {
    await apiRequest(`/api/products/${id}`, { method: "DELETE" });
    showToast("Produk dihapus.", "success");
    fetchProducts();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// === Cart & Wishlist ===
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(i => i.product.id === productId);
  if (existing) existing.quantity += 1;
  else cart.push({ product, quantity: 1, notes: "", selected: true });
  showToast(`${product.name} ditambahkan ke Cart`, "success");
  renderCart();
}

function addToWishlist(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  if (!wishlist.some(p => p.id === productId)) {
    wishlist.push(product);
    showToast(`${product.name} ditambahkan ke Wishlist`, "info");
    renderWishlist();
  } else {
    showToast("Produk sudah ada di Wishlist", "info");
  }
}

function toggleSelectAll(checked) {
  cart.forEach(i => (i.selected = checked));
  renderCart();
}

function toggleItemSelect(productId, checked) {
  const item = cart.find(i => i.product.id === productId);
  if (item) item.selected = checked;
  renderCart();
}

function updateCartQty(productId, value) {
  const item = cart.find(i => i.product.id === productId);
  if (item) {
    item.quantity = Math.max(1, Number(value) || 1);
    renderCart();
  }
}

function updateCartNotes(productId, value) {
  const item = cart.find(i => i.product.id === productId);
  if (item) item.notes = value;
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.product.id !== productId);
  renderCart();
}

function clearCart() {
  cart = [];
  renderCart();
}

function removeFromWishlist(productId) {
  wishlist = wishlist.filter(p => p.id !== productId);
  renderWishlist();
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const selectedItems = cart.filter(i => i.selected);
  const totalQty = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = selectedItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);

  document.getElementById("cart-badge").textContent = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById("cart-count-title").textContent = totalQty;
  document.getElementById("buy-count").textContent = totalQty;
  document.getElementById("cart-subtotal").textContent = formatRupiah(totalPrice);
  document.getElementById("cart-total").textContent = formatRupiah(totalPrice);

  if (!cart.length) {
    container.innerHTML = `<p class="empty-text">Keranjang masih kosong.</p>`;
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-top">
        <label class="checkbox-label">
          <input type="checkbox" ${item.selected ? "checked" : ""} onchange="toggleItemSelect(${item.product.id}, this.checked)" />
          <div>
            <strong>${item.product.name}</strong> ${item.product.isDiy ? `<span class="badge-diy">DIY</span>` : ""}
            <div class="muted" style="font-size:0.8rem;">${formatRupiah(item.product.price)}</div>
          </div>
        </label>
        <div class="cart-item-controls">
          <input type="number" class="qty-input" min="1" value="${item.quantity}" onchange="updateCartQty(${item.product.id}, this.value)" />
          <button class="btn-danger" onclick="removeFromCart(${item.product.id})">✕</button>
        </div>
      </div>
      <input type="text" class="form-input" placeholder="Add Notes (misal: tulisan di Bento Cake)" value="${item.notes}" oninput="updateCartNotes(${item.product.id}, this.value)" />
    </div>
  `).join("");
}

function renderWishlist() {
  const container = document.getElementById("wishlist-items-container");
  document.getElementById("wishlist-count-title").textContent = wishlist.length;
  if (!wishlist.length) {
    container.innerHTML = `<p class="empty-text">Belum ada produk di wishlist.</p>`;
    return;
  }
  container.innerHTML = wishlist.map(p => `
    <div class="card-panel" style="padding:14px;">
      <div class="product-title-row">
        <strong>${p.name}</strong>
        ${p.isDiy ? `<span class="badge-diy">DIY</span>` : ""}
      </div>
      <div class="product-price" style="margin:6px 0;">${formatRupiah(p.price)}</div>
      <div class="product-actions">
        <button class="btn btn-primary" onclick="addToCart(${p.id})">Add to cart</button>
        <button class="btn-danger" onclick="removeFromWishlist(${p.id})">✕</button>
      </div>
    </div>
  `).join("");
}

// === Checkout, Bayar & Selesaikan Pesanan ===
async function handleCheckout() {
  if (!authUser) {
    showToast("Silakan login terlebih dahulu untuk checkout.", "info");
    return openLoginModal();
  }
  const customerName = document.getElementById("customer-name").value.trim();
  const deliveryAddress = document.getElementById("delivery-address").value.trim();
  const paymentMethod = document.getElementById("payment-method").value;
  const selectedItems = cart.filter(i => i.selected);

  if (!customerName) return showToast("Masukkan nama pelanggan terlebih dahulu.", "error");
  if (!selectedItems.length) return showToast("Pilih minimal 1 item untuk checkout.", "error");

  try {
    for (const item of selectedItems) {
      await apiRequest("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          productId: item.product.id,
          quantity: item.quantity,
          notes: item.notes,
          deliveryAddress,
          paymentMethod
        })
      });
    }
    showToast("Checkout berhasil! Silakan klik 'Bayar Sekarang' di halaman Orders.", "success");
    cart = cart.filter(i => !i.selected);
    document.getElementById("customer-name").value = "";
    document.getElementById("delivery-address").value = "";
    renderCart();
    fetchProducts();
    fetchOrders();
    showPage("orders");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function payOrder(orderId, method) {
  const info = method === "QRIS"
    ? "Simulasi QRIS: Scan kode QRIS Kakiku Cake 'O lalu klik OK untuk konfirmasi."
    : method === "TRANSFER_BANK"
      ? "Simulasi Transfer BCA 123-456-7890 a.n Kakiku Cake 'O. Klik OK jika sudah transfer."
      : "Metode COD dipilih. Klik OK untuk mengonfirmasi pesanan.";
  if (!confirm(info)) return;

  try {
    await apiRequest(`/api/orders/${orderId}/pay`, { method: "PATCH" });
    showToast(`Pembayaran Order #${orderId} berhasil! Status: DIPROSES`, "success");
    fetchOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function completeOrder(orderId) {
  if (!confirm("Konfirmasi pesanan sudah diterima?")) return;
  try {
    await apiRequest(`/api/orders/${orderId}/complete`, { method: "PATCH" });
    showToast(`Order #${orderId} selesai! Terima kasih sudah berbelanja.`, "success");
    fetchOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function fetchOrders() {
  const container = document.getElementById("orders-list");
  const adminMode = isAdmin();

  try {
    const orders = await apiRequest("/api/orders");
    if (!orders || !orders.length) {
      container.innerHTML = `
        <div class="empty-state-card">
          <div style="font-size:2rem; margin-bottom:6px;">🧁</div>
          <strong>Belum ada pesanan</strong>
          <p class="muted" style="margin:4px 0 14px;">Yuk pilih kue favoritmu dulu di katalog Products!</p>
          <button class="btn btn-primary btn-sm" onclick="showPage('shop')">Lihat Produk</button>
        </div>`;
      return;
    }

    container.innerHTML = orders.map(o => {
      let actionHtml = "";
      if (o.status === "MENUNGGU_PEMBAYARAN") {
        actionHtml = `<button class="btn btn-primary btn-sm" onclick="payOrder(${o.id}, '${o.paymentMethod}')">Bayar Sekarang</button>`;
      } else if (o.status !== "SELESAI") {
        actionHtml = `<button class="btn btn-outline btn-sm" onclick="completeOrder(${o.id})">Pesanan Diterima</button>`;
      } else {
        actionHtml = `<span class="muted"><strong>Pesanan Selesai ✓</strong></span>`;
      }

      if (adminMode) {
        actionHtml += `
          <select class="status-select" onchange="updateOrderStatus(${o.id}, this.value)">
            <option value="MENUNGGU_PEMBAYARAN" ${o.status === "MENUNGGU_PEMBAYARAN" ? "selected" : ""}>MENUNGGU_PEMBAYARAN</option>
            <option value="DIPROSES" ${o.status === "DIPROSES" ? "selected" : ""}>DIPROSES</option>
            <option value="DALAM_PENGIRIMAN" ${o.status === "DALAM_PENGIRIMAN" ? "selected" : ""}>DALAM_PENGIRIMAN</option>
            <option value="SELESAI" ${o.status === "SELESAI" ? "selected" : ""}>SELESAI</option>
          </select>`;
      }

      return `
        <article class="order-card" id="order-card-${o.id}">
          <div class="order-summary" onclick="toggleOrderDetail(${o.id})">
            <div class="order-summary-left">
              <span class="order-id">Order #${o.id}</span>
              <span class="order-summary-title">${o.product ? o.product.name : "-"} (x${o.quantity})</span>
            </div>
            <div class="order-summary-right">
              <strong>${formatRupiah(o.totalPrice)}</strong>
              <span class="status-badge status-${o.status}">${o.status.replace(/_/g, " ")}</span>
              <span class="order-chevron">▼</span>
            </div>
          </div>
          <div class="order-detail hidden">
            <div class="order-detail-item">
              <strong>Pelanggan</strong>
              <span>${o.customerName}</span>
            </div>
            <div class="order-detail-item">
              <strong>Metode Pembayaran</strong>
              <span>${o.paymentMethod || "-"}</span>
            </div>
            <div class="order-detail-item">
              <strong>Catatan (Add Notes)</strong>
              <span>${o.notes || "-"}</span>
            </div>
            <div class="order-detail-item">
              <strong>Alamat / Pickup</strong>
              <span>${o.deliveryAddress || "Pickup di Toko"}</span>
            </div>
            <div class="order-detail-actions">
              ${actionHtml}
            </div>
          </div>
        </article>`;
    }).join("");
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state-card">
        <p class="empty-text">${err.message}</p>
      </div>`;
  }
}

async function updateOrderStatus(orderId, status) {
  try {
    await apiRequest(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
    showToast(`Order #${orderId} diubah ke ${status.replace(/_/g, " ")}`, "success");
    fetchOrders();
  } catch (err) {
    showToast(err.message, "error");
    fetchOrders();
  }
}

// === Inisialisasi ===
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("search-btn").addEventListener("click", () => {
    showPage("shop");
    fetchProducts();
  });
  document.getElementById("search-input").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      showPage("shop");
      fetchProducts();
    }
  });
  document.getElementById("add-product-form").addEventListener("submit", handleAddProduct);
  document.getElementById("login-form").addEventListener("submit", handleLogin);

  fetchProducts();
  updateAuthUI();
  showPage("home");
});
