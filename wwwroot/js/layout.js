/**
 * Renders the shared navbar + footer for every customer-facing page.
 * Call renderLayout({ active: 'home' }) once the DOM is ready.
 */
function renderLayout(opts = {}) {
  const { active = "" } = opts;
  const user = Auth.getUser();

  const navLinks = [
    { href: "/index.html", key: "home", label: "Home" },
    { href: "/menu.html", key: "menu", label: "Menu" },
    { href: "/reservation.html", key: "reservation", label: "Reservation" },
    { href: "/track.html", key: "track", label: "Track Order" }
  ];

  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="container header-inner">
      <a href="/index.html" class="brand">
        <span class="brand-icon">🍜</span>
        <span class="brand-text">Asian Food<br><small>RESTAURANT</small></span>
      </a>
      <nav class="main-nav" id="main-nav">
        ${navLinks
          .map(
            (l) =>
              `<a href="${l.href}" class="${active === l.key ? "active" : ""}">${l.label}</a>`
          )
          .join("")}
      </nav>
      <div class="header-actions">
        <a href="/cart.html" class="icon-btn" title="Cart">
          🛒 <span class="cart-badge" id="cart-badge">0</span>
        </a>
        ${
          user
            ? `<div class="user-menu">
                <button class="icon-btn user-btn" id="user-menu-btn">👤 ${escapeHtml(user.fullName.split(" ")[0])}</button>
                <div class="user-dropdown" id="user-dropdown">
                  <a href="/profile.html">My Profile</a>
                  <a href="/orders.html">My Orders</a>
                  <a href="/reservation.html">My Reservations</a>
                  ${user.role === "Admin" ? '<a href="/admin/index.html">Admin Dashboard</a>' : ""}
                  ${user.role === "Salesman" ? '<a href="/salesman/index.html">Salesman Dashboard</a>' : ""}
                  <a href="#" id="logout-link">Logout</a>
                </div>
              </div>`
            : `<a href="/login.html" class="btn btn-outline btn-sm">Login</a>`
        }
        <button class="hamburger" id="hamburger-btn" aria-label="Menu">☰</button>
      </div>
    </div>
  `;
  document.body.prepend(header);

  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="container footer-inner">
      <div class="footer-col">
        <div class="brand footer-brand">
          <span class="brand-icon">🍜</span>
          <span class="brand-text">Asian Food<br><small>RESTAURANT</small></span>
        </div>
        <p>Authentic Asian cuisine, made with fresh ingredients and traditional recipes.</p>
      </div>
      <div class="footer-col">
        <h4>Explore</h4>
        <a href="/index.html">Home</a>
        <a href="/menu.html">Menu</a>
        <a href="/reservation.html">Reservation</a>
        <a href="/track.html">Track Order</a>
      </div>
      <div class="footer-col">
        <h4>Account</h4>
        <a href="/login.html">Login</a>
        <a href="/register.html">Register</a>
        <a href="/orders.html">My Orders</a>
      </div>
      <div class="footer-col">
        <h4>Contact</h4>
        <p>House 15, Road 3, Dhanmondi<br>Dhaka, Bangladesh</p>
        <p>+880 1700-000000</p>
      </div>
    </div>
    <div class="footer-bottom">© ${new Date().getFullYear()} Asian Food Restaurant. All rights reserved.</div>
  `;
  document.body.appendChild(footer);

  document.getElementById("hamburger-btn").addEventListener("click", () => {
    document.getElementById("main-nav").classList.toggle("open");
  });

  const userBtn = document.getElementById("user-menu-btn");
  if (userBtn) {
    userBtn.addEventListener("click", () => {
      document.getElementById("user-dropdown").classList.toggle("open");
    });
    document.getElementById("logout-link").addEventListener("click", (e) => {
      e.preventDefault();
      Auth.logout();
      location.href = "/index.html";
    });
  }

  refreshCartBadge();
}

async function refreshCartBadge() {
  const badge = document.getElementById("cart-badge");
  if (!badge) return;
  if (!Auth.isLoggedIn()) {
    badge.textContent = "0";
    badge.style.display = "none";
    return;
  }
  try {
    const cart = await Api.getCart();
    const count = (cart.items || []).reduce((sum, i) => sum + i.quantity, 0);
    badge.textContent = String(count);
    badge.style.display = count > 0 ? "inline-flex" : "none";
  } catch {
    badge.style.display = "none";
  }
}

document.addEventListener("click", (e) => {
  const dropdown = document.getElementById("user-dropdown");
  const userBtn = document.getElementById("user-menu-btn");
  if (dropdown && !dropdown.contains(e.target) && e.target !== userBtn) {
    dropdown.classList.remove("open");
  }
});
