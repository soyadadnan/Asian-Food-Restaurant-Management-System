document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ active: "" });
  if (!Auth.requireLogin("/profile.html")) return;

  const user = Auth.getUser();
  const root = document.getElementById("profile-root");
  root.innerHTML = `
    <div class="list-card">
      <div class="field"><label>Full Name</label><input value="${escapeHtml(user.fullName)}" disabled /></div>
      <div class="field"><label>Email</label><input value="${escapeHtml(user.email)}" disabled /></div>
      <div class="field"><label>Account Type</label><input value="${escapeHtml(user.role)}" disabled /></div>
      <p style="color:var(--gray-500); font-size:0.85rem;">
        Profile editing isn't available yet — this reflects the info from your account.
      </p>
      <div style="display:flex; gap:10px; margin-top: 10px;">
        <a href="/orders.html" class="btn btn-outline btn-sm">My Orders</a>
        <a href="/reservation.html" class="btn btn-outline btn-sm">My Reservations</a>
        <button class="btn btn-danger btn-sm" id="logout-btn">Logout</button>
      </div>
    </div>
  `;

  document.getElementById("logout-btn").addEventListener("click", () => {
    Auth.logout();
    location.href = "/index.html";
  });
});
