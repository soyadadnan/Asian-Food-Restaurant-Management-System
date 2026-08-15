document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "dashboard", title: "Dashboard" })) return;

  const content = adminContent();
  content.innerHTML = `<div class="spinner-wrap"><span class="spinner"></span> Loading dashboard…</div>`;

  try {
    const data = await Api.getAdminDashboard();
    renderDashboard(data);
  } catch (err) {
    content.innerHTML = `<div class="panel">Could not load dashboard data.</div>`;
    showError(err, "Could not load dashboard data.");
  }
});

function renderDashboard(data) {
  const content = adminContent();

  content.innerHTML = `
    <div class="stat-grid">
      ${statCard("Total Orders", data.totalOrders, "🧾")}
      ${statCard("Total Sales", formatMoney(data.totalSales), "💰")}
      ${statCard("Customers", data.totalCustomers, "👥")}
      ${statCard("Pending Orders", data.pendingOrders, "⏳")}
    </div>

    <div class="two-col">
      <div class="panel">
        <div class="panel-head"><h3>Sales Overview (Last 30 Days)</h3></div>
        <div id="sales-chart"></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Orders by Status</h3></div>
        <div id="status-donut"></div>
      </div>
    </div>
  `;

  renderBarChart(document.getElementById("sales-chart"), data.salesOverviewThisMonth);
  renderStatusBreakdown(document.getElementById("status-donut"), data.ordersOverviewByStatus);
}

function statCard(label, value, icon) {
  return `
    <div class="stat-card">
      <div class="label">${icon} ${label}</div>
      <div class="value">${value}</div>
    </div>
  `;
}

function renderBarChart(container, points) {
  if (!points || points.length === 0) {
    container.innerHTML = `<div class="empty-row" style="padding:30px 0; color:var(--a-muted);">No sales in this period yet.</div>`;
    return;
  }
  const max = Math.max(...points.map((p) => p.sales), 1);
  container.innerHTML = `
    <div class="bar-chart">
      ${points
        .map((p) => {
          const h = Math.max(4, Math.round((p.sales / max) * 150));
          return `<div class="bar" style="height:${h}px;" data-tip="${formatDate(p.date)}: ${formatMoney(p.sales)}"></div>`;
        })
        .join("")}
    </div>
    <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:var(--a-muted); margin-top:6px;">
      <span>${formatDate(points[0].date)}</span>
      <span>${formatDate(points[points.length - 1].date)}</span>
    </div>
  `;
}

const STATUS_COLORS = {
  Received: "#e8a33d",
  Preparing: "#f5822e",
  Ready: "#3b82c4",
  OutForDelivery: "#7c5cd6",
  Delivered: "#2fa85a",
  Cancelled: "#e0342a"
};

function renderStatusBreakdown(container, byStatus) {
  const entries = Object.entries(byStatus || {});
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (total === 0) {
    container.innerHTML = `<div class="empty-row" style="padding:30px 0; color:var(--a-muted);">No orders yet.</div>`;
    return;
  }

  const gradientParts = [];
  let cursor = 0;
  entries.forEach(([status, count]) => {
    const pct = (count / total) * 100;
    const color = STATUS_COLORS[status] || "#999";
    gradientParts.push(`${color} ${cursor}% ${cursor + pct}%`);
    cursor += pct;
  });

  container.innerHTML = `
    <div style="display:flex; align-items:center; gap: 24px; flex-wrap:wrap;">
      <div style="width:140px; height:140px; border-radius:50%; background: conic-gradient(${gradientParts.join(",")}); position:relative; flex-shrink:0;">
        <div style="position:absolute; inset:22px; background:#fff; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:1.3rem;">${total}</div>
      </div>
      <div class="donut-legend">
        ${entries
          .map(
            ([status, count]) =>
              `<div class="row"><span class="swatch" style="background:${STATUS_COLORS[status] || "#999"}"></span> ${OrderStatusLabels[status] || status} — <strong>${count}</strong></div>`
          )
          .join("")}
      </div>
    </div>
  `;
}
