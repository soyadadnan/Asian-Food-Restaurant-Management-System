let salesmanOrdersCache = [];

document.addEventListener("DOMContentLoaded", async () => {
  if (!renderSalesmanLayout({ active: "orders", title: "My Orders" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>Orders Assigned to Me</h3></div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody id="order-rows"><tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  loadMyOrders();
});

async function loadMyOrders() {
  const tbody = document.getElementById("order-rows");
  try {
    salesmanOrdersCache = await Api.getSalesmanOrders();
    tbody.innerHTML = salesmanOrdersCache.length
      ? salesmanOrdersCache.map(
          (o) => `
        <tr>
          <td><strong>#${escapeHtml(o.orderNumber)}</strong></td>
          <td>${escapeHtml(o.customerName)}</td>
          <td>${formatDate(o.placedAt)}</td>
          <td>${formatMoney(o.total)}</td>
          <td><span class="pill pill-${o.status.toLowerCase()}">${OrderStatusLabels[o.status] || o.status}</span></td>
          <td><button class="btn btn-outline btn-sm" data-view="${o.id}">View</button></td>
        </tr>`
        ).join("")
      : `<tr class="empty-row"><td colspan="6">No orders assigned to you yet.</td></tr>`;

    tbody.querySelectorAll("[data-view]").forEach((btn) =>
      btn.addEventListener("click", () => viewOrder(Number(btn.dataset.view)))
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Could not load orders.</td></tr>`;
    showError(err, "Could not load orders.");
  }
}

function viewOrder(id) {
  const order = salesmanOrdersCache.find((o) => o.id === id);
  if (!order) return;

  const body = document.getElementById("order-modal-body");
  body.innerHTML = `
    <p style="color:var(--a-muted); font-size:0.85rem;">${formatDateTime(order.placedAt)}</p>
    <div style="margin-bottom:14px;">
      ${order.items.map((i) => `<div style="display:flex; justify-content:space-between; font-size:0.88rem; padding:4px 0;"><span>${escapeHtml(i.itemName)} × ${i.quantity}</span><span>${formatMoney(i.lineTotal)}</span></div>`).join("")}
      <div style="display:flex; justify-content:space-between; font-weight:700; border-top:1px solid var(--a-border); margin-top:8px; padding-top:8px;"><span>Total</span><span>${formatMoney(order.total)}</span></div>
    </div>
    <p style="font-size:0.85rem;"><strong>Delivery:</strong> ${escapeHtml(order.deliveryAddress)}</p>
    <p style="font-size:0.85rem;"><strong>Payment:</strong> ${PaymentMethodLabels[order.paymentMethod]} — <span class="pill pill-${order.paymentStatus.toLowerCase()}">${PaymentStatusLabels[order.paymentStatus]}</span></p>

    <div class="field">
      <label>Update Status</label>
      <select id="order-status-select">
        ${["Received", "Preparing", "Ready", "OutForDelivery", "Delivered", "Cancelled"]
          .map((s) => `<option value="${s}" ${s === order.status ? "selected" : ""}>${OrderStatusLabels[s]}</option>`)
          .join("")}
      </select>
    </div>
    <button class="btn btn-primary btn-sm" id="update-order-btn">Save Changes</button>
  `;

  document.getElementById("update-order-btn").addEventListener("click", async () => {
    const btn = document.getElementById("update-order-btn");
    btn.disabled = true;
    try {
      const newStatus = document.getElementById("order-status-select").value;
      if (newStatus !== order.status) {
        await Api.updateOrderStatus(order.id, { status: newStatus });
      }
      toast("Order updated.", "success");
      closeModal("order-modal");
      loadMyOrders();
    } catch (err) {
      showError(err, "Could not update order.");
    } finally {
      btn.disabled = false;
    }
  });

  openModal("order-modal");
}
