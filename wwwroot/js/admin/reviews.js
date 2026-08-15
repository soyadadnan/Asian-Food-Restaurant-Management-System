document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "reviews", title: "Reviews" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>Customer Reviews</h3></div>
      <p style="color:var(--a-muted); font-size:0.85rem; margin-top:-8px;">
        Reviews are grouped by menu item. (The API doesn't expose review delete/edit yet —
        this is a read-only view for moderation awareness.)
      </p>
      <div id="reviews-by-item">
        <div class="spinner-wrap"><span class="spinner"></span> Loading reviews…</div>
      </div>
    </div>
  `;

  loadAllReviews();
});

async function loadAllReviews() {
  const box = document.getElementById("reviews-by-item");
  try {
    const items = await Api.getMenuItems({});
    const results = await Promise.all(
      items.map(async (item) => ({
        item,
        reviews: await Api.getReviewsForItem(item.id).catch(() => [])
      }))
    );

    const withReviews = results.filter((r) => r.reviews.length > 0);

    box.innerHTML = withReviews.length
      ? withReviews.map(itemReviewBlock).join("")
      : `<div class="empty-row" style="padding:30px 0;">No reviews submitted yet.</div>`;
  } catch (err) {
    box.innerHTML = `<div class="empty-row">Could not load reviews.</div>`;
    showError(err, "Could not load reviews.");
  }
}

function itemReviewBlock({ item, reviews }) {
  return `
    <div style="margin-bottom: 22px; border-bottom: 1px solid var(--a-border); padding-bottom: 16px;">
      <h4 style="margin-bottom: 4px;">${escapeHtml(item.name)} <span style="color:var(--a-muted); font-weight:400; font-size:0.85rem;">★ ${Number(item.rating).toFixed(1)} (${item.ratingCount})</span></h4>
      ${reviews
        .map(
          (r) => `
        <div style="padding: 8px 0; font-size: 0.88rem;">
          <strong>${escapeHtml(r.reviewerName)}</strong>
          <span style="color:#e8a33d;">${stars(r.rating)}</span>
          <span style="color:var(--a-muted); font-size:0.78rem;"> · ${formatDate(r.createdAt)}</span>
          ${r.comment ? `<div style="color:var(--a-muted);">${escapeHtml(r.comment)}</div>` : ""}
        </div>`
        )
        .join("")}
    </div>
  `;
}
