const DEFAULT_SCHOOL_COURSES = [
  "Operations Research",
  "Transportation Science",
  "Statistics"
];

let schoolCourses = [...DEFAULT_SCHOOL_COURSES];
const editingSchoolNoteIds = new Set();

function getSchoolCourseStorageKey() {
  if (typeof localKey === "function") return localKey("school_courses");
  return "school_courses";
}

function loadLocalSchoolCourses() {
  try {
    const raw = localStorage.getItem(getSchoolCourseStorageKey());
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) {
      schoolCourses = Array.from(new Set([...DEFAULT_SCHOOL_COURSES, ...parsed.map(String)]));
    }
  } catch {}
}

function saveLocalSchoolCourses() {
  try {
    localStorage.setItem(getSchoolCourseStorageKey(), JSON.stringify(schoolCourses));
  } catch {}
}

function renderSchoolCourseOptions(selectedValue) {
  const select = document.getElementById("sc-course");
  if (!select) return;
  const current = selectedValue || select.value || schoolCourses[0] || "";
  select.innerHTML = schoolCourses
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join("");
  if (current && schoolCourses.includes(current)) {
    select.value = current;
  }
}

async function loadSchoolCourses() {
  loadLocalSchoolCourses();
  renderSchoolCourseOptions();

  if (typeof currentUserId === "undefined" || !currentUserId || typeof db === "undefined") return;
  const { data, error } = await db
    .from("school_courses")
    .select("name")
    .eq("user_id", currentUserId)
    .order("created_at", { ascending: true });

  if (!error && Array.isArray(data)) {
    const names = data.map((r) => String(r.name || "").trim()).filter(Boolean);
    schoolCourses = Array.from(new Set([...DEFAULT_SCHOOL_COURSES, ...names]));
    saveLocalSchoolCourses();
    renderSchoolCourseOptions();
  }
}

async function addSchoolCourse(name) {
  const clean = String(name || "").trim();
  if (!clean) return;
  if (!schoolCourses.includes(clean)) {
    schoolCourses.push(clean);
    saveLocalSchoolCourses();
  }
  renderSchoolCourseOptions(clean);

  if (typeof currentUserId !== "undefined" && currentUserId && typeof db !== "undefined") {
    const { error } = await db
      .from("school_courses")
      .upsert({ user_id: currentUserId, name: clean }, { onConflict: "user_id,name" });
    if (error) console.error("SCHOOL COURSE UPSERT ERROR:", error);
  }
}

function startEditSchoolNote(id) {
  editingSchoolNoteIds.add(String(id));
  renderSchool();
  const input = document.getElementById(`sc-note-edit-${id}`);
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

function cancelEditSchoolNote(id) {
  editingSchoolNoteIds.delete(String(id));
  renderSchool();
}

async function saveSchoolNote(id) {
  const key = String(id);
  const input = document.getElementById(`sc-note-edit-${id}`);
  if (!input) return;

  const nextNote = input.value.trim();
  const rows = Array.isArray(moduleData?.school) ? moduleData.school : [];
  const item = rows.find((r) => String(r.id) === key);

  if (item) {
    item.note = nextNote;
    if (typeof saveLocalModule === "function") {
      saveLocalModule("school", rows);
    }
  }

  editingSchoolNoteIds.delete(key);
  renderSchool();

  if (typeof currentUserId !== "undefined" && currentUserId && typeof db !== "undefined") {
    const { error } = await db
      .from("school")
      .update({ note: nextNote })
      .eq("id", id);
    if (error) {
      console.error("SCHOOL NOTE UPDATE ERROR:", error);
      return;
    }
    if (typeof loadModule === "function") {
      await loadModule("school");
      renderSchool();
    }
  }
}

function handleSchoolNoteKeydown(event, id) {
  if (event.key === "Enter") {
    event.preventDefault();
    saveSchoolNote(id);
  } else if (event.key === "Escape") {
    event.preventDefault();
    cancelEditSchoolNote(id);
  }
}

document.getElementById("btn-sc-add-course")?.addEventListener("click", async () => {
  const name = prompt("New course name:");
  if (!name) return;
  await addSchoolCourse(name);
});

document.getElementById("school-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const course = document.getElementById("sc-course")?.value.trim() || "";
  const date = document.getElementById("sc-date")?.value || "";
  const action = document.getElementById("sc-action")?.value || "Learned";
  const note = document.getElementById("sc-note")?.value.trim() || "";
  if (!course) return;

  await addSchoolCourse(course);
  await addModuleRow("school", {
    course,
    due_date: date || null,
    action,
    note,
    status: "done"
  });

  const noteInput = document.getElementById("sc-note");
  if (noteInput) noteInput.value = "";
});

