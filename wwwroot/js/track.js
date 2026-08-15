document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ active: "track" });

  const orderNumber = qs("order");
  if (orderNumber) {
    document.getElementById("order-number-input").value = orderNumber;
    doTrack(orderNumber);
  }

  document.getElementById("track-btn").addEventListener("click", () => {
    const value = document.getElementById("order-number-input").value.trim();
    if (!value) {
      toast("Enter an order number first.", "error");
      return;
    }
    history.replaceState(null, "", `/track.html?order=${encodeURIComponent(value)}`);
    doTrack(value);
  });
  document.getElementById("order-number-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("track-btn").click();
  });
});

async function doTrack(orderNumber) {
  const box = document.getElementById("track-result");

  if (!Auth.isLoggedIn()) {
    box.innerHTML = `<div class="empty-state">
      Please <a href="/login.html?redirect=${encodeURIComponent(`/track.html?order=${orderNumber}`)}">log in</a> to track your order.
    </div>`;
    return;
  }

  box.innerHTML = `<div class="spinner-wrap"><span class="spinner"></span> Looking up order…</div>`;

  try {
    const order = await Api.trackOrder(orderNumber);
    renderTracking(order, box);
  } catch (err) {
    box.innerHTML = `<div class="empty-state">Order not found. Double-check the order number.</div>`;
  }
}

function renderTracking(order, box) {
  const steps = OrderStatusOrder;
  const currentIdx = steps.indexOf(order.status);
  const cancelled = order.status === "Cancelled";

  box.innerHTML = `
    <div class="list-card" style="margin-top:24px;">
      <div class="list-card-head">
        <div>
          <h3 style="margin:0;">Order #${escapeHtml(order.orderNumber)}</h3>
          <span style="color:var(--gray-500); font-size:0.85rem;">Placed on ${formatDateTime(order.placedAt)}</span>
        </div>
        <span class="pill pill-${order.status.toLowerCase()}">${OrderStatusLabels[order.status] || order.status}</span>
      </div>

      ${
        cancelled
          ? `<div class="empty-state">This order was cancelled.</div>`
          : `<div class="tracker">
              ${steps
                .map((s, i) => {
                  const cls = i < currentIdx ? "done" : i === currentIdx ? "current" : "";
                  const icon = i < currentIdx ? "✓" : i + 1;
                  return `<div class="tracker-step ${cls}">
                    <div class="tracker-dot">${icon}</div>
                    <span class="label">${OrderStatusLabels[s]}</span>
                  </div>`;
                })
                .join("")}
            </div>`
      }

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 10px;">
        <div>
          <h4>Order Items</h4>
          ${order.items
            .map((i) => `<div class="summary-row"><span>${escapeHtml(i.itemName)} × ${i.quantity}</span><span>${formatMoney(i.lineTotal)}</span></div>`)
            .join("")}
          <div class="summary-row"><span>Subtotal</span><span>${formatMoney(order.subtotal)}</span></div>
          <div class="summary-row"><span>Delivery Charge</span><span>${formatMoney(order.deliveryCharge)}</span></div>
          <div class="summary-row"><span>Tax</span><span>${formatMoney(order.taxAmount)}</span></div>
          ${order.discountAmount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatMoney(order.discountAmount)}</span></div>` : ""}
          <div class="summary-row total"><span>Total</span><span>${formatMoney(order.total)}</span></div>
        </div>
        <div>
          <h4>Delivery Details</h4>
          <p style="color:var(--gray-700); font-size:0.9rem;">
            ${escapeHtml(order.deliveryAddress)}<br><br>
            Payment Method: ${PaymentMethodLabels[order.paymentMethod] || order.paymentMethod}<br>
            Payment Status: <span class="pill pill-${order.paymentStatus.toLowerCase()}">${PaymentStatusLabels[order.paymentStatus] || order.paymentStatus}</span>
          </p>
        </div>
      </div>
    </div>
  `;
}
