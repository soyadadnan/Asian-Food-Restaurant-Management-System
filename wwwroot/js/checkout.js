document.addEventListener("DOMContentLoaded", async () => {
  renderLayout({ active: "" });
  if (!Auth.requireLogin("/checkout.html")) return;

  const couponCode = sessionStorage.getItem("afr_coupon") || undefined;
  const root = document.getElementById("checkout-root");

  let cart;
  try {
    cart = await Api.getCart(couponCode);
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load your cart.</div>`;
    showError(err, "Could not load your cart.");
    return;
  }

  if (!cart.items || cart.items.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="ico">🛒</div>
        Your cart is empty — add some dishes before checking out.
        <div style="margin-top:16px;"><a href="/menu.html" class="btn btn-primary">Browse Menu</a></div>
      </div>`;
    return;
  }

  const user = Auth.getUser();
  root.innerHTML = `
    <div class="cart-layout">
      <div>
        <div class="list-card">
          <h3 style="margin-top:0;">Delivery Information</h3>
          <div class="field"><label>Full Name</label><input id="f-name" value="${escapeHtml(user.fullName)}" /></div>
          <div class="field"><label>Phone Number</label><input id="f-phone" placeholder="+880 1XXX-XXXXXX" /></div>
          <div class="field"><label>Email</label><input id="f-email" value="${escapeHtml(user.email)}" /></div>
          <div class="field"><label>Address</label><input id="f-address" placeholder="House, Road, Area" /></div>
          <div class="field-row">
            <div class="field"><label>City</label><input id="f-city" placeholder="Dhaka" /></div>
            <div class="field"><label>Zip Code</label><input id="f-zip" placeholder="1205" /></div>
          </div>
          <div class="field"><label>Special Instructions (optional)</label><textarea id="f-instructions" rows="2" placeholder="Leave at the door"></textarea></div>
        </div>

        <div class="list-card">
          <h3 style="margin-top:0;">Payment Method</h3>
          <div class="option-list" id="payment-options">
            ${paymentOption("CashOnDelivery", "💵 Cash on Delivery", true)}
            ${paymentOption("CardVisaMaster", "💳 Credit / Debit Card")}
            ${paymentOption("Bkash", "📱 bKash")}
            ${paymentOption("Nagad", "📱 Nagad")}
            ${paymentOption("Rocket", "📱 Rocket")}
          </div>
        </div>
      </div>

      <div class="summary-card">
        <h3 style="margin-top:0;">Order Summary</h3>
        ${cart.items.map((i) => `<div class="summary-row"><span>${escapeHtml(i.itemName)} × ${i.quantity}</span><span>${formatMoney(i.lineTotal)}</span></div>`).join("")}
        <div class="summary-row" style="border-top:1px solid var(--gray-300); margin-top:8px; padding-top:12px;"><span>Subtotal</span><span>${formatMoney(cart.subtotal)}</span></div>
        <div class="summary-row"><span>Delivery Charge</span><span>${formatMoney(cart.deliveryCharge)}</span></div>
        <div class="summary-row"><span>Tax (${cart.taxPercent}%)</span><span>${formatMoney(cart.taxAmount)}</span></div>
        ${cart.discountAmount > 0 ? `<div class="summary-row" style="color:var(--green);"><span>Discount</span><span>-${formatMoney(cart.discountAmount)}</span></div>` : ""}
        <div class="summary-row total"><span>Total</span><span>${formatMoney(cart.total)}</span></div>
        <button class="btn btn-primary btn-block" id="place-order-btn" style="margin-top:16px;">Place Order</button>
      </div>
    </div>
  `;

  document.querySelectorAll('input[name="payment"]').forEach((r) => {
    r.addEventListener("change", () => {
      document.querySelectorAll(".option-card").forEach((c) => c.classList.remove("selected"));
      r.closest(".option-card").classList.add("selected");
    });
  });
  document.querySelector('input[name="payment"]').closest(".option-card").classList.add("selected");

  document.getElementById("place-order-btn").addEventListener("click", async () => {
    const btn = document.getElementById("place-order-btn");
    const fullName = document.getElementById("f-name").value.trim();
    const phone = document.getElementById("f-phone").value.trim();
    const address = document.getElementById("f-address").value.trim();
    const paymentMethod = document.querySelector('input[name="payment"]:checked').value;

    if (!fullName || !phone || !address) {
      toast("Please fill in name, phone and address.", "error");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Placing order…";
    try {
      const order = await Api.checkout({
        fullName,
        phone,
        email: document.getElementById("f-email").value.trim() || null,
        address,
        city: document.getElementById("f-city").value.trim() || null,
        zipCode: document.getElementById("f-zip").value.trim() || null,
        specialInstructions: document.getElementById("f-instructions").value.trim() || null,
        paymentMethod,
        couponCode: couponCode || null
      });
      sessionStorage.removeItem("afr_coupon");
      toast("Order placed! Redirecting to tracking…", "success");
      setTimeout(() => {
        location.href = `/track.html?order=${encodeURIComponent(order.orderNumber)}`;
      }, 900);
    } catch (err) {
      showError(err, "Could not place your order.");
      btn.disabled = false;
      btn.textContent = "Place Order";
    }
  });
});

function paymentOption(value, label, checked = false) {
  return `
    <label class="option-card">
      <input type="radio" name="payment" value="${value}" ${checked ? "checked" : ""} />
      ${label}
    </label>
  `;
}
