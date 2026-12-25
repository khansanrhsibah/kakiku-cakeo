const API_BASE = "https://kakiku-cakeo-production.up.railway.app";

let authUser = null; // { username, fullName, role }
let currentCategory = "ALL";
let products = [];
let cart = [];

function formatRupiah(amount) {
  return "Rp" + Number(amount || 0).toLocaleString("id-ID");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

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

// === Simpan Akun Pelanggan Sementara di Browser (LocalStorage) ===
function getRegisteredUsers() {
  try {
    return JSON.parse(localStorage.getItem("cakeo_users") || "[]");
  } catch {
    return [];
  }
}

function saveRegisteredUsers(users) {
  localStorage.setItem("cakeo_users", JSON.stringify(users));
}

async function apiRequest(endpoint, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    // Di belakang layar tetap kirim Basic Auth pelanggan agar Railway tidak error 401
    ...(authUser ? { "Authorization": "Basic " + btoa("user:user123") } : {}),
    ...(options.headers || {})
  };
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

  if (!res.ok) {
    let msg = `Request gagal (${res.status})`;
    try {
      const err = await res.json();
      msg = err.message || err.error || msg;
    } catch (_) {}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

// === Modal Masuk & Daftar ===
function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("tab-login")?.classList.toggle("active", isLogin);
  document.getElementById("tab-register")?.classList.toggle("active", !isLogin);
  document.getElementById("login-form")?.classList.toggle("hidden", !isLogin);
  document.getElementById("register-form")?.classList.toggle("hidden", isLogin);
}

function openLoginModal() {
  switchAuthTab("login");
  document.getElementById("login-modal")?.classList.remove("hidden");
  document.getElementById("login-username")?.focus();
}

function closeLoginModal() {
  document.getElementById("login-modal")?.classList.add("hidden");
  document.getElementById("login-form")?.reset();
  document.getElementById("register-form")?.reset();
}

function toggleDeliveryAddress() {
  const typeEl = document.getElementById("delivery-type");
  const addrInput = document.getElementById("delivery-address");
  const detailInput = document.getElementById("delivery-detail");
  if (!typeEl || !addrInput) return;

  if (typeEl.value === "PICKUP") {
    addrInput.value = "Pickup di Toko";
    addrInput.disabled = true;
    if (detailInput) {
      detailInput.value = "-";
      detailInput.disabled = true;
    }
  } else {
    addrInput.value = "";
    addrInput.disabled = false;
    if (detailInput) {
      detailInput.value = "";
      detailInput.disabled = false;
    }
  }
}

function updateAuthUI() {
  const loggedIn = authUser !== null;
  document.getElementById("btn-auth")?.classList.toggle("hidden", loggedIn);
  document.getElementById("btn-logout")?.classList.toggle("hidden", !loggedIn);

  if (loggedIn) {
    const usernameEl = document.getElementById("logged-username");
    if (usernameEl) usernameEl.textContent = authUser.fullName || authUser.username;
    const nameInput = document.getElementById("customer-name");
    if (nameInput && !nameInput.value) nameInput.value = authUser.fullName || authUser.username;
    fetchOrders();
  } else {
    const ordersList = document.getElementById("orders-list");
    if (ordersList) {
      ordersList.innerHTML = `
        <div class="empty-state-card">
          <p class="empty-text">Silakan login terlebih dahulu untuk melihat riwayat pesanan.</p>
        </div>`;
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const fullName = document.getElementById("reg-fullname").value.trim();
  const username = document.getElementById("reg-username").value.trim();
  const password = document.getElementById("reg-password").value;

  if (!fullName || !username || password.length < 6) {
    return showToast("Nama, username wajib diisi & password minimal 6 karakter.", "error");
  }

  const users = getRegisteredUsers();
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return showToast("Username sudah terdaftar, silakan langsung Masuk.", "error");
  }

  users.push({ fullName, username, password });
  saveRegisteredUsers(users);

  authUser = { username, fullName, role: "USER" };
  closeLoginModal();
  updateAuthUI();
  showToast(`Akun berhasil dibuat! Selamat datang di Cake ‘O, ${fullName}.`, "success");
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;

  const users = getRegisteredUsers();
  const found = users.find(
    u => u.username.toLowerCase() === username.toLowerCase() && u.password === password
  );

  if (found) {
    authUser = { username: found.username, fullName: found.fullName, role: "USER" };
  } else if (username.toLowerCase() === "user" && password === "user123") {
    authUser = { username: "user", fullName: "Pelanggan Cake ‘O", role: "USER" };
  } else {
    return showToast("Username atau password salah. Silakan daftar jika belum punya akun.", "error");
  }

  closeLoginModal();
  updateAuthUI();
  showToast(`Berhasil masuk sebagai ${authUser.fullName}`, "success");
}

function handleLogout() {
  authUser = null;
  updateAuthUI();
  showToast("Berhasil logout.", "info");
}

// === Produk ===
function setCategory(category) {
  currentCategory = category;
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.category === category);
  });
  fetchProducts();
}