function renderSchool() {
  const container = document.getElementById("school-history");
  if (!container) return;

  const rows = Array.isArray(moduleData?.school) ? moduleData.school : [];
  if (!rows.length) {
    container.innerHTML = `<div class="msg">${typeof t === "function" ? t("msgNoSchoolHistory") : "No history yet."}</div>`;
    return;
  }

  const grouped = new Map();
  for (const r of rows) {
    const course = String(r.course || "Uncategorized").trim() || "Uncategorized";
    if (!grouped.has(course)) grouped.set(course, []);
    grouped.get(course).push(r);
  }

  const pencilSvg = `
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  `;

  container.innerHTML = Array.from(grouped.entries())
    .map(([course, items]) => {
      const sorted = [...items].sort((a, b) =>
        String(b.due_date || b.created_at || "").localeCompare(String(a.due_date || a.created_at || ""))
      );
      const entriesHtml = sorted
        .map((r) => {
          const dateText = r.due_date || (r.created_at ? String(r.created_at).slice(0, 10) : "-");
          const actionText = r.action || (r.status === "done" ? "Learned" : "Use");
          const noteText = r.note || r.task || "";
          const isEditing = editingSchoolNoteIds.has(String(r.id));

          const noteContent = isEditing
            ? `<input
                id="sc-note-edit-${r.id}"
                type="text"
                class="school-note-input"
                value="${escapeHtml(noteText)}"
                onkeydown="handleSchoolNoteKeydown(event, '${r.id}')"
              />`
            : `<span class="school-entry-note">${escapeHtml(noteText)}</span>`;

          const actionButtons = isEditing
            ? `
                <button type="button" class="small" onclick="saveSchoolNote('${r.id}')">Save</button>
                <button type="button" class="secondary small" onclick="cancelEditSchoolNote('${r.id}')">Cancel</button>
                <button type="button" class="danger" onclick="deleteModuleRow('school', '${r.id}')">${typeof t === "function" ? t("btnDelete") : "Delete"}</button>
              `
            : `
                <button
                  type="button"
                  class="icon-edit-btn"
                  title="Edit note"
                  aria-label="Edit note"
                  onclick="startEditSchoolNote('${r.id}')"
                >${pencilSvg}</button>
                <button type="button" class="danger" onclick="deleteModuleRow('school', '${r.id}')">${typeof t === "function" ? t("btnDelete") : "Delete"}</button>
              `;

          return `
            <div class="school-entry-row">
              <div class="school-entry-main">
                <span class="school-entry-date">${escapeHtml(dateText)}</span>
                <span class="school-entry-badge">${escapeHtml(actionText)}</span>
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
          <h5 class="school-course-heading">${escapeHtml(course)}</h5>
          ${entriesHtml}
        </section>
      `;
    })
    .join("");
}

const origSchoolRenderAll = window.renderAllOtherModules;
window.renderAllOtherModules = function () {
  if (typeof origSchoolRenderAll === "function") origSchoolRenderAll();
  loadSchoolCourses();
  renderSchool();
};

const dateEl = document.getElementById("sc-date");
if (dateEl && !dateEl.value) {
  const now = new Date();
  dateEl.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
loadLocalSchoolCourses();
renderSchoolCourseOptions();
renderSchool();


