/* LibrairiePro - Brands page logic */

let BRANDS = [];
let EDITING_ID = null;

async function loadBrands() {
  BRANDS = await Api.get("/api/brands");
  renderBrandsTable(BRANDS);
}

function renderBrandsTable(list) {
  const container = document.getElementById("tableArea");

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state"><h3>لا توجد علامات تجارية</h3></div>
      </div>`;
    return;
  }

  const rows = list.map(b => `
    <tr>
      <td>${b.id}</td>
      <td><span class="badge badge-muted">${b.code || "—"}</span></td>
      <td><strong>${escapeHtml(b.name)}</strong></td>
      <td>${escapeHtml(b.nameAr || "—")}</td>
      <td>${escapeHtml(b.country || "—")}</td>
      <td>${b.active
            ? '<span class="badge badge-success">نشط</span>'
            : '<span class="badge badge-danger">معطل</span>'}</td>
      <td>
        <button class="btn btn-outline" data-action="edit" data-id="${b.id}">تعديل</button>
        <button class="btn btn-danger" data-action="delete" data-id="${b.id}">حذف</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th><th>الرمز</th><th>الاسم (EN)</th><th>الاسم (AR)</th>
            <th>البلد</th><th>الحالة</th><th>إجراءات</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  container.querySelectorAll("[data-action='edit']").forEach(x =>
    x.addEventListener("click", () => openEditModal(Number(x.dataset.id))));
  container.querySelectorAll("[data-action='delete']").forEach(x =>
    x.addEventListener("click", () => handleDelete(Number(x.dataset.id))));
}

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "علامة تجارية جديدة";
  document.getElementById("formName").value = "";
  document.getElementById("formNameAr").value = "";
  document.getElementById("formCode").value = "";
  document.getElementById("formCountry").value = "";
  document.getElementById("formDescription").value = "";
  document.getElementById("formActive").checked = true;
  showModal();
}

function openEditModal(id) {
  const b = BRANDS.find(x => x.id === id);
  if (!b) return;
  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "تعديل علامة #" + id;
  document.getElementById("formName").value = b.name || "";
  document.getElementById("formNameAr").value = b.nameAr || "";
  document.getElementById("formCode").value = b.code || "";
  document.getElementById("formCountry").value = b.country || "";
  document.getElementById("formDescription").value = b.description || "";
  document.getElementById("formActive").checked = !!b.active;
  showModal();
}

function showModal() { document.getElementById("modalBackdrop").classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();
  const payload = {
    name:        document.getElementById("formName").value.trim(),
    nameAr:      document.getElementById("formNameAr").value.trim() || null,
    code:        document.getElementById("formCode").value.trim() || null,
    country:     document.getElementById("formCountry").value.trim() || null,
    description: document.getElementById("formDescription").value.trim() || null,
    active:      document.getElementById("formActive").checked
  };

  try {
    if (EDITING_ID) {
      await Api.put("/api/brands/" + EDITING_ID, payload);
      toast("تم تحديث العلامة", "success");
    } else {
      await Api.post("/api/brands", payload);
      toast("تمت إضافة العلامة", "success");
    }
    hideModal();
    await loadBrands();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

async function handleDelete(id) {
  const b = BRANDS.find(x => x.id === id);
  if (!b) return;
  if (!confirm(`هل تريد حذف العلامة "${b.name}"؟`)) return;
  try {
    await Api.del("/api/brands/" + id);
    toast("تم الحذف", "success");
    await loadBrands();
  } catch (err) {
    toast("تعذّر الحذف: " + err.message, "error");
  }
}
