const DEFAULT_LANGUAGES = [
  "English",
  "Russian",
  "Thai",
  "Japanese",
  "Deutsch"
];

let languageList = [...DEFAULT_LANGUAGES];
const editingLangNoteIds = new Set();

function getLanguageStorageKey() {
  if (typeof localKey === "function") return localKey("language_courses");
  return "language_courses";
}

function loadLocalLanguages() {
  try {
    const raw = localStorage.getItem(getLanguageStorageKey());
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) {
      languageList = Array.from(new Set([...DEFAULT_LANGUAGES, ...parsed.map(String)]));
    }
  } catch {}
}

function saveLocalLanguages() {
  try {
    localStorage.setItem(getLanguageStorageKey(), JSON.stringify(languageList));
  } catch {}
}

function renderLanguageOptions(selectedValue) {
  const select = document.getElementById("lang-language");
  if (!select) return;
  const current = selectedValue || select.value || languageList[0] || "";
  select.innerHTML = languageList
    .map((lang) => `<option value="${escapeHtml(lang)}">${escapeHtml(lang)}</option>`)
    .join("");
  if (current && languageList.includes(current)) {
    select.value = current;
  }
}

async function addLanguageOption(name) {
  const clean = String(name || "").trim();
  if (!clean) return;
  if (!languageList.includes(clean)) {
    languageList.push(clean);
    saveLocalLanguages();
  }
  renderLanguageOptions(clean);
}

function startEditLanguageNote(id) {
  editingLangNoteIds.add(String(id));
  renderLanguage();
  const input = document.getElementById(`lang-note-edit-${id}`);
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

function cancelEditLanguageNote(id) {
  editingLangNoteIds.delete(String(id));
  renderLanguage();
}

async function saveLanguageNote(id) {
  const key = String(id);
  const input = document.getElementById(`lang-note-edit-${id}`);
  if (!input) return;

  const nextNote = input.value.trim();
  const rows = Array.isArray(moduleData?.language) ? moduleData.language : [];
  const item = rows.find((r) => String(r.id) === key);

  if (item) {
    item.note = nextNote;
    if (typeof saveLocalModule === "function") {
      saveLocalModule("language", rows);
    }
  }

  editingLangNoteIds.delete(key);
  renderLanguage();

  if (typeof currentUserId !== "undefined" && currentUserId && typeof db !== "undefined") {
    const { error } = await db
      .from("language")
      .update({ note: nextNote })
      .eq("id", id);
    if (error) {
      console.error("LANGUAGE NOTE UPDATE ERROR:", error);
      return;
    }
    if (typeof loadModule === "function") {
      await loadModule("language");
      renderLanguage();
    }
  }
}

function handleLanguageNoteKeydown(event, id) {
  if (event.key === "Enter") {
    event.preventDefault();
    saveLanguageNote(id);
  } else if (event.key === "Escape") {
    event.preventDefault();
    cancelEditLanguageNote(id);
  }
}

document.getElementById("btn-lang-add-course")?.addEventListener("click", async () => {
  const name = prompt("New language name:");
  if (!name) return;
  await addLanguageOption(name);
});

document.getElementById("language-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const language = document.getElementById("lang-language")?.value.trim() || "";
  const date = document.getElementById("lang-date")?.value || "";
  const category = document.getElementById("lang-category")?.value || "word";
  const note = document.getElementById("lang-note")?.value.trim() || "";
  if (!language) return;

  await addLanguageOption(language);
  await addModuleRow("language", {
    language,
    study_date: date || null,
    category,
    note
  });

  const noteInput = document.getElementById("lang-note");
  if (noteInput) noteInput.value = "";
});

function renderLanguage() {
  const container = document.getElementById("language-history");
  if (!container) return;

  const rows = Array.isArray(moduleData?.language) ? moduleData.language : [];
  if (!rows.length) {
    container.innerHTML = `<div class="msg">${typeof t === "function" ? t("msgNoLanguageHistory") : "No history yet."}</div>`;
    return;
  }

  const grouped = new Map();
  for (const r of rows) {
    const lang = String(r.language || r.course || "Uncategorized").trim() || "Uncategorized";
    if (!grouped.has(lang)) grouped.set(lang, []);
    grouped.get(lang).push(r);
  }

  const pencilSvg = `
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  `;

  container.innerHTML = Array.from(grouped.entries())
    .map(([lang, items]) => {
      const sorted = [...items].sort((a, b) =>
        String(b.study_date || b.created_at || "").localeCompare(String(a.study_date || a.created_at || ""))
      );
      const entriesHtml = sorted
        .map((r) => {
          const dateText = r.study_date || (r.created_at ? String(r.created_at).slice(0, 10) : "-");
          const categoryText = r.category || "word";
          const noteText = r.note || "";
          const isEditing = editingLangNoteIds.has(String(r.id));

          const noteContent = isEditing
            ? `<input
                id="lang-note-edit-${r.id}"
                type="text"
                class="school-note-input"
                value="${escapeHtml(noteText)}"
                onkeydown="handleLanguageNoteKeydown(event, '${r.id}')"
              />`
            : `<span class="school-entry-note">${escapeHtml(noteText)}</span>`;

          const actionButtons = isEditing
            ? `
                <button type="button" class="small" onclick="saveLanguageNote('${r.id}')">Save</button>
                <button type="button" class="secondary small" onclick="cancelEditLanguageNote('${r.id}')">Cancel</button>
                <button type="button" class="danger" onclick="deleteModuleRow('language', '${r.id}')">${typeof t === "function" ? t("btnDelete") : "Delete"}</button>
              `
            : `
                <button
                  type="button"
                  class="icon-edit-btn"
                  title="Edit note"
                  aria-label="Edit note"
                  onclick="startEditLanguageNote('${r.id}')"
                >${pencilSvg}</button>
                <button type="button" class="danger" onclick="deleteModuleRow('language', '${r.id}')">${typeof t === "function" ? t("btnDelete") : "Delete"}</button>
              `;

          return `
            <div class="school-entry-row">
              <div class="school-entry-main">
                <span class="school-entry-date">${escapeHtml(dateText)}</span>
                <span class="school-entry-badge">${escapeHtml(categoryText)}</span>
                ${noteContent}
              </div>
              <div class="school-entry-actions">
                ${actionButtons}
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <section class="school-course-group">
          <h5 class="school-course-heading">${escapeHtml(lang)}</h5>
          ${entriesHtml}
        </section>
      `;
    })
    .join("");
}

const origLangRenderAll = window.renderAllOtherModules;
window.renderAllOtherModules = function () {
  if (typeof origLangRenderAll === "function") origLangRenderAll();
  renderLanguageOptions();
  renderLanguage();
};

const langDateEl = document.getElementById("lang-date");
if (langDateEl && !langDateEl.value) {
  const now = new Date();
  langDateEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
loadLocalLanguages();
renderLanguageOptions();
renderLanguage();
