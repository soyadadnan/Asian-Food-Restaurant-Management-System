document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "customers", title: "Customers" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>All Customers</h3></div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th><th></th></tr></thead>
          <tbody id="customer-rows"><tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  loadCustomers();
});

async function loadCustomers() {
  const tbody = document.getElementById("customer-rows");
  try {
    const customers = await Api.getCustomers();
    tbody.innerHTML = customers.length
      ? customers.map(customerRow).join("")
      : `<tr class="empty-row"><td colspan="6">No customers yet.</td></tr>`;

    tbody.querySelectorAll("[data-toggle]").forEach((btn) =>
      btn.addEventListener("click", () => toggleActive(Number(btn.dataset.toggle)))
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Could not load customers.</td></tr>`;
    showError(err, "Could not load customers.");
  }
}

function customerRow(c) {
  return `
    <tr>
      <td><strong>${escapeHtml(c.fullName)}</strong></td>
      <td>${escapeHtml(c.email)}</td>
      <td>${escapeHtml(c.phone || "—")}</td>
      <td>${formatDate(c.createdAt)}</td>
      <td><span class="pill pill-${c.isActive}">${c.isActive ? "Active" : "Disabled"}</span></td>
      <td><button class="btn btn-outline btn-sm" data-toggle="${c.id}">${c.isActive ? "Disable" : "Enable"}</button></td>
    </tr>
  `;
}

async function toggleActive(id) {
  try {
    await Api.toggleUserActive(id);
    toast("Customer status updated.", "success");
    loadCustomers();
  } catch (err) {
    showError(err, "Could not update customer status.");
  }
}
