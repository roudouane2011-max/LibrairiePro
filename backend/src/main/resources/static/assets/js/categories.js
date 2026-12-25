/* LibrairiePro - Categories page logic */

let CATEGORIES = [];
let EDITING_ID = null;

async function loadCategories() {
  CATEGORIES = await Api.get("/api/categories");
  renderCategoriesTable(CATEGORIES);
}

function renderCategoriesTable(list) {
  const container = document.getElementById("tableArea");

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state">
          <h3>لا توجد فئات</h3>
          <p>ابدأ بإضافة فئة جديدة.</p>
        </div>
      </div>`;
    return;
  }

  const rows = list.map(c => `
    <tr>
      <td>${c.id}</td>
      <td><span class="badge badge-muted">${c.code || "—"}</span></td>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td>${escapeHtml(c.nameAr || "—")}</td>
      <td>${escapeHtml(c.parentName || "—")}</td>
      <td>${c.sortOrder ?? 0}</td>
      <td>${c.active
            ? '<span class="badge badge-success">نشط</span>'
            : '<span class="badge badge-danger">معطل</span>'}</td>
      <td>
        <button class="btn btn-outline" data-action="edit" data-id="${c.id}">تعديل</button>
        <button class="btn btn-danger" data-action="delete" data-id="${c.id}">حذف</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>الرمز</th>
            <th>الاسم (EN)</th>
            <th>الاسم (AR)</th>
            <th>الفئة الأب</th>
            <th>الترتيب</th>
            <th>الحالة</th>
            <th>إجراءات</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  container.querySelectorAll("[data-action='edit']").forEach(b =>
    b.addEventListener("click", () => openEditModal(Number(b.dataset.id)))
  );
  container.querySelectorAll("[data-action='delete']").forEach(b =>
    b.addEventListener("click", () => handleDelete(Number(b.dataset.id)))
  );
}

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "فئة جديدة";
  document.getElementById("formName").value = "";
  document.getElementById("formNameAr").value = "";
  document.getElementById("formCode").value = "";
  document.getElementById("formDescription").value = "";
  document.getElementById("formSortOrder").value = "0";
  document.getElementById("formActive").checked = true;

  fillParentDropdown(null);
  showModal();
}

function openEditModal(id) {
  const c = CATEGORIES.find(x => x.id === id);
  if (!c) return;

  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "تعديل فئة #" + id;
  document.getElementById("formName").value = c.name || "";
  document.getElementById("formNameAr").value = c.nameAr || "";
  document.getElementById("formCode").value = c.code || "";
  document.getElementById("formDescription").value = c.description || "";
  document.getElementById("formSortOrder").value = c.sortOrder ?? 0;
  document.getElementById("formActive").checked = !!c.active;

  fillParentDropdown(c.parentId);
  showModal();
}

function fillParentDropdown(selectedId) {
  const sel = document.getElementById("formParent");
  sel.innerHTML = `<option value="">— بدون أب —</option>` +
    CATEGORIES
      .filter(c => c.id !== EDITING_ID)
      .map(c => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>
                   ${escapeHtml(c.name)}
                 </option>`)
      .join("");
}

function showModal() {
  document.getElementById("modalBackdrop").classList.remove("hidden");
}

function hideModal() {
  document.getElementById("modalBackdrop").classList.add("hidden");
}

async function submitForm(e) {
  e.preventDefault();

  const payload = {
    name:        document.getElementById("formName").value.trim(),
    nameAr:      document.getElementById("formNameAr").value.trim() || null,
    code:        document.getElementById("formCode").value.trim() || null,
    description: document.getElementById("formDescription").value.trim() || null,
    sortOrder:   Number(document.getElementById("formSortOrder").value) || 0,
    active:      document.getElementById("formActive").checked,
    parentId:    document.getElementById("formParent").value
                   ? Number(document.getElementById("formParent").value)
                   : null
  };

  try {
    if (EDITING_ID) {
      await Api.put("/api/categories/" + EDITING_ID, payload);
      toast("تم تحديث الفئة", "success");
    } else {
      await Api.post("/api/categories", payload);
      toast("تمت إضافة الفئة", "success");
    }
    hideModal();
    await loadCategories();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

async function handleDelete(id) {
  const c = CATEGORIES.find(x => x.id === id);
  if (!c) return;

  if (!confirm(`هل تريد حذف الفئة "${c.name}"؟`)) return;

  try {
    await Api.del("/api/categories/" + id);
    toast("تم الحذف", "success");
    await loadCategories();
  } catch (err) {
    toast("تعذّر الحذف: " + err.message, "error");
  }
}
