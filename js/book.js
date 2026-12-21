function parseBookProgress(raw) {
  const str = String(raw || "").trim();
  const match = str.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (match) {
    return {
      current: Math.max(0, Number(match[1]) || 0),
      total: Math.max(0, Number(match[2]) || 0)
    };
  }
  return { current: 0, total: 0 };
}

function formatBookProgress(current, total) {
  return `${Math.max(0, Number(current) || 0)}/${Math.max(0, Number(total) || 0)}`;
}

function isBookFinished(r) {
  if (r.finished === true || r.status === "done") return true;
  const { current, total } = parseBookProgress(r.progress);
  return total > 0 && current >= total;
}

function toggleBookForm(forceOpen) {
  const panel = document.getElementById("book-form-panel");
  const btn = document.getElementById("btn-book-toggle-form");
  if (!panel) return;

  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : panel.classList.contains("hidden");

  panel.classList.toggle("hidden", !shouldOpen);
  if (btn) {
    btn.setAttribute("aria-expanded", String(shouldOpen));
    btn.textContent = shouldOpen ? "×" : "+";
  }

  if (shouldOpen) {
    document.getElementById("bk-title")?.focus();
  }
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#btn-book-toggle-form")) {
    toggleBookForm();
  }
});

document.getElementById("book-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rawProgress = document.getElementById("bk-progress").value.trim() || "0/0";
  const { current, total } = parseBookProgress(rawProgress);
  await addModuleRow("book", {
    title: document.getElementById("bk-title").value.trim(),
    author: document.getElementById("bk-author").value.trim(),
    progress: formatBookProgress(current, total),
    rating: Number(document.getElementById("bk-rating").value) || 5,
    note: document.getElementById("bk-note").value.trim(),
    status: "reading",
    finished: false
  });
  document.getElementById("bk-title").value = "";
  document.getElementById("bk-author").value = "";
  document.getElementById("bk-progress").value = "";
  document.getElementById("bk-note").value = "";
  toggleBookForm(false);
});

async function updateBookProgress(id, currentVal, totalVal, noteVal) {
  const item = moduleData.book.find((r) => String(r.id) === String(id));
  if (!item) return;

  const parsed = parseBookProgress(item.progress);
  const current = currentVal !== undefined ? Math.max(0, Number(currentVal) || 0) : parsed.current;
  const total = totalVal !== undefined ? Math.max(0, Number(totalVal) || 0) : parsed.total;
  const note = noteVal !== undefined ? String(noteVal).trim() : String(item.note || "");
  const progress = formatBookProgress(current, total);

  item.progress = progress;
  item.note = note;
  saveLocalModule("book", moduleData.book);

  const { error } = await db.from("book").update({ progress, note }).eq("id", id);
  if (!error) await loadModule("book");
  renderBook();
}

async function finishBook(id) {
  const item = moduleData.book.find((r) => String(r.id) === String(id));
  if (!item) return;

  const curInput = document.getElementById(`bk-cur-${id}`);
  const totInput = document.getElementById(`bk-tot-${id}`);
  const noteInput = document.getElementById(`bk-note-${id}`);

  const current = curInput ? Math.max(0, Number(curInput.value) || 0) : parseBookProgress(item.progress).current;
  const total = totInput ? Math.max(current, Number(totInput.value) || 0) : parseBookProgress(item.progress).total;
  const note = noteInput ? noteInput.value.trim() : String(item.note || "");
  const finalPages = total > 0 ? total : current;
  const progress = formatBookProgress(finalPages, finalPages);

  item.progress = progress;
  item.note = note;
  item.status = "done";
  item.finished = true;
  saveLocalModule("book", moduleData.book);

  const { error } = await db.from("book").update({ progress, note, status: "done", finished: true }).eq("id", id);
  if (!error) await loadModule("book");
  renderBook();
}

function renderBook() {
  const progressContainer = document.getElementById("book-progress-list");
  const tbody = document.getElementById("book-list");
  if (!progressContainer || !tbody) return;

  const inProgress = moduleData.book.filter((r) => !isBookFinished(r));
  const history = moduleData.book.filter((r) => isBookFinished(r));

  progressContainer.innerHTML = "";
  if (!inProgress.length) {
    progressContainer.innerHTML = `<div class="msg">${t("msgNoInProgressBooks")}</div>`;
  } else {
    inProgress.forEach((r, idx) => {
      const { current, total } = parseBookProgress(r.progress);
      const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
      const div = document.createElement("div");
      div.className = "book-progress-item";
      div.innerHTML = `
        <div class="book-item-header">
          <div class="book-item-title">${escapeHtml(r.title)}</div>
          <div class="book-item-meta">${escapeHtml(r.author || "-")}</div>
        </div>
        <div class="book-bar-row">
          <span class="book-index-badge">${idx + 1}</span>
          <div class="book-track">
            <div class="book-fill" style="width:${pct}%"></div>
          </div>
          <span class="book-pct-text">${pct}%</span>
          <div class="book-pages-group">
            <input id="bk-cur-${r.id}" type="number" min="0" value="${current}" placeholder="${t("bookCurrentPagePh")}" onchange="updateBookProgress('${r.id}', this.value, document.getElementById('bk-tot-${r.id}').value, document.getElementById('bk-note-${r.id}').value)" />
            <span>/</span>
            <input id="bk-tot-${r.id}" type="number" min="0" value="${total}" placeholder="${t("bookTotalPagePh")}" onchange="updateBookProgress('${r.id}', document.getElementById('bk-cur-${r.id}').value, this.value, document.getElementById('bk-note-${r.id}').value)" />
          </div>
          <button type="button" class="small" onclick="finishBook('${r.id}')">${t("btnFinish")}</button>
        </div>
        <div class="book-note-row">
          <input id="bk-note-${r.id}" type="text" value="${escapeHtml(r.note || "")}" placeholder="${t("bookNotePh")}" onchange="updateBookProgress('${r.id}', document.getElementById('bk-cur-${r.id}').value, document.getElementById('bk-tot-${r.id}').value, this.value)" />
          <button type="button" class="danger" onclick="deleteModuleRow('book', '${r.id}')">${t("btnDelete")}</button>
        </div>
      `;
      progressContainer.appendChild(div);
    });
  }

  tbody.innerHTML = "";
  if (!history.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="msg">${t("msgNoFinishedBooks")}</td></tr>`;
  } else {
    for (const r of history) {
      const stars = "★".repeat(Number(r.rating || 0)) + "☆".repeat(Math.max(0, 5 - Number(r.rating || 0)));
      tbody.innerHTML += `
        <tr>
          <td>${escapeHtml(r.title)}</td>
          <td>${escapeHtml(r.author || "-")}</td>
          <td>${escapeHtml(r.progress || "-")}</td>
          <td>${stars}</td>
          <td>${escapeHtml(r.note || "")}</td>
          <td><button class="danger" onclick="deleteModuleRow('book', '${r.id}')">${t("btnDelete")}</button></td>
        </tr>`;
    }
  }
}
