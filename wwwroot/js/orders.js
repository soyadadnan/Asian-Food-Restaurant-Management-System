document.addEventListener("DOMContentLoaded", async () => {
  renderLayout({ active: "" });
  if (!Auth.requireLogin("/orders.html")) return;

  const root = document.getElementById("orders-root");
  try {
    const orders = await Api.getMyOrders();
    root.innerHTML = orders.length
      ? orders.map(orderCard).join("")
      : `<div class="empty-state"><div class="ico">🧾</div>You haven't placed any orders yet.
          <div style="margin-top:16px;"><a href="/menu.html" class="btn btn-primary">Browse Menu</a></div>
        </div>`;
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load your orders.</div>`;
    showError(err, "Could not load your orders.");
  }
});

function orderCard(order) {
  return `
    <div class="list-card">
      <div class="list-card-head">
        <div>
          <strong>#${escapeHtml(order.orderNumber)}</strong>
          <div style="color:var(--gray-500); font-size:0.82rem;">${formatDateTime(order.placedAt)}</div>
        </div>
        <span class="pill pill-${order.status.toLowerCase()}">${OrderStatusLabels[order.status] || order.status}</span>
      </div>
      <div style="color:var(--gray-700); font-size:0.9rem; margin-bottom:10px;">
        ${order.items.map((i) => `${escapeHtml(i.itemName)} × ${i.quantity}`).join(", ")}
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="font-size:1.05rem;">${formatMoney(order.total)}</strong>
        <a href="/track.html?order=${encodeURIComponent(order.orderNumber)}" class="btn btn-ghost btn-sm">Track Order</a>
      </div>
    </div>
  `;
}