async function fetchProducts() {
  const search = document.getElementById("search-input")?.value.trim() || "";
  const params = new URLSearchParams();
  if (currentCategory !== "ALL") params.append("category", currentCategory);
  if (search) params.append("search", search);

  try {
    const query = params.toString() ? `?${params.toString()}` : "";
    products = await apiRequest(`/api/products${query}`);
    renderProducts();
  } catch (err) {
    showToast(err.message, "error");
    const grid = document.getElementById("product-grid");
    if (grid) grid.innerHTML = `<p class="empty-text">${err.message}</p>`;
  }
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  if (!products.length) {
    grid.innerHTML = `<p class="empty-text">Produk tidak ditemukan.</p>`;
    return;
  }

  grid.innerHTML = products.map(p => `
    <article class="product-card">
      <div class="product-img-wrap">
        <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'}" alt="${p.name}" />
      </div>
      <div class="product-body">
        <div class="product-title-row">
          <h3 class="product-title">${p.name}</h3>
        </div>
        <div class="product-price">${formatRupiah(p.price)}</div>
        <div class="product-meta">
          <span>⭐ ${p.rating ?? 0} | Sold ${p.soldCount ?? 0}</span>
          <span>Stok: ${p.stock}</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-primary" onclick="addToCart(${p.id})">+ Add to Cart</button>
        </div>
      </div>
    </article>
  `).join("");
}

// === Cart ===
function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(i => i.product.id === productId);
  if (existing) existing.quantity += 1;
  else cart.push({ product, quantity: 1, notes: "", selected: true });
  showToast(`${product.name} ditambahkan ke Cart`, "success");
  renderCart();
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

function renderCart() {
  const container = document.getElementById("cart-items-container");
  if (!container) return;

  const selectedItems = cart.filter(i => i.selected);
  const totalQty = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = selectedItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);

  const badgeEl = document.getElementById("cart-badge");
  const countTitleEl = document.getElementById("cart-count-title");
  const buyCountEl = document.getElementById("buy-count");
  const subtotalEl = document.getElementById("cart-subtotal");
  const totalEl = document.getElementById("cart-total");

  if (badgeEl) badgeEl.textContent = cart.reduce((s, i) => s + i.quantity, 0);
  if (countTitleEl) countTitleEl.textContent = totalQty;
  if (buyCountEl) buyCountEl.textContent = totalQty;
  if (subtotalEl) subtotalEl.textContent = formatRupiah(totalPrice);
  if (totalEl) totalEl.textContent = formatRupiah(totalPrice);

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
            <strong>${item.product.name}</strong>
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

// === Checkout & Orders ===
function toggleOrderDetail(orderId) {
  const card = document.getElementById(`order-card-${orderId}`);
  if (!card) return;
  card.classList.toggle("open");
  const detail = card.querySelector(".order-detail");
  if (detail) detail.classList.toggle("hidden");
}

async function handleCheckout() {
  if (!authUser) {
    showToast("Silakan masuk atau daftar terlebih dahulu untuk checkout.", "info");
    return openLoginModal();
  }

  const customerName = document.getElementById("customer-name")?.value.trim() || "";
  const phoneEl = document.getElementById("customer-phone");
  const phone = phoneEl ? phoneEl.value.trim() : "";
  const deliveryType = document.getElementById("delivery-type")?.value || "PICKUP";
  const rawAddress = document.getElementById("delivery-address")?.value.trim() || "";
  const rawDetail = document.getElementById("delivery-detail")?.value.trim() || "-";
  const paymentMethod = document.getElementById("payment-method")?.value || "QRIS";
  const selectedItems = cart.filter(i => i.selected);

  if (!customerName) return showToast("Masukkan nama pelanggan terlebih dahulu.", "error");
  if (phoneEl && !phone) return showToast("Masukkan nomor telepon / WhatsApp terlebih dahulu.", "error");
  if (deliveryType === "DELIVERY" && !rawAddress) return showToast("Masukkan alamat pengiriman terlebih dahulu.", "error");
  if (!selectedItems.length) return showToast("Pilih minimal 1 item untuk checkout.", "error");

  const deliveryAddress = deliveryType === "PICKUP"
    ? `Pickup di Toko | ${phone || "-"} | -`
    : `${rawAddress} | ${phone || "-"} | ${rawDetail}`;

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
    if (deliveryType === "DELIVERY") {
      const addrEl = document.getElementById("delivery-address");
      const detailEl = document.getElementById("delivery-detail");
      if (addrEl) addrEl.value = "";
      if (detailEl) detailEl.value = "";
    }
    if (phoneEl) phoneEl.value = "";
    renderCart();
    fetchProducts();
    fetchOrders();
    showPage("orders");
  } catch (err) {
    showToast(err.message, "error");
