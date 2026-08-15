document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "salesmen", title: "Salesmen" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>All Salesmen</h3>
        <button class="btn btn-primary" id="add-salesman-btn">+ Add Salesman</button>
      </div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th></th></tr></thead>
          <tbody id="salesman-rows"><tr class="empty-row"><td colspan="5"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-salesman-btn").addEventListener("click", () => {
    document.getElementById("s-name").value = "";
    document.getElementById("s-email").value = "";
    document.getElementById("s-phone").value = "";
    document.getElementById("s-password").value = "";
    openModal("salesman-modal");
  });
  document.getElementById("save-salesman-btn").addEventListener("click", createSalesman);

  loadSalesmen();
});

async function loadSalesmen() {
  const tbody = document.getElementById("salesman-rows");
  try {
    const salesmen = await Api.getSalesmen();
    tbody.innerHTML = salesmen.length
      ? salesmen.map(
          (s) => `
        <tr>
          <td><strong>${escapeHtml(s.fullName)}</strong></td>
          <td>${escapeHtml(s.email)}</td>
          <td>${escapeHtml(s.phone || "—")}</td>
          <td><span class="pill pill-${s.isActive}">${s.isActive ? "Active" : "Disabled"}</span></td>
          <td><button class="btn btn-outline btn-sm" data-toggle="${s.id}">${s.isActive ? "Disable" : "Enable"}</button></td>
        </tr>`
        ).join("")
      : `<tr class="empty-row"><td colspan="5">No salesmen yet.</td></tr>`;

    tbody.querySelectorAll("[data-toggle]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        try {
          await Api.toggleUserActive(Number(btn.dataset.toggle));
          toast("Salesman status updated.", "success");
          loadSalesmen();
        } catch (err) {
          showError(err, "Could not update status.");
        }
      })
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5">Could not load salesmen.</td></tr>`;
    showError(err, "Could not load salesmen.");
  }
}

async function createSalesman() {
  const dto = {
    fullName: document.getElementById("s-name").value.trim(),
    email: document.getElementById("s-email").value.trim(),
    phone: document.getElementById("s-phone").value.trim() || null,
    password: document.getElementById("s-password").value
  };
  if (!dto.fullName || !dto.email || !dto.password) {
    toast("Name, email and password are required.", "error");
    return;
  }
  if (dto.password.length < 6) {
    toast("Password must be at least 6 characters.", "error");
    return;
  }

  try {
    await Api.createSalesman(dto);
    toast("Salesman account created.", "success");
    closeModal("salesman-modal");
    loadSalesmen();
  } catch (err) {
    showError(err, "Could not create salesman account.");
  }
}
