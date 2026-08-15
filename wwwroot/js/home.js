document.addEventListener("DOMContentLoaded", async () => {
  renderLayout({ active: "home" });

  const catBox = document.getElementById("category-scroll");
  const gridBox = document.getElementById("popular-grid");

  try {
    const [categories, items] = await Promise.all([
      Api.getCategories(),
      Api.getMenuItems({ sort: "rating" })
    ]);

    catBox.innerHTML = categories.length
      ? categories
          .map(
            (c) =>
              `<a href="/menu.html?categoryId=${c.id}" class="category-pill">${CategoryEmoji[c.name] || "🍽️"} ${escapeHtml(c.name)}</a>`
          )
          .join("")
      : `<div class="empty-state"><div class="ico">🍽️</div>No categories yet.</div>`;

    const popular = items.slice(0, 6);
    gridBox.innerHTML = popular.length
      ? popular.map(renderFoodCard).join("")
      : `<div class="empty-state"><div class="ico">🍽️</div>No dishes yet — check back soon!</div>`;
    wireAddToCartButtons(gridBox);
  } catch (err) {
    showError(err, "Could not load the menu.");
    catBox.innerHTML = `<div class="empty-state">Could not load categories.</div>`;
    gridBox.innerHTML = `<div class="empty-state">Could not load dishes.</div>`;
  }
});
