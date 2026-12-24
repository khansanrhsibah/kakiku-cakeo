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

// === Fallback Auto-Progress Demo (LocalStorage) ===
function getForcedShippingOrders() {
  try {
    return JSON.parse(localStorage.getItem("cakeo_shipping_orders") || "[]");
  } catch {
    return [];
  }
}

function markOrderAsShippingLocal(orderId) {
  const list = getForcedShippingOrders();
  if (!list.includes(orderId)) {
    list.push(orderId);
    localStorage.setItem("cakeo_shipping_orders", JSON.stringify(list));
  }
}

function removeOrderFromShippingLocal(orderId) {
  const list = getForcedShippingOrders().filter(id => id !== orderId);
  localStorage.setItem("cakeo_shipping_orders", JSON.stringify(list));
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
  if (type === "PICKUP") {
    addrInput.value = "Pickup di Toko";
    addrInput.disabled = true;
  } else {
    addrInput.value = "";
    addrInput.disabled = false;
  }
}

function
