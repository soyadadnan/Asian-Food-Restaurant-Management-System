const ADMIN_NAV = [
  { href: "/admin/index.html", key: "dashboard", icon: "📊", label: "Dashboard" },
  { href: "/admin/categories.html", key: "categories", icon: "🗂️", label: "Categories" },
  { href: "/admin/menu-items.html", key: "menu-items", icon: "🍜", label: "Menu Items" },
  { href: "/admin/orders.html", key: "orders", icon: "🧾", label: "Orders" },
  { href: "/admin/customers.html", key: "customers", icon: "👥", label: "Customers" },
  { href: "/admin/salesmen.html", key: "salesmen", icon: "🧑‍💼", label: "Salesmen" },
  { href: "/admin/reservations.html", key: "reservations", icon: "📅", label: "Reservations" },
  { href: "/admin/coupons.html", key: "coupons", icon: "🏷️", label: "Coupons" },
  { href: "/admin/reviews.html", key: "reviews", icon: "⭐", label: "Reviews" }
];

/** Renders the admin shell (sidebar + topbar) and guards the page to Admin-only. */
function renderAdminLayout({ active, title }) {
  if (!Auth.requireRole("Admin", "/login.html")) return false;

  const user = Auth.getUser();
  const shell = document.createElement("div");
  shell.className = "admin-shell";

  const sidebar = document.createElement("aside");
  sidebar.className = "admin-sidebar";
  sidebar.id = "admin-sidebar";
  sidebar.innerHTML = `
    <div class="admin-brand">
      <span class="ico">🍜</span>
      <span>Asian Food<br><small>ADMIN PANEL</small></span>
    </div>
    <div class="admin-nav-label">Management</div>
    ${ADMIN_NAV.map(
      (item) =>
        `<a href="${item.href}" class="admin-link ${active === item.key ? "active" : ""}">
           <span class="ico">${item.icon}</span> ${item.label}
         </a>`
    ).join("")}
    <div class="admin-nav-label">Account</div>
    <a href="/index.html" class="admin-link"><span class="ico">🏠</span> View Site</a>
    <a href="#" class="admin-link" id="admin-logout-link"><span class="ico">🚪</span> Logout</a>
  `;

  const main = document.createElement("div");
  main.className = "admin-main";
  main.innerHTML = `
    <div class="admin-topbar">
      <div style="display:flex; align-items:center; gap:12px;">
        <button class="mobile-menu-btn" id="admin-menu-btn">☰</button>
        <h1>${escapeHtml(title || "Dashboard")}</h1>
      </div>
      <div class="admin-topbar-actions">
        <div class="admin-avatar">
          <span class="circle">${escapeHtml(user.fullName[0] || "A")}</span>
          <span>${escapeHtml(user.fullName)}</span>
        </div>
      </div>
    </div>
    <div class="admin-content" id="admin-content"></div>
  `;

  shell.appendChild(sidebar);
  shell.appendChild(main);
  document.body.appendChild(shell);

  document.getElementById("admin-menu-btn").addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });
  document.getElementById("admin-logout-link").addEventListener("click", (e) => {
    e.preventDefault();
    Auth.logout();
    location.href = "/index.html";
  });

  return true;
}

function adminContent() {
  return document.getElementById("admin-content");
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}
function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}
