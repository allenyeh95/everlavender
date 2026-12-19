const langDateInput = document.getElementById("lang-date");
if (langDateInput) langDateInput.value = todayStr;

document.getElementById("language-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  await addModuleRow("language", {
    subject: document.getElementById("lang-subject").value.trim(),
    hours: parseFloat(document.getElementById("lang-hours").value) || 0,
    occurred_on: langDateInput.value,
    note: document.getElementById("lang-note").value.trim()
  });
  document.getElementById("lang-hours").value = "";
  document.getElementById("lang-note").value = "";
});

function renderLanguage() {
  const tbody = document.getElementById("language-list");
  if (!tbody) return;
  tbody.innerHTML = "";
  let total = 0;
  for (const r of moduleData.language) {
    const h = Number(r.hours || 0);
    total += h;
    tbody.innerHTML += `
      <tr>
        <td>${r.occurred_on || "-"}</td>
        <td>${escapeHtml(r.subject)}</td>
        <td>${h.toFixed(1)}</td>
        <td>${escapeHtml(r.note || "")}</td>
        <td><button class="danger" onclick="deleteModuleRow('language', '${r.id}')">${t("btnDelete")}</button></td>
      </tr>`;
  }
  const totalEl = document.getElementById("lang-total-hours");
  if (totalEl) totalEl.textContent = total.toFixed(1);
}

