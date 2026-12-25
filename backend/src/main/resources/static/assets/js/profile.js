/* User profile page */

document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();
  renderLayout("الملف الشخصي");

  const user = Auth.getUser() || {};
  const roles = (user.roles || []).map(r => `<span class="badge badge-muted">${r}</span>`).join(" ");

  document.getElementById("pageContent").innerHTML = `
    <div class="card mb-3">
      <div class="card-header"><div class="card-title">معلوماتي</div></div>
      <table>
        <tr><td style="width:180px;"><strong>اسم المستخدم</strong></td><td>${escapeHtml(user.username || "")}</td></tr>
        <tr><td><strong>الاسم الكامل</strong></td><td>${escapeHtml(user.fullName || "—")}</td></tr>
        <tr><td><strong>الأدوار</strong></td><td>${roles || "—"}</td></tr>
      </table>
    </div>

    <div class="card" style="max-width:520px;">
      <div class="card-header"><div class="card-title">تغيير كلمة المرور</div></div>
      <form id="pwdForm">
        <div class="form-group">
          <label class="form-label">كلمة المرور الحالية *</label>
          <input class="form-control" id="currentPwd" type="password" required>
        </div>
        <div class="form-group">
          <label class="form-label">كلمة المرور الجديدة *</label>
          <input class="form-control" id="newPwd" type="password" required minlength="4">
        </div>
        <div class="form-group">
          <label class="form-label">تأكيد كلمة المرور الجديدة *</label>
          <input class="form-control" id="confirmPwd" type="password" required minlength="4">
        </div>
        <button type="submit" class="btn btn-primary">حفظ كلمة المرور الجديدة</button>
      </form>
    </div>
  `;

  document.getElementById("pwdForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = document.getElementById("currentPwd").value;
    const newPwd = document.getElementById("newPwd").value;
    const confirmPwd = document.getElementById("confirmPwd").value;

    if (newPwd !== confirmPwd) {
      toast("كلمتا المرور غير متطابقتين", "error");
      return;
    }

    try {
      await Api.post("/api/users/me/change-password", {
        currentPassword: current,
        newPassword: newPwd
      });
      toast("تم تغيير كلمة المرور بنجاح", "success");
      e.target.reset();
    } catch (err) {
      toast("خطأ: " + err.message, "error");
    }
  });
});



