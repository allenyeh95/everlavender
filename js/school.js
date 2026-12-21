const DEFAULT_SCHOOL_COURSES = [
  "Operations Research",
  "Transportation Science",
  "Statistics"
];

let schoolCourses = [...DEFAULT_SCHOOL_COURSES];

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
          return `
            <div class="school-entry-row">
              <div class="school-entry-main">
                <span class="school-entry-date">${escapeHtml(dateText)}</span>
                <span class="school-entry-badge">${escapeHtml(actionText)}</span>
                <span class="school-entry-note">${escapeHtml(noteText)}</span>
              </div>
              <button type="button" class="danger" onclick="deleteModuleRow('school', '${r.id}')">${typeof t === "function" ? t("btnDelete") : "Delete"}</button>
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

