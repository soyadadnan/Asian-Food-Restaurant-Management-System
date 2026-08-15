let ordersCache = [];
let salesmenCache = [];

document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "orders", title: "Order Management" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>All Orders</h3>
      </div>
      <div class="toolbar" style="margin-bottom:14px;">
        <input type="search" id="order-search" placeholder="Search order # or customer..." />
        <select id="status-filter">
          <option value="">All Status</option>
          <option value="Received">Received</option>
          <option value="Preparing">Preparing</option>
          <option value="Ready">Ready</option>
          <option value="OutForDelivery">Out for Delivery</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead>
          <tbody id="order-rows"><tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("order-search").addEventListener("input", (e) => filterAndRender());
  document.getElementById("status-filter").addEventListener("change", () => loadOrders());

  try {
    salesmenCache = await Api.getSalesmen();
  } catch { /* optional */ }

  loadOrders();
});

async function loadOrders() {
  const tbody = document.getElementById("order-rows");
  tbody.innerHTML = `<tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr>`;
  const status = document.getElementById("status-filter").value || undefined;
  try {
    ordersCache = await Api.getAllOrders({ status });
    filterAndRender();
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Could not load orders.</td></tr>`;
    showError(err, "Could not load orders.");
  }
}

function filterAndRender() {
  const q = document.getElementById("order-search").value.trim().toLowerCase();
  const filtered = q
    ? ordersCache.filter(
        (o) => o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)
      )
    : ordersCache;

  const tbody = document.getElementById("order-rows");
  tbody.innerHTML = filtered.length
    ? filtered.map(orderRow).join("")
    : `<tr class="empty-row"><td colspan="6">No orders found.</td></tr>`;

  tbody.querySelectorAll("[data-view]").forEach((btn) =>
    btn.addEventListener("click", () => viewOrder(Number(btn.dataset.view)))
  );
}

function orderRow(o) {
  return `
    <tr>
      <td><strong>#${escapeHtml(o.orderNumber)}</strong></td>
      <td>${escapeHtml(o.customerName)}</td>
      <td>${formatDate(o.placedAt)}</td>
      <td>${formatMoney(o.total)}</td>
      <td><span class="pill pill-${o.status.toLowerCase()}">${OrderStatusLabels[o.status] || o.status}</span></td>
      <td><button class="btn btn-outline btn-sm" data-view="${o.id}">View</button></td>
    </tr>
  `;
}

function viewOrder(id) {
  const order = ordersCache.find((o) => o.id === id);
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
    ${
      salesmenCache.length > 0
        ? `<div class="field">
            <label>Assign Salesman</label>
            <select id="order-salesman-select">
              <option value="">Unassigned</option>
              ${salesmenCache.map((s) => `<option value="${s.id}">${escapeHtml(s.fullName)}</option>`).join("")}
            </select>
          </div>`
        : ""
    }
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
      const salesmanSelect = document.getElementById("order-salesman-select");
      if (salesmanSelect && salesmanSelect.value) {
        await Api.assignSalesman(order.id, { salesmanId: Number(salesmanSelect.value) });
      }
      toast("Order updated.", "success");
      closeModal("order-modal");
      loadOrders();
    } catch (err) {
      showError(err, "Could not update order.");
    } finally {
      btn.disabled = false;
    }
  });

  openModal("order-modal");
}
