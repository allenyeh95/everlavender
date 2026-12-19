document.getElementById("school-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  await addModuleRow("school", {
    course: document.getElementById("sc-course").value.trim(),
    task: document.getElementById("sc-task").value.trim(),
    due_date: document.getElementById("sc-due").value || null,
    status: document.getElementById("sc-status").value
  });
  document.getElementById("sc-task").value = "";
});

async function updateSchoolStatus(id, status) {
  const { error } = await db.from("school").update({ status }).eq("id", id);
  if (error) {
    const item = moduleData.school.find((r) => r.id === id);
    if (item) {
      item.status = status;
      saveLocalModule("school", moduleData.school);
    }
  }
}

function renderSchool() {
  const tbody = document.getElementById("school-list");
  if (!tbody) return;
  tbody.innerHTML = "";
  for (const r of moduleData.school) {
    tbody.innerHTML += `
      <tr>
        <td>${r.due_date || "-"}</td>
        <td>${escapeHtml(r.course)}</td>
        <td>${escapeHtml(r.task)}</td>
        <td>
          <select onchange="updateSchoolStatus('${r.id}', this.value)">
            <option value="todo" ${r.status === "todo" ? "selected" : ""}>${t("statusTodo")}</option>
            <option value="doing" ${r.status === "doing" ? "selected" : ""}>${t("statusDoing")}</option>
            <option value="done" ${r.status === "done" ? "selected" : ""}>${t("statusDone")}</option>
          </select>
        </td>
        <td><button class="danger" onclick="deleteModuleRow('school', '${r.id}')">${t("btnDelete")}</button></td>
      </tr>`;
  }
}

