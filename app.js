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
  document.getElementById("tab-login").classList.toggle("active", isLogin);
  document.getElementById("tab-register").classList.toggle("active", !isLogin);
  document.getElementById("login-form").classList.toggle("hidden", !isLogin);
  document.getElementById("register-form").classList.toggle("hidden", isLogin);
}

function openLoginModal() {
  switchAuthTab("login");
  document.getElementById("login-modal").classList.remove("hidden");
  document.getElementById("login-username").focus();
}

function closeLoginModal() {
  document.getElementById("login-modal").classList.add("hidden");
  document.getElementById("login-form").reset();
  document.getElementById("register-form").reset();
}

function toggleDeliveryAddress() {
  const type = document.getElementById("delivery-type").value;
  const addrInput = document.getElementById("delivery-address");
  const detailInput = document.getElementById("delivery-detail");

  if (type === "PICKUP") {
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
  document.getElementById("btn-auth").classList.toggle("hidden", loggedIn);
  document.getElementById("btn-logout").classList.toggle("hidden", !loggedIn);

  if (loggedIn) {
    document.getElementById("logged-username").textContent = authUser.fullName || authUser.username;
    const nameInput = document.getElementById("customer-name");
    if (nameInput && !nameInput.value) nameInput.value = authUser.fullName || authUser.username;
    fetchOrders();
  } else {
    document.getElementById("orders-list").innerHTML = `
      <div class="empty-state-card">
        <p class="empty-text">Silakan login terlebih dahulu untuk melihat riwayat pesanan.</p>
      </div>`;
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
    
      const customerName = document.getElementById("customer-name").value.trim();
      const phone = document.getElementById("customer-phone").value.trim();
      const deliveryType = document.getElementById("delivery-type").value;
      const rawAddress = document.getElementById("delivery-address").value.trim();
      const rawDetail = document.getElementById("delivery-detail")?.value.trim() || "-";
      const paymentMethod = document.getElementById("payment-method").value;
      const selectedItems = cart.filter(i => i.selected);
    
      if (!customerName) return showToast("Masukkan nama pelanggan terlebih dahulu.", "error");
      if (!phone) return showToast("Masukkan nomor telepon / WhatsApp terlebih dahulu.", "error");
      if (deliveryType === "DELIVERY" && !rawAddress) return showToast("Masukkan alamat pengiriman terlebih dahulu.", "error");
      if (!selectedItems.length) return showToast("Pilih minimal 1 item untuk checkout.", "error");
    
      const deliveryAddress = deliveryType === "PICKUP"
        ? `Pickup di Toko | ${phone} | -`
        : `${rawAddress} | ${phone} | ${rawDetail}`;
    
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
      document.getElementById("delivery-address").value = "";
      if (document.getElementById("delivery-detail")) {
        document.getElementById("delivery-detail").value = "";
      }
    }
    document.getElementById("customer-phone").value = "";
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
    ? "Simulasi QRIS: Scan kode QRIS Cake ‘O lalu klik OK untuk konfirmasi."
    : method === "TRANSFER_BANK"
      ? "Simulasi Transfer BCA 123-456-7890 a.n Cake ‘O. Klik OK jika sudah transfer."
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
    showToast(`Order #${orderId} selesai! Terima kasih sudah berbelanja di Cake ‘O.`, "success");
    fetchOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

const parts = (o.deliveryAddress || "Pickup di Toko").split(" | ");
      const displayAddr = parts[0] || "Pickup di Toko";
      const displayPhone = parts[1] || "-";
      const displayDetail = parts[2] || "-";

      return `
        <article class="order-card" id="order-card-${o.id}">
          <div class="order-summary" onclick="toggleOrderDetail(${o.id})">
            <div class="order-summary-left">
              <span class="order-id">Order #${o.id}</span>
              <span class="order-summary-title">${o.product ? o.product.name : "-"} (x${o.quantity})</span>
            </div>
            <div class="order-summary-right">
              <strong>${formatRupiah(o.totalPrice)}</strong>
              <span class="status-badge status-${displayStatus}">${displayStatus.replace(/_/g, " ")}</span>
              <span class="order-chevron">▼</span>
            </div>
          </div>
          <div class="order-detail hidden">
            <div class="order-detail-item">
              <strong>Pelanggan</strong>
              <span>${o.customerName}</span>
            </div>
            <div class="order-detail-item">
              <strong>No. Telepon / WA</strong>
              <span>${displayPhone}</span>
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
              <span>${displayAddr}</span>
            </div>
            <div class="order-detail-item">
              <strong>Patokan / Detail</strong>
              <span>${displayDetail}</span>
            </div>
            <div class="order-detail-actions">
              ${actionHtml}
            </div>
          </div>
        </article>`;

    container.innerHTML = orders.map(o => {
      let actionHtml = "";
      if (o.status === "MENUNGGU_PEMBAYARAN") {
        actionHtml = `<button class="btn btn-primary btn-sm" onclick="payOrder(${o.id}, '${o.paymentMethod}')">Bayar Sekarang</button>`;
      } else if (o.status !== "SELESAI") {
        actionHtml = `<button class="btn btn-outline btn-sm" onclick="completeOrder(${o.id})">Pesanan Diterima</button>`;
      } else {
        actionHtml = `<span class="muted"><strong>Pesanan Selesai ✓</strong></span>`;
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
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document.getElementById("register-form").addEventListener("submit", handleRegister);

  fetchProducts();
  updateAuthUI();
  showPage("home");
});
