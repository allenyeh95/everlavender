document.getElementById("plan-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  const payload = {
    user_id: user.id,
    title: document.getElementById("plan-title").value.trim(),
    target_date: document.getElementById("plan-date").value || null,
    status: document.getElementById("plan-status").value
  };
  const { error } = await db.from("plans").insert(payload);
  if (error) return alert(t("errAddPlan") + error.message);
  document.getElementById("plan-title").value = "";
  loadPlans();
});

async function loadPlans() {
  const { data, error } = await db.from("plans").select("*").order("target_date", { ascending: true, nullsFirst: false });
  if (error) return console.error(error);
  cachedPlans = data || [];
  renderPlans(cachedPlans);
}

function renderPlans(data) {
  const tbody = document.getElementById("plan-list");
  if (!tbody) return;
  tbody.innerHTML = "";
  for (const row of data) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.target_date || "-"}</td>
      <td>${escapeHtml(row.title)}</td>
      <td>
        <select onchange="updatePlanStatus('${row.id}', this.value)">
          <option value="todo" ${row.status === "todo" ? "selected" : ""}>${t("statusTodo")}</option>
          <option value="emergency" ${row.status === "emergency" ? "selected" : ""}>${t("statusEmergency")}</option>
          <option value="doing" ${row.status === "doing" ? "selected" : ""}>${t("statusDoing")}</option>
          <option value="done" ${row.status === "done" ? "selected" : ""}>${t("statusDone")}</option>
        </select>
      </td>
      <td><button class="danger" onclick="deletePlan('${row.id}')">${t("btnDelete")}</button></td>
    `;
    tbody.appendChild(tr);
  }
}

async function updatePlanStatus(id, status) {
  const { error } = await db.from("plans").update({ status }).eq("id", id);
  if (error) alert(t("errUpdateStatus") + error.message);
}

async function deletePlan(id) {
  const { error } = await db.from("plans").delete().eq("id", id);
  if (error) return alert(t("errDeletePlan") + error.message);
  loadPlans();
}

