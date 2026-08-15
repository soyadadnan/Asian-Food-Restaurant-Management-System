let menuItemsCache = [];
let categoriesForItems = [];

document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "menu-items", title: "Menu Items" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>All Menu Items</h3>
        <button class="btn btn-primary" id="add-item-btn">+ Add Menu Item</button>
      </div>
      <div class="toolbar" style="margin-bottom:14px;">
        <input type="search" id="item-search" placeholder="Search items..." />
      </div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Item</th><th>Category</th><th>Price</th><th>Rating</th><th>Status</th><th></th></tr></thead>
          <tbody id="item-rows"><tr class="empty-row"><td colspan="6"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  try {
    categoriesForItems = await Api.getCategories();
    document.getElementById("item-category").innerHTML = categoriesForItems
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
      .join("");
  } catch {
    /* categories will just be empty in the dropdown */
  }

  document.getElementById("add-item-btn").addEventListener("click", () => openItemForm());
  document.getElementById("save-item-btn").addEventListener("click", saveItem);
  document.getElementById("item-search").addEventListener("input", (e) => renderItemRows(e.target.value));

  loadItems();
});

async function loadItems() {
  try {
    // Note: GET /api/menuitems only returns IsAvailable=true items (that's how
    // the existing API is written for the public menu). This admin page shows
    // exactly what that endpoint returns; items marked "Hidden" here were
    // switched off from a previous session and will reappear once toggled back on.
    menuItemsCache = await Api.getMenuItems({});
    renderItemRows();
  } catch (err) {
    document.getElementById("item-rows").innerHTML = `<tr class="empty-row"><td colspan="6">Could not load items.</td></tr>`;
    showError(err, "Could not load menu items.");
  }
}

function renderItemRows(filter = "") {
  const tbody = document.getElementById("item-rows");
  const f = filter.trim().toLowerCase();
  const items = f ? menuItemsCache.filter((i) => i.name.toLowerCase().includes(f)) : menuItemsCache;

  tbody.innerHTML = items.length
    ? items.map(itemRow).join("")
    : `<tr class="empty-row"><td colspan="6">No menu items found.</td></tr>`;

  tbody.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", () => openItemForm(Number(btn.dataset.edit)))
  );
  tbody.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", () => deleteItem(Number(btn.dataset.delete)))
  );
}

function itemRow(item) {
  return `
    <tr>
      <td><strong>${escapeHtml(item.name)}</strong><div style="color:var(--a-muted); font-size:0.78rem;">${escapeHtml((item.description || "").slice(0, 60))}</div></td>
      <td>${escapeHtml(item.categoryName || "—")}</td>
      <td>${formatMoney(item.price)}</td>
      <td>★ ${Number(item.rating).toFixed(1)} (${item.ratingCount})</td>
      <td><span class="pill pill-${item.isAvailable}">${item.isAvailable ? "Available" : "Hidden"}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" data-edit="${item.id}">Edit</button>
        <button class="btn btn-danger btn-sm" data-delete="${item.id}">Delete</button>
      </td>
    </tr>
  `;
}

function openItemForm(id) {
  const item = id ? menuItemsCache.find((i) => i.id === id) : null;
  document.getElementById("item-modal-title").textContent = item ? "Edit Menu Item" : "Add Menu Item";
  document.getElementById("item-id").value = item ? item.id : "";
  document.getElementById("item-name").value = item ? item.name : "";
  document.getElementById("item-desc").value = item ? item.description || "" : "";
  document.getElementById("item-price").value = item ? item.price : "";
  document.getElementById("item-category").value = item ? item.categoryId : (categoriesForItems[0] ? categoriesForItems[0].id : "");
  document.getElementById("item-image").value = item ? item.imageUrl || "" : "";
  document.getElementById("item-available").checked = item ? item.isAvailable : true;
  openModal("item-modal");
}

async function saveItem() {
  const id = document.getElementById("item-id").value;
  const dto = {
    name: document.getElementById("item-name").value.trim(),
    description: document.getElementById("item-desc").value.trim() || null,
    price: Number(document.getElementById("item-price").value || 0),
    categoryId: Number(document.getElementById("item-category").value),
    imageUrl: document.getElementById("item-image").value.trim() || null,
    isAvailable: document.getElementById("item-available").checked
  };

  if (!dto.name || !dto.categoryId) {
    toast("Name and category are required.", "error");
    return;
  }

  try {
    if (id) await Api.updateMenuItem(id, dto);
    else await Api.createMenuItem(dto);
    toast("Menu item saved.", "success");
    closeModal("item-modal");
    loadItems();
  } catch (err) {
    showError(err, "Could not save menu item.");
  }
}

async function deleteItem(id) {
  if (!confirm("Delete this menu item?")) return;
  try {
    await Api.deleteMenuItem(id);
    toast("Menu item deleted.", "success");
    loadItems();
  } catch (err) {
    showError(err, "Could not delete menu item.");
  }
}
