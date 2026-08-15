/** Shared UI helpers used across every page. */

function formatMoney(n) {
  const v = Number(n || 0);
  return "$" + v.toFixed(2);
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function formatDateTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

const OrderStatusLabels = {
  Received: "Order Received",
  Preparing: "Preparing",
  Ready: "Ready",
  OutForDelivery: "Out for Delivery",
  Delivered: "Delivered",
  Cancelled: "Cancelled"
};
const OrderStatusOrder = ["Received", "Preparing", "Ready", "OutForDelivery", "Delivered"];

const PaymentMethodLabels = {
  CashOnDelivery: "Cash on Delivery",
  CardVisaMaster: "Credit / Debit Card",
  Bkash: "bKash",
  Nagad: "Nagad",
  Rocket: "Rocket"
};

const PaymentStatusLabels = {
  Pending: "Pending",
  Paid: "Paid",
  Failed: "Failed",
  Refunded: "Refunded"
};

const ReservationStatusLabels = {
  Pending: "Pending",
  Confirmed: "Confirmed",
  Cancelled: "Cancelled"
};

/** Simple emoji placeholder per category, used since no photo library is wired up yet. */
const CategoryEmoji = {
  Japanese: "🍣",
  Chinese: "🥟",
  Thai: "🍛",
  Korean: "🍲",
  Vegetarian: "🥗",
  Dessert: "🍡",
  Beverages: "🥤"
};
function emojiForItem(item) {
  return CategoryEmoji[item.categoryName] || "🍜";
}

function toast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function showError(err, fallback) {
  const msg = (err && err.message) || fallback || "Something went wrong.";
  toast(msg, "error");
  console.error(err);
}

function setLoading(el, isLoading, loadingText = "Loading…") {
  if (!el) return;
  if (isLoading) {
    el.dataset.prevHtml = el.innerHTML;
    el.innerHTML = `<div class="spinner-wrap"><span class="spinner"></span><span>${loadingText}</span></div>`;
  } else if (el.dataset.prevHtml !== undefined) {
    // caller usually overwrites content directly; nothing to do here
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

function stars(rating) {
  const r = Math.round(Number(rating || 0));
  return "★".repeat(r) + "☆".repeat(5 - r);
}
