document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ active: "reservation" });

  if (!Auth.isLoggedIn()) {
    document.getElementById("reservation-list").innerHTML = `<div class="empty-state">
      <a href="/login.html?redirect=${encodeURIComponent("/reservation.html")}">Log in</a> to book a table and see your reservations.
    </div>`;
  } else {
    const user = Auth.getUser();
    document.getElementById("r-name").value = user.fullName;
    loadMyReservations();
  }

  document.getElementById("reserve-btn").addEventListener("click", submitReservation);
});

async function submitReservation() {
  if (!Auth.requireLogin("/reservation.html")) return;

  const fullName = document.getElementById("r-name").value.trim();
  const phone = document.getElementById("r-phone").value.trim();
  const date = document.getElementById("r-date").value;
  const time = document.getElementById("r-time").value;
  const guests = Number(document.getElementById("r-guests").value || 1);
  const request = document.getElementById("r-request").value.trim();

  if (!fullName || !phone || !date || !time) {
    toast("Please fill in name, phone, date and time.", "error");
    return;
  }

  const btn = document.getElementById("reserve-btn");
  btn.disabled = true;
  try {
    await Api.createReservation({
      fullName,
      phone,
      date,
      time: time.length === 5 ? time + ":00" : time,
      numberOfGuests: guests,
      specialRequest: request || null
    });
    toast("Table reserved! We'll confirm shortly.", "success");
    document.getElementById("r-phone").value = "";
    document.getElementById("r-date").value = "";
    document.getElementById("r-time").value = "";
    document.getElementById("r-request").value = "";
    loadMyReservations();
  } catch (err) {
    showError(err, "Could not create reservation.");
  } finally {
    btn.disabled = false;
  }
}

async function loadMyReservations() {
  const list = document.getElementById("reservation-list");
  try {
    const reservations = await Api.getMyReservations();
    list.innerHTML = reservations.length
      ? reservations.map(reservationCard).join("")
      : `<div class="empty-state">No reservations yet.</div>`;
  } catch (err) {
    list.innerHTML = `<div class="empty-state">Could not load reservations.</div>`;
  }
}

function reservationCard(r) {
  return `
    <div class="list-card">
      <div class="list-card-head">
        <strong>${formatDate(r.date)} at ${r.time.slice(0, 5)}</strong>
        <span class="pill pill-${r.status.toLowerCase()}">${ReservationStatusLabels[r.status] || r.status}</span>
      </div>
      <div style="color:var(--gray-700); font-size:0.9rem;">
        ${r.numberOfGuests} guest(s) · ${escapeHtml(r.phone)}
        ${r.specialRequest ? `<br>"${escapeHtml(r.specialRequest)}"` : ""}
      </div>
    </div>
  `;
}
