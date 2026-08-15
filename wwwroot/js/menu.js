let allCategories = [];
let debounceTimer = null;

document.addEventListener("DOMContentLoaded", async () => {
  renderLayout({ active: "menu" });

  const categoryLinks = document.getElementById("category-links");
  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");

  try {
    allCategories = await Api.getCategories();
    renderCategoryLinks();
  } catch (err) {
    categoryLinks.innerHTML = `<div class="empty-state">Could not load categories.</div>`;
  }

  await loadMenu();

  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadMenu, 350);
  });
  sortSelect.addEventListener("change", loadMenu);
});

function renderCategoryLinks() {
  const activeId = qs("categoryId");
  const categoryLinks = document.getElementById("category-links");
  const allLink = `<a href="/menu.html" class="sidebar-link ${!activeId ? "active" : ""}">🍽️ All Categories</a>`;
  const links = allCategories
    .map(
      (c) =>
        `<a href="/menu.html?categoryId=${c.id}" class="sidebar-link ${String(c.id) === activeId ? "active" : ""}">${CategoryEmoji[c.name] || "🍽️"} ${escapeHtml(c.name)}</a>`
    )
    .join("");
  categoryLinks.innerHTML = allLink + links;

  const heading = document.getElementById("menu-heading");
  if (activeId) {
    const cat = allCategories.find((c) => String(c.id) === activeId);
    heading.textContent = cat ? cat.name + " Dishes" : "Our Menu";
  } else {
    heading.textContent = "Our Menu";
  }
}

async function loadMenu() {
  const grid = document.getElementById("menu-grid");
  grid.innerHTML = `<div class="spinner-wrap"><span class="spinner"></span> Loading menu…</div>`;

  const categoryId = qs("categoryId") || undefined;
  const search = document.getElementById("search-input").value.trim() || undefined;
  const sort = document.getElementById("sort-select").value || undefined;

  try {
    const items = await Api.getMenuItems({ categoryId, search, sort });
    grid.innerHTML = items.length
      ? items.map(renderFoodCard).join("")
      : `<div class="empty-state"><div class="ico">🔍</div>No dishes match your search.</div>`;
    wireAddToCartButtons(grid);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">Could not load the menu. Please try again.</div>`;
    showError(err, "Could not load the menu.");
  }
}
