/* LibrairiePro - Units page logic */

let UNITS = [];
let EDITING_ID = null;

const UNIT_TYPES = [
  { value: "COUNT",  label: "عدد" },
  { value: "WEIGHT", label: "وزن" },
  { value: "VOLUME", label: "حجم" },
  { value: "LENGTH", label: "طول" }
];

function unitTypeLabel(v) {
  const t = UNIT_TYPES.find(x => x.value === v);
  return t ? t.label : v;
}

async function loadUnits() {
  UNITS = await Api.get("/api/units");
  renderUnitsTable(UNITS);
}

function renderUnitsTable(list) {
  const container = document.getElementById("tableArea");

  if (!list.length) {
    container.innerHTML = `
      <div class="table-wrapper">
        <div class="empty-state"><h3>لا توجد وحدات</h3></div>
      </div>`;
    return;
  }

  const rows = list.map(u => `
    <tr>
      <td>${u.id}</td>
      <td><span class="badge badge-muted">${u.code}</span></td>
      <td><strong>${escapeHtml(u.name)}</strong></td>
      <td>${escapeHtml(u.nameAr || "—")}</td>
      <td>${escapeHtml(u.symbol || "—")}</td>
      <td>${unitTypeLabel(u.type)}</td>
      <td>${u.allowDecimals ? "نعم" : "لا"}</td>
      <td>${u.sortOrder ?? 0}</td>
      <td>${u.active
            ? '<span class="badge badge-success">نشط</span>'
            : '<span class="badge badge-danger">معطل</span>'}</td>
      <td>
        <button class="btn btn-outline" data-action="edit" data-id="${u.id}">تعديل</button>
        <button class="btn btn-danger" data-action="delete" data-id="${u.id}">حذف</button>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th><th>الرمز</th><th>الاسم (EN)</th><th>الاسم (AR)</th>
            <th>الرمز المختصر</th><th>النوع</th><th>كسور عشرية</th>
            <th>الترتيب</th><th>الحالة</th><th>إجراءات</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  container.querySelectorAll("[data-action='edit']").forEach(b =>
    b.addEventListener("click", () => openEditModal(Number(b.dataset.id))));
  container.querySelectorAll("[data-action='delete']").forEach(b =>
    b.addEventListener("click", () => handleDelete(Number(b.dataset.id))));
}

function fillTypeDropdown(selected) {
  const sel = document.getElementById("formType");
  sel.innerHTML = UNIT_TYPES.map(t =>
    `<option value="${t.value}" ${t.value === selected ? "selected" : ""}>${t.label}</option>`
  ).join("");
}

function openCreateModal() {
  EDITING_ID = null;
  document.getElementById("modalTitle").textContent = "وحدة جديدة";
  document.getElementById("formName").value = "";
  document.getElementById("formNameAr").value = "";
  document.getElementById("formCode").value = "";
  document.getElementById("formSymbol").value = "";
  document.getElementById("formSortOrder").value = "0";
  document.getElementById("formAllowDecimals").checked = false;
  document.getElementById("formActive").checked = true;
  fillTypeDropdown("COUNT");
  showModal();
}

function openEditModal(id) {
  const u = UNITS.find(x => x.id === id);
  if (!u) return;

  EDITING_ID = id;
  document.getElementById("modalTitle").textContent = "تعديل وحدة #" + id;
  document.getElementById("formName").value = u.name || "";
  document.getElementById("formNameAr").value = u.nameAr || "";
  document.getElementById("formCode").value = u.code || "";
  document.getElementById("formSymbol").value = u.symbol || "";
  document.getElementById("formSortOrder").value = u.sortOrder ?? 0;
  document.getElementById("formAllowDecimals").checked = !!u.allowDecimals;
  document.getElementById("formActive").checked = !!u.active;
  fillTypeDropdown(u.type || "COUNT");
  showModal();
}

function showModal() { document.getElementById("modalBackdrop").classList.remove("hidden"); }
function hideModal() { document.getElementById("modalBackdrop").classList.add("hidden"); }

async function submitForm(e) {
  e.preventDefault();

  const payload = {
    name:          document.getElementById("formName").value.trim(),
    nameAr:        document.getElementById("formNameAr").value.trim() || null,
    code:          document.getElementById("formCode").value.trim(),
    symbol:        document.getElementById("formSymbol").value.trim() || null,
    type:          document.getElementById("formType").value,
    allowDecimals: document.getElementById("formAllowDecimals").checked,
    sortOrder:     Number(document.getElementById("formSortOrder").value) || 0,
    active:        document.getElementById("formActive").checked
  };

  try {
    if (EDITING_ID) {
      await Api.put("/api/units/" + EDITING_ID, payload);
      toast("تم تحديث الوحدة", "success");
    } else {
      await Api.post("/api/units", payload);
      toast("تمت إضافة الوحدة", "success");
    }
    hideModal();
    await loadUnits();
  } catch (err) {
    toast("خطأ: " + err.message, "error");
  }
}

async function handleDelete(id) {
  const u = UNITS.find(x => x.id === id);
  if (!u) return;
  if (!confirm(`هل تريد حذف الوحدة "${u.name}"؟`)) return;

  try {
    await Api.del("/api/units/" + id);
    toast("تم الحذف", "success");
    await loadUnits();
  } catch (err) {
    toast("تعذّر الحذف: " + err.message, "error");
  }
}
