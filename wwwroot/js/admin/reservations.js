document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "reservations", title: "Reservations" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>All Reservations</h3></div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Phone</th><th>Date</th><th>Time</th><th>Guests</th><th>Status</th><th></th></tr></thead>
          <tbody id="reservation-rows"><tr class="empty-row"><td colspan="7"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  loadReservations();
});

async function loadReservations() {
  const tbody = document.getElementById("reservation-rows");
  try {
    const reservations = await Api.getAllReservations();
    tbody.innerHTML = reservations.length
      ? reservations.map(reservationRow).join("")
      : `<tr class="empty-row"><td colspan="7">No reservations yet.</td></tr>`;

    tbody.querySelectorAll("[data-status]").forEach((select) =>
      select.addEventListener("change", async () => {
        try {
          await Api.updateReservationStatus(Number(select.dataset.status), { status: select.value });
          toast("Reservation updated.", "success");
          loadReservations();
        } catch (err) {
          showError(err, "Could not update reservation.");
        }
      })
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Could not load reservations.</td></tr>`;
    showError(err, "Could not load reservations.");
  }
}

function reservationRow(r) {
  return `
    <tr>
      <td><strong>${escapeHtml(r.fullName)}</strong>${r.specialRequest ? `<div style="color:var(--a-muted); font-size:0.78rem;">"${escapeHtml(r.specialRequest)}"</div>` : ""}</td>
      <td>${escapeHtml(r.phone)}</td>
      <td>${formatDate(r.date)}</td>
      <td>${r.time.slice(0, 5)}</td>
      <td>${r.numberOfGuests}</td>
      <td><span class="pill pill-${r.status.toLowerCase()}">${ReservationStatusLabels[r.status] || r.status}</span></td>
      <td>
        <select data-status="${r.id}" style="padding:6px 10px; border-radius:6px; border:1px solid var(--a-border);">
          <option value="Pending" ${r.status === "Pending" ? "selected" : ""}>Pending</option>
          <option value="Confirmed" ${r.status === "Confirmed" ? "selected" : ""}>Confirmed</option>
          <option value="Cancelled" ${r.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
        </select>
      </td>
    </tr>
  `;
}
