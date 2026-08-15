document.addEventListener("DOMContentLoaded", async () => {
  if (!renderSalesmanLayout({ active: "dashboard", title: "Dashboard" })) return;

  const content = adminContent();
  content.innerHTML = `<div class="spinner-wrap"><span class="spinner"></span> Loading dashboard…</div>`;

  try {
    const data = await Api.getSalesmanDashboard();
    renderSalesmanDashboard(data);
  } catch (err) {
    content.innerHTML = `<div class="panel">Could not load dashboard data.</div>`;
    showError(err, "Could not load dashboard data.");
  }
});

function renderSalesmanDashboard(data) {
  const content = adminContent();
  content.innerHTML = `
    <div class="stat-grid">
      <div class="stat-card"><div class="label">📅 Today's Orders</div><div class="value">${data.todaysOrders}</div></div>
      <div class="stat-card"><div class="label">💰 Today's Sales</div><div class="value">${formatMoney(data.todaysSales)}</div></div>
      <div class="stat-card"><div class="label">⏳ Pending Orders</div><div class="value">${data.pendingOrders}</div></div>
      <div class="stat-card"><div class="label">✅ Completed Orders</div><div class="value">${data.completedOrders}</div></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h3>Recent Orders</h3><a href="/salesman/orders.html" class="btn btn-outline btn-sm">View All</a></div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${
              data.recentOrders.length
                ? data.recentOrders
                    .map(
                      (o) => `
              <tr>
                <td><strong>#${escapeHtml(o.orderNumber)}</strong></td>
                <td>${escapeHtml(o.customerName)}</td>
                <td>${formatDate(o.placedAt)}</td>
                <td>${formatMoney(o.total)}</td>
                <td><span class="pill pill-${o.status.toLowerCase()}">${OrderStatusLabels[o.status] || o.status}</span></td>
              </tr>`
                    )
                    .join("")
                : `<tr class="empty-row"><td colspan="5">No orders assigned yet.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}
