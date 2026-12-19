const PLAN_CATEGORIES = ["school", "book", "exercise", "trading", "language"];

function formatPlanCategory(cat) {
  const key = String(cat || "school").toLowerCase();
  const map = I18N?.[currentLang]?.scoreCategories || {};
  return map[key] || key;
}

document.getElementById("plan-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;

  const category = PLAN_CATEGORIES.includes(document.getElementById("plan-category")?.value)
    ? document.getElementById("plan-category").value
    : "school";
  const rawScore = Number(document.getElementById("plan-score")?.value);
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(50, rawScore)) : 0;

  const payload = {
    user_id: user.id,
    category,
    title: document.getElementById("plan-title").value.trim(),
    target_date: document.getElementById("plan-date").value || null,
    score,
    status: document.getElementById("plan-status").value,
    score_claimed: false
  };

  const { error } = await db.from("plans").insert(payload);
  if (error) return alert(t("errAddPlan") + error.message);

  document.getElementById("plan-title").value = "";
  loadPlans();
});

async function loadPlans() {
  const { data, error } = await db
    .from("plans")
    .select("*")
    .order("target_date", { ascending: true, nullsFirst: false });
  if (error) return console.error(error);
  cachedPlans = data || [];
  renderPlans(cachedPlans);
}

function renderPlans(data) {
  const tbody = document.getElementById("plan-list");
  if (!tbody) return;
  tbody.innerHTML = "";

  for (const row of data) {
    const scoreVal = Number(row.score || 0);
    const catLabel = formatPlanCategory(row.category);
    const claimed = Boolean(row.score_claimed);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.target_date || "-"}</td>
      <td>
        <div>${escapeHtml(row.title)}</div>
        <div style="font-size:12px; color:#64748b;">${escapeHtml(catLabel)}</div>
      </td>
      <td>+${scoreVal}</td>
      <td>
        <select onchange="updatePlanStatus('${row.id}', this.value)">
          <option value="todo" ${row.status === "todo" ? "selected" : ""}>${t("statusTodo")}</option>
          <option value="doing" ${row.status === "doing" ? "selected" : ""}>${t("statusDoing")}</option>
          <option value="done" ${row.status === "done" ? "selected" : ""}>${t("statusDone")}</option>
          <option value="emergency" ${row.status === "emergency" ? "selected" : ""}>${t("statusEmergency")}</option>
        </select>
      </td>
      <td style="display:flex; gap:6px; flex-wrap:wrap;">
        <button class="danger" onclick="deletePlan('${row.id}')">${t("btnDelete")}</button>
        <button type="button" class="small ${claimed ? "secondary" : ""}" onclick="applyPlanScore('${row.id}')">${t("btnApplyScore")}</button>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

async function applyPlanScore(id) {
  const row = cachedPlans.find((p) => String(p.id) === String(id));
  if (!row) return;
  if (row.score_claimed) return alert(t("msgScoreAlreadyApplied"));

  const category = PLAN_CATEGORIES.includes(row.category) ? row.category : "school";
  const addVal = Number(row.score || 0);

  if (typeof adjustScore === "function") {
    await adjustScore(category, addVal);
  }

  row.score_claimed = true;
  const { error } = await db.from("plans").update({ score_claimed: true }).eq("id", id);
  if (error) console.error("PLAN SCORE CLAIM ERROR:", error);

  renderPlans(cachedPlans);
  alert(t("msgScoreApplied"));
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


