/** Renders a single menu item as a food card (used on Home + Menu pages). */
function renderFoodCard(item, idx) {
  const gradient = `food-thumb-gradient-${idx % 5}`;
  return `
    <a href="/item.html?id=${item.id}" class="food-card">
      <div class="food-thumb ${gradient}">
        ${!item.isAvailable ? '<span class="badge-unavailable">Unavailable</span>' : ""}
        <span>${emojiForItem(item)}</span>
      </div>
      <div class="food-body">
        <div class="food-title">${escapeHtml(item.name)}</div>
        <div class="food-desc">${escapeHtml(item.description || "")}</div>
        <div class="food-meta">
          <div>
            <div class="food-price">${formatMoney(item.price)}</div>
            <div class="food-rating">★ ${Number(item.rating || 0).toFixed(1)} <span class="count">(${item.ratingCount || 0})</span></div>
          </div>
          <button type="button" class="add-btn" data-add-id="${item.id}" title="Add to cart" ${!item.isAvailable ? "disabled" : ""}>+</button>
        </div>
      </div>
    </a>
  `;
}

/** Wires up every [data-add-id] button inside `container` to add that item to the cart. */
function wireAddToCartButtons(container) {
  container.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const menuItemId = Number(btn.dataset.addId);
      if (!Auth.isLoggedIn()) {
        location.href = `/login.html?redirect=${encodeURIComponent(location.pathname + location.search)}`;
        return;
      }
      btn.disabled = true;
      try {
        await Api.addToCart({ menuItemId, quantity: 1 });
        toast("Added to cart", "success");
        refreshCartBadge();
      } catch (err) {
        showError(err, "Could not add item to cart.");
      } finally {
        btn.disabled = false;
      }
    });
  });
}
