let categoriesCache = [];

document.addEventListener("DOMContentLoaded", async () => {
  if (!renderAdminLayout({ active: "categories", title: "Categories" })) return;

  adminContent().innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>All Categories</h3>
        <button class="btn btn-primary" id="add-category-btn">+ Add Category</button>
      </div>
      <div class="table-scroll">
        <table class="admin-table">
          <thead><tr><th>Icon</th><th>Name</th><th>Display Order</th><th></th></tr></thead>
          <tbody id="category-rows"><tr class="empty-row"><td colspan="4"><div class="spinner-wrap"><span class="spinner"></span></div></td></tr></tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-category-btn").addEventListener("click", () => openCategoryForm());
  document.getElementById("save-category-btn").addEventListener("click", saveCategory);

  loadCategories();
});

async function loadCategories() {
  const tbody = document.getElementById("category-rows");
  try {
    categoriesCache = await Api.getCategories();
    tbody.innerHTML = categoriesCache.length
      ? categoriesCache.map(categoryRow).join("")
      : `<tr class="empty-row"><td colspan="4">No categories yet.</td></tr>`;

    tbody.querySelectorAll("[data-edit]").forEach((btn) =>
      btn.addEventListener("click", () => openCategoryForm(Number(btn.dataset.edit)))
    );
    tbody.querySelectorAll("[data-delete]").forEach((btn) =>
      btn.addEventListener("click", () => deleteCategory(Number(btn.dataset.delete)))
    );
  } catch (err) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">Could not load categories.</td></tr>`;
    showError(err, "Could not load categories.");
  }
}

function categoryRow(c) {
  return `
    <tr>
      <td style="font-size:1.3rem;">${escapeHtml(c.iconName || "🍽️")}</td>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td>${c.displayOrder}</td>
      <td>
        <button class="btn btn-outline btn-sm" data-edit="${c.id}">Edit</button>
        <button class="btn btn-danger btn-sm" data-delete="${c.id}">Delete</button>
      </td>
    </tr>
  `;
}

function openCategoryForm(id) {
  const cat = id ? categoriesCache.find((c) => c.id === id) : null;
  document.getElementById("category-modal-title").textContent = cat ? "Edit Category" : "Add Category";
  document.getElementById("cat-id").value = cat ? cat.id : "";
  document.getElementById("cat-name").value = cat ? cat.name : "";
  document.getElementById("cat-icon").value = cat ? cat.iconName || "" : "";
  document.getElementById("cat-order").value = cat ? cat.displayOrder : (categoriesCache.length + 1);
  openModal("category-modal");
}

async function saveCategory() {
  const id = document.getElementById("cat-id").value;
  const dto = {
    name: document.getElementById("cat-name").value.trim(),
    iconName: document.getElementById("cat-icon").value.trim() || null,
    displayOrder: Number(document.getElementById("cat-order").value || 0)
  };
  if (!dto.name) {
    toast("Category name is required.", "error");
    return;
  }

  try {
    if (id) await Api.updateCategory(id, dto);
    else await Api.createCategory(dto);
    toast("Category saved.", "success");
    closeModal("category-modal");
    loadCategories();
  } catch (err) {
    showError(err, "Could not save category.");
  }
}

async function deleteCategory(id) {
  if (!confirm("Delete this category? Menu items in it will need reassigning.")) return;
  try {
    await Api.deleteCategory(id);
    toast("Category deleted.", "success");
    loadCategories();
  } catch (err) {
    showError(err, "Could not delete category (it may still have menu items).");
  }
}
