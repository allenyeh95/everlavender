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
  const container = document.getElementById("plan-list");
  if (!container) return;
  container.innerHTML = "";

  const groups = new Map();
  for (const row of data) {
    const date = row.target_date || "-";
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push(row);
  }

  for (const [date, rows] of groups) {
    const section = document.createElement("section");
    section.className = "plan-date-group";

    const heading = document.createElement("h4");
    heading.className = "plan-date-heading";
    heading.textContent = date;
    section.appendChild(heading);

    const table = document.createElement("table");
    table.className = "plan-subtable";
    table.innerHTML = `
      <thead>
        <tr>
          <th>${escapeHtml(t("thTask"))}</th>
          <th>${escapeHtml(t("thScore"))}</th>
          <th>${escapeHtml(t("thStatus"))}</th>
          <th>${escapeHtml(t("thAction"))}</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

    const tbody = table.querySelector("tbody");
    for (const row of rows) {
      const scoreVal = Number(row.score || 0);
      const catLabel = formatPlanCategory(row.category);
      const claimed = Boolean(row.score_claimed);
      const rowId = escapeHtml(String(row.id));

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <div>${escapeHtml(row.title)}</div>
          <div style="font-size:12px; color:#64748b;">${escapeHtml(catLabel)}</div>
        </td>
        <td>+${scoreVal}</td>
        <td>
          <select onchange="updatePlanStatus('${rowId}', this.value)">
            <option value="todo" ${row.status === "todo" ? "selected" : ""}>${escapeHtml(t("statusTodo"))}</option>
            <option value="doing" ${row.status === "doing" ? "selected" : ""}>${escapeHtml(t("statusDoing"))}</option>
            <option value="done" ${row.status === "done" ? "selected" : ""}>${escapeHtml(t("statusDone"))}</option>
            <option value="emergency" ${row.status === "emergency" ? "selected" : ""}>${escapeHtml(t("statusEmergency"))}</option>
          </select>
        </td>
        <td class="plan-actions">
          <button class="danger" onclick="deletePlan('${rowId}')">${escapeHtml(t("btnDelete"))}</button>
          <button type="button" class="small ${claimed ? "secondary" : ""}" onclick="applyPlanScore('${rowId}')">${escapeHtml(t("btnApplyScore"))}</button>
        </td>
      `;
      tbody.appendChild(tr);
    }

    section.appendChild(table);
    container.appendChild(section);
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


