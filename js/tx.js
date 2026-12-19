const txTypeSelect = document.getElementById("tx-type");
const txCategorySelect = document.getElementById("tx-category");
const btnSortDate = document.getElementById("btn-sort-date");
const sortDateArrow = document.getElementById("sort-date-arrow");

const txDateInput = document.getElementById("tx-date");
if (txDateInput) txDateInput.value = todayStr;

function syncCategoryOptions(preserveSelected = true) {
  if (!txTypeSelect || !txCategorySelect) return;
  const type = txTypeSelect.value === "income" ? "income" : "expense";
  const options = CATEGORIES_BY_TYPE[type];
  const prev = preserveSelected ? txCategorySelect.value : "";
  txCategorySelect.innerHTML = options.map((code) => `<option value="${code}">${formatCategory(code)}</option>`).join("");
  txCategorySelect.value = options.includes(prev) ? prev : options[0];
}

function syncSortIndicator() {
  if (!sortDateArrow || !btnSortDate) return;
  sortDateArrow.textContent = txSortAsc ? "▲" : "▼";
  const label = txSortAsc ? t("sortTitleAsc") : t("sortTitleDesc");
  btnSortDate.title = label;
  btnSortDate.setAttribute("aria-label", label);
}

function sortTransactions(rows) {
  const dir = txSortAsc ? 1 : -1;
  return [...rows].sort((a, b) => {
    const d = String(a.occurred_on || "").localeCompare(String(b.occurred_on || ""));
    if (d !== 0) return d * dir;
    const c = String(a.created_at || "").localeCompare(String(b.created_at || ""));
    if (c !== 0) return c * dir;
    return String(a.id || "").localeCompare(String(b.id || "")) * dir;
  });
}

txTypeSelect?.addEventListener("change", () => syncCategoryOptions(false));
btnSortDate?.addEventListener("click", () => {
  txSortAsc = !txSortAsc;
  localStorage.setItem("tx_sort_asc", String(txSortAsc));
  syncSortIndicator();
  renderTransactions(cachedTx);
});

document.getElementById("tx-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  const payload = {
    user_id: user.id,
    type: txTypeSelect.value,
    amount: parseFloat(document.getElementById("tx-amount").value),
    category: txCategorySelect.value,
    occurred_on: txDateInput.value,
    note: document.getElementById("tx-note").value.trim()
  };
  const { error } = await db.from("transactions").insert(payload);
  if (error) return alert(t("errAddTx") + error.message);
  document.getElementById("tx-amount").value = "";
  document.getElementById("tx-note").value = "";
  loadTransactions();
});

async function loadTransactions() {
  const { data, error } = await db.from("transactions").select("*").order("occurred_on", { ascending: txSortAsc });
  if (error) return console.error(error);
  cachedTx = data || [];
  renderTransactions(cachedTx);
}

function renderTransactions(data) {
  const tbody = document.getElementById("tx-list");
  if (!tbody) return;
  const sorted = sortTransactions(data);
  let balance = 0;
  tbody.innerHTML = "";
  for (const row of sorted) {
    const amt = Number(row.amount);
    balance += row.type === "income" ? amt : -amt;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.occurred_on}</td>
      <td>${escapeHtml(formatCategory(row.category))}</td>
      <td class="${row.type}">${row.type === "income" ? "+" : "-"}${amt.toFixed(2)}</td>
      <td>${escapeHtml(row.note || "")}</td>
      <td><button class="danger" onclick="deleteTx('${row.id}')">${t("btnDelete")}</button></td>
    `;
    tbody.appendChild(tr);
  }
  const balanceEl = document.getElementById("tx-balance");
  if (balanceEl) balanceEl.textContent = balance.toFixed(2);
}

function escapeCsvCell(val) {
  const str = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

document.getElementById("btn-export-csv")?.addEventListener("click", () => {
  const sorted = sortTransactions(cachedTx);
  if (!sorted.length) return alert(t("msgNoTxToExport"));
  const rows = sorted.map((row) => {
    const amt = Number(row.amount);
    const signedAmt = row.type === "income" ? amt.toFixed(2) : (-amt).toFixed(2);
    return [row.occurred_on, row.type === "income" ? t("typeIncome") : t("typeExpense"), formatCategory(row.category), row.note || "", signedAmt]
      .map(escapeCsvCell).join(",");
  });
  const csv = "\uFEFF" + [t("csvHeaders").map(escapeCsvCell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `transactions-${todayStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

async function deleteTx(id) {
  const { error } = await db.from("transactions").delete().eq("id", id);
  if (error) return alert(t("errDeleteTx") + error.message);
  loadTransactions();
}

syncCategoryOptions(false);
syncSortIndicator();

