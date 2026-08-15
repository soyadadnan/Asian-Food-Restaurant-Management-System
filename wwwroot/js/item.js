let currentItem = null;

document.addEventListener("DOMContentLoaded", async () => {
  renderLayout({ active: "menu" });

  const id = qs("id");
  const root = document.getElementById("item-root");
  if (!id) {
    root.innerHTML = `<div class="empty-state">No item selected.</div>`;
    return;
  }

  try {
    currentItem = await Api.getMenuItem(id);
    renderItem();
  } catch (err) {
    root.innerHTML = `<div class="empty-state">Could not load this item.</div>`;
    showError(err, "Could not load this item.");
    return;
  }

  renderReviewForm();
  loadReviews(id);
});

function renderItem() {
  const item = currentItem;
  const root = document.getElementById("item-root");
  root.innerHTML = `
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items:center;">
      <div class="food-thumb food-thumb-gradient-${item.id % 5}" style="height: 320px; border-radius: 20px; font-size: 7rem;">
        ${emojiForItem(item)}
      </div>
      <div>
        <p class="eyebrow">${escapeHtml(item.categoryName || "")}</p>
        <h1 style="margin: 4px 0 10px;">${escapeHtml(item.name)}</h1>
        <div class="food-rating" style="font-size:1rem; margin-bottom:14px;">
          ${stars(item.rating)} <span class="count">${Number(item.rating).toFixed(1)} (${item.ratingCount} reviews)</span>
        </div>
        <p style="color:var(--gray-700); font-size:1rem; max-width:480px;">${escapeHtml(item.description || "No description available.")}</p>
        <div style="font-size:1.8rem; font-weight:800; color:var(--red); margin: 18px 0;">${formatMoney(item.price)}</div>
        ${
          item.isAvailable
            ? `<div style="display:flex; align-items:center; gap:14px;">
                 <div class="qty-control" id="qty-control">
                   <button type="button" id="qty-minus">−</button>
                   <span id="qty-value">1</span>
                   <button type="button" id="qty-plus">+</button>
                 </div>
                 <button class="btn btn-primary" id="add-to-cart-btn">Add to Cart</button>
               </div>`
            : `<span class="pill pill-cancelled">Currently unavailable</span>`
        }
      </div>
    </div>
  `;

  if (item.isAvailable) {
    let qty = 1;
    const qtyValue = document.getElementById("qty-value");
    document.getElementById("qty-minus").addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      qtyValue.textContent = qty;
    });
    document.getElementById("qty-plus").addEventListener("click", () => {
      qty = Math.min(99, qty + 1);
      qtyValue.textContent = qty;
    });
    document.getElementById("add-to-cart-btn").addEventListener("click", async () => {
      if (!Auth.isLoggedIn()) {
        location.href = `/login.html?redirect=${encodeURIComponent(location.pathname + location.search)}`;
        return;
      }
      try {
        await Api.addToCart({ menuItemId: item.id, quantity: qty });
        toast("Added to cart", "success");
        refreshCartBadge();
      } catch (err) {
        showError(err, "Could not add to cart.");
      }
    });
  }
}

function renderReviewForm() {
  const box = document.getElementById("review-form-box");
  const user = Auth.getUser();

  if (!Auth.isLoggedIn()) {
    box.innerHTML = `<p class="form-help" style="text-align:left;">
      <a href="/login.html?redirect=${encodeURIComponent(location.pathname + location.search)}">Log in</a> to leave a review.
    </p>`;
    return;
  }
  if (user.role !== "Customer") {
    box.innerHTML = "";
    return;
  }

  box.innerHTML = `
    <div class="list-card">
      <div class="field">
        <label>Your rating</label>
        <select id="review-rating">
          <option value="5">★★★★★ Excellent</option>
          <option value="4">★★★★☆ Good</option>
          <option value="3">★★★☆☆ Okay</option>
          <option value="2">★★☆☆☆ Poor</option>
          <option value="1">★☆☆☆☆ Bad</option>
        </select>
      </div>
      <div class="field">
        <label>Comment (optional)</label>
        <textarea id="review-comment" rows="3" placeholder="Tell others what you thought..."></textarea>
      </div>
      <button class="btn btn-primary btn-sm" id="submit-review-btn">Submit Review</button>
    </div>
  `;

  document.getElementById("submit-review-btn").addEventListener("click", async () => {
    const btn = document.getElementById("submit-review-btn");
    btn.disabled = true;
    try {
      await Api.createReview({
        menuItemId: currentItem.id,
        rating: Number(document.getElementById("review-rating").value),
        comment: document.getElementById("review-comment").value.trim() || null
      });
      toast("Thanks for your review!", "success");
      document.getElementById("review-comment").value = "";
      loadReviews(currentItem.id);
      currentItem = await Api.getMenuItem(currentItem.id);
      renderItem();
    } catch (err) {
      showError(err, "Could not submit review.");
    } finally {
      btn.disabled = false;
    }
  });
}

async function loadReviews(id) {
  const list = document.getElementById("reviews-list");
  try {
    const reviews = await Api.getReviewsForItem(id);
    list.innerHTML = reviews.length
      ? reviews
          .map(
            (r) => `
        <div class="review-item">
          <strong>${escapeHtml(r.reviewerName)}</strong>
          <span class="review-stars">${stars(r.rating)}</span>
          <div style="color:var(--gray-500); font-size:0.8rem;">${formatDate(r.createdAt)}</div>
          ${r.comment ? `<p style="margin:6px 0 0;">${escapeHtml(r.comment)}</p>` : ""}
        </div>`
          )
          .join("")
      : `<div class="empty-state">No reviews yet. Be the first!</div>`;
  } catch {
    list.innerHTML = `<div class="empty-state">Could not load reviews.</div>`;
  }
}
