let couponsCache = [];

document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "coupons", title: "Coupons & Offers" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>All Coupons</h3>
        <button class="btn btn-primary" id="add-coupon-btn">+ Add Coupon</button>
      </div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Expiry</th><th>Status</th><th></th></tr></thead>
          <tbody id="coupon-rows"><tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-coupon-btn").addEventListener("click", () => openCouponForm());
  document.getElementById("save-coupon-btn").addEventListener("click", saveCoupon);

  loadCoupons();
});

async function loadCoupons() {
  const tbody = document.getElementById("coupon-rows");
  try {
    couponsCache = await Api.getCoupons();
    tbody.innerHTML = couponsCache.length
      ? couponsCache.map(couponRow).join("")
      : `<tr class="empty-row"><td colspan="6">No coupons yet.</td></tr>`;

    tbody.querySelectorAll("[data-edit]").forEach((btn) =>
      btn.addEventListener("click", () => openCouponForm(Number(btn.dataset.edit)))
    );
    tbody.querySelectorAll("[data-delete]").forEach((btn) =>
      btn.addEventListener("click", () => deleteCoupon(Number(btn.dataset.delete)))
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Could not load coupons.</td></tr>`;
    showError(err, "Could not load coupons.");
  }
}

function couponRow(c) {
  const discount = c.discountType === "Percentage" ? `${c.discountValue}%` : formatMoney(c.discountValue);
  return `
    <tr>
      <td><strong>${escapeHtml(c.code)}</strong></td>
      <td>${discount}</td>
      <td>${formatMoney(c.minOrderAmount)}</td>
      <td>${c.expiryDate ? formatDate(c.expiryDate) : "No expiry"}</td>
      <td><span class="pill pill-${c.isActive}">${c.isActive ? "Active" : "Inactive"}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" data-edit="${c.id}">Edit</button>
        <button class="btn btn-danger btn-sm" data-delete="${c.id}">Delete</button>
      </td>
    </tr>
  `;
}

function openCouponForm(id) {
  const coupon = id ? couponsCache.find((c) => c.id === id) : null;
  document.getElementById("coupon-modal-title").textContent = coupon ? "Edit Coupon" : "Add Coupon";
  document.getElementById("coupon-id").value = coupon ? coupon.id : "";
  document.getElementById("coupon-code").value = coupon ? coupon.code : "";
  document.getElementById("coupon-type").value = coupon ? coupon.discountType : "Percentage";
  document.getElementById("coupon-value").value = coupon ? coupon.discountValue : "";
  document.getElementById("coupon-min").value = coupon ? coupon.minOrderAmount : 0;
  document.getElementById("coupon-expiry").value = coupon && coupon.expiryDate ? coupon.expiryDate.slice(0, 10) : "";
  document.getElementById("coupon-active").checked = coupon ? coupon.isActive : true;
  openModal("coupon-modal");
}

async function saveCoupon() {
  const id = document.getElementById("coupon-id").value;
  const dto = {
    code: document.getElementById("coupon-code").value.trim().toUpperCase(),
    discountType: document.getElementById("coupon-type").value,
    discountValue: Number(document.getElementById("coupon-value").value || 0),
    minOrderAmount: Number(document.getElementById("coupon-min").value || 0),
    expiryDate: document.getElementById("coupon-expiry").value || null,
    isActive: document.getElementById("coupon-active").checked
  };

  if (!dto.code || !dto.discountValue) {
    toast("Code and discount value are required.", "error");
    return;
  }

  try {
    if (id) await Api.updateCoupon(id, dto);
    else await Api.createCoupon(dto);
    toast("Coupon saved.", "success");
    closeModal("coupon-modal");
    loadCoupons();
  } catch (err) {
    showError(err, "Could not save coupon (code may already exist).");
  }
}

async function deleteCoupon(id) {
  if (!confirm("Delete this coupon?")) return;
  try {
    await Api.deleteCoupon(id);
    toast("Coupon deleted.", "success");
    loadCoupons();
  } catch (err) {
    showError(err, "Could not delete coupon.");
  }
}
