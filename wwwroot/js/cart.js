let appliedCoupon = null;

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ active: "" });
  if (!Auth.requireLogin("/cart.html")) return;
  loadCart();
});

async function loadCart() {
  const root = document.getElementById("cart-root");
  try {
    const cart = await Api.getCart(appliedCoupon);
    renderCart(cart);
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load your cart.</div>`;
    showError(err, "Could not load your cart.");
  }
}

function renderCart(cart) {
  const root = document.getElementById("cart-root");

  if (!cart.items || cart.items.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="ico">🛒</div>
        Your cart is empty.
        <div style="margin-top:16px;"><a href="/menu.html" class="btn btn-primary">Browse Menu</a></div>
      </div>`;
    return;
  }

  root.innerHTML = `
    <div class="cart-layout">
      <div>
        <table class="cart-table">
          <thead>
            <tr><th>Item</th><th>Price</th><th>Quantity</th><th>Total</th><th></th></tr>
          </thead>
          <tbody id="cart-rows">
            ${cart.items.map(rowHtml).join("")}
          </tbody>
        </table>
        <div style="margin-top: 20px;">
          <a href="/menu.html" class="btn btn-ghost btn-sm">← Continue Shopping</a>
        </div>
      </div>

      <div class="summary-card">
        <div class="coupon-row">
          <input type="text" id="coupon-input" placeholder="Coupon Code" value="${escapeHtml(appliedCoupon || "")}" />
          <button class="btn btn-dark btn-sm" id="apply-coupon-btn">Apply</button>
        </div>
        <div class="summary-row"><span>Subtotal</span><span>${formatMoney(cart.subtotal)}</span></div>
        <div class="summary-row"><span>Delivery Charge</span><span>${formatMoney(cart.deliveryCharge)}</span></div>
        <div class="summary-row"><span>Tax (${cart.taxPercent}%)</span><span>${formatMoney(cart.taxAmount)}</span></div>
        ${cart.discountAmount > 0 ? `<div class="summary-row" style="color: var(--green);"><span>Discount (${escapeHtml(cart.couponCode || "")})</span><span>-${formatMoney(cart.discountAmount)}</span></div>` : ""}
        <div class="summary-row total"><span>Total</span><span>${formatMoney(cart.total)}</span></div>
        <button class="btn btn-primary btn-block" id="checkout-btn" style="margin-top:16px;">Proceed to Checkout</button>
      </div>
    </div>
  `;

  wireCartEvents();
}

function rowHtml(item) {
  return `
    <tr data-menu-item-id="${item.menuItemId}">
      <td>
        <div class="cart-item-name">
          <span class="cart-item-thumb">${emojiForItem({ categoryName: "" })}</span>
          ${escapeHtml(item.itemName)}
        </div>
      </td>
      <td>${formatMoney(item.unitPrice)}</td>
      <td>
        <div class="qty-control" data-qty-for="${item.menuItemId}">
          <button type="button" class="qty-minus">−</button>
          <span class="qty-value">${item.quantity}</span>
          <button type="button" class="qty-plus">+</button>
        </div>
      </td>
      <td>${formatMoney(item.lineTotal)}</td>
      <td><a href="#" class="remove-link" data-remove="${item.menuItemId}">Remove</a></td>
    </tr>
  `;
}

function wireCartEvents() {
  document.querySelectorAll("[data-qty-for]").forEach((ctrl) => {
    const id = Number(ctrl.dataset.qtyFor);
    const valueEl = ctrl.querySelector(".qty-value");

    ctrl.querySelector(".qty-minus").addEventListener("click", async () => {
      const newQty = Number(valueEl.textContent) - 1;
      if (newQty <= 0) return removeItem(id);
      await updateQty(id, newQty);
    });
    ctrl.querySelector(".qty-plus").addEventListener("click", async () => {
      const newQty = Number(valueEl.textContent) + 1;
      await updateQty(id, newQty);
    });
  });

  document.querySelectorAll("[data-remove]").forEach((link) => {
    link.addEventListener("click", async (e) => {
      e.preventDefault();
      await removeItem(Number(link.dataset.remove));
    });
  });

  document.getElementById("apply-coupon-btn").addEventListener("click", async () => {
    const code = document.getElementById("coupon-input").value.trim();
    if (!code) {
      appliedCoupon = null;
      loadCart();
      return;
    }
    try {
      await Api.validateCoupon({ code });
      appliedCoupon = code;
      toast("Coupon applied!", "success");
      loadCart();
    } catch (err) {
      showError(err, "Invalid or expired coupon code.");
    }
  });

  document.getElementById("checkout-btn").addEventListener("click", () => {
    if (appliedCoupon) sessionStorage.setItem("afr_coupon", appliedCoupon);
    else sessionStorage.removeItem("afr_coupon");
    location.href = "/checkout.html";
  });
}

async function updateQty(menuItemId, qty) {
  try {
    await Api.updateCartItem(menuItemId, { quantity: qty });
    await loadCart();
    refreshCartBadge();
  } catch (err) {
    showError(err, "Could not update quantity.");
  }
}

async function removeItem(menuItemId) {
  try {
    await Api.removeCartItem(menuItemId);
    toast("Item removed", "success");
    await loadCart();
    refreshCartBadge();
  } catch (err) {
    showError(err, "Could not remove item.");
  }
}
