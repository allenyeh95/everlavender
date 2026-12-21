const SCORE_MAX = 50;
const SCORE_CATEGORIES = ["school", "book", "exercise", "trading", "language"];

const DEFAULT_SCORE_CYCLE = {
  startDate: "2027-01-01",
  endDate: "2027-02-01",
  lastAutoResetEndDate: null
};

let scoreState = Object.fromEntries(SCORE_CATEGORIES.map((k) => [k, 0]));
let scoreCycle = { ...DEFAULT_SCORE_CYCLE };
let isCheckingScoreCycle = false;

function getScoreLabel(key) {
  return I18N?.[currentLang]?.scoreCategories?.[key] || key;
}

function clampScore(val) {
  const n = Number(val);
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(SCORE_MAX, Math.round(n * 100) / 100));
}

function getScoreStep() {
  const input = document.getElementById("score-step");
  const step = Number(input?.value);
  return Number.isFinite(step) && step > 0 ? step : 1;
}

function formatSlashDate(isoStr) {
  if (!isoStr) return "";
  const [y, m, d] = String(isoStr).split("-");
  if (!y || !m || !d) return String(isoStr);
  return `${Number(y)}/${Number(m)}/${Number(d)}`;
}

function getTodayIsoLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function saveLocalScores() {
  if (typeof saveLocalModule === "function") {
    saveLocalModule("scores", scoreState);
  }
}

function loadLocalScores() {
  if (typeof localKey !== "function") return;
  const raw = localStorage.getItem(localKey("scores"));
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    for (const k of SCORE_CATEGORIES) {
      if (parsed && parsed[k] !== undefined) {
        scoreState[k] = clampScore(parsed[k]);
      }
    }
  } catch {}
}

function saveLocalScoreCycle() {
  if (typeof saveLocalModule === "function") {
    saveLocalModule("score_cycle", scoreCycle);
  }
}

function loadLocalScoreCycle() {
  if (typeof localKey !== "function") return;
  const raw = localStorage.getItem(localKey("score_cycle"));
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    scoreCycle = {
      startDate: parsed?.startDate || DEFAULT_SCORE_CYCLE.startDate,
      endDate: parsed?.endDate || DEFAULT_SCORE_CYCLE.endDate,
      lastAutoResetEndDate: parsed?.lastAutoResetEndDate || null
    };
  } catch {}
}

function renderScorePeriod() {
  const el = document.getElementById("score-period-text");
  if (!el) return;
  el.textContent = `(${formatSlashDate(scoreCycle.startDate)}~${formatSlashDate(scoreCycle.endDate)})`;
}

async function loadScoreCycle() {
  loadLocalScoreCycle();
  renderScorePeriod();

  if (typeof currentUserId === "undefined" || !currentUserId) return;
  const { data, error } = await db
    .from("score_cycles")
    .select("start_date, end_date, last_auto_reset_end_date")
    .eq("user_id", currentUserId)
    .maybeSingle();

  if (!error && data) {
    scoreCycle = {
      startDate: data.start_date || DEFAULT_SCORE_CYCLE.startDate,
      endDate: data.end_date || DEFAULT_SCORE_CYCLE.endDate,
      lastAutoResetEndDate: data.last_auto_reset_end_date || null
    };
    saveLocalScoreCycle();
    renderScorePeriod();
  }
}

async function persistScoreCycle(nextCycle) {
  scoreCycle = {
    startDate: nextCycle.startDate,
    endDate: nextCycle.endDate,
    lastAutoResetEndDate: nextCycle.lastAutoResetEndDate ?? null
  };
  saveLocalScoreCycle();
  renderScorePeriod();

  if (typeof currentUserId === "undefined" || !currentUserId) return;
  const { error } = await db
    .from("score_cycles")
    .upsert(
      {
        user_id: currentUserId,
        start_date: scoreCycle.startDate,
        end_date: scoreCycle.endDate,
        last_auto_reset_end_date: scoreCycle.lastAutoResetEndDate,
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id" }
    );
  if (error) console.error("SCORE CYCLE UPSERT ERROR:", error);
}

async function loadScores() {
  loadLocalScores();
  if (typeof currentUserId === "undefined" || !currentUserId) {
    await loadScoreCycle();
    await checkAndAutoResetScores();
    renderScores();
    return;
  }

  const { data, error } = await db
    .from("scores")
    .select("category, score")
    .eq("user_id", currentUserId);

  if (!error && Array.isArray(data)) {
    for (const row of data) {
      if (SCORE_CATEGORIES.includes(row.category)) {
        scoreState[row.category] = clampScore(row.score);
      }
    }
    saveLocalScores();
  }

  await loadScoreCycle();
  await checkAndAutoResetScores();
  renderScores();
}

async function persistScore(category, value) {
  const key = SCORE_CATEGORIES.includes(category) ? category : "school";
  scoreState[key] = clampScore(value);
  saveLocalScores();
  renderScores();

  if (typeof currentUserId === "undefined" || !currentUserId) return;
  const { error } = await db
    .from("scores")
    .upsert(
      {
        user_id: currentUserId,
        category: key,
        score: scoreState[key],
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id,category" }
    );
  if (error) console.error("SCORES UPSERT ERROR:", error);
}

async function adjustScore(category, delta) {
  const key = SCORE_CATEGORIES.includes(category) ? category : "school";
  const next = clampScore((scoreState[key] || 0) + Number(delta || 0));
  await persistScore(key, next);
  return scoreState[key];
}

async function addPlanScoreToBar(category, delta) {
  const updated = await adjustScore(category, delta);
  renderScores();
  return updated;
}

async function resetScores() {
  for (const k of SCORE_CATEGORIES) {
    scoreState[k] = 0;
  }
  saveLocalScores();
  renderScores();

  if (typeof currentUserId === "undefined" || !currentUserId) return;
  const rows = SCORE_CATEGORIES.map((category) => ({
    user_id: currentUserId,
    category,
    score: 0,
    updated_at: new Date().toISOString()
  }));
  const { error } = await db
    .from("scores")
    .upsert(rows, { onConflict: "user_id,category" });
  if (error) console.error("SCORES RESET ERROR:", error);
}

async function checkAndAutoResetScores() {
  if (isCheckingScoreCycle) return;
  const today = getTodayIsoLocal();
  if (!scoreCycle.endDate) return;

  if (today > scoreCycle.endDate && scoreCycle.lastAutoResetEndDate !== scoreCycle.endDate) {
    isCheckingScoreCycle = true;
    try {
      await resetScores();
      await persistScoreCycle({
        ...scoreCycle,
        lastAutoResetEndDate: scoreCycle.endDate
      });
    } finally {
      isCheckingScoreCycle = false;
    }
  }
}

function toggleScorePeriodEditor(forceOpen) {
  const editor = document.getElementById("score-period-editor");
  if (!editor) return;
  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : editor.classList.contains("hidden");

  if (shouldOpen) {
    const startInput = document.getElementById("score-start-date");
    const endInput = document.getElementById("score-end-date");
    if (startInput) startInput.value = scoreCycle.startDate;
    if (endInput) endInput.value = scoreCycle.endDate;
  }
  editor.classList.toggle("hidden", !shouldOpen);
}

function renderScores() {
  renderScorePeriod();
  const container = document.getElementById("score-columns");
  if (!container) return;

  container.innerHTML = SCORE_CATEGORIES.map((key, idx) => {
    const val = clampScore(scoreState[key]);
    const pct = (val / SCORE_MAX) * 100;
    const showRightAxis = idx === SCORE_CATEGORIES.length - 1;

    return `
      <div class="score-col">
        <div class="score-box">${val}</div>
        <div class="score-plot">
          <div class="score-axis">
            <span>${SCORE_MAX}</span>
            <span>${SCORE_MAX / 2}</span>
            <span>0</span>
          </div>
          <div class="score-track">
            <div class="score-fill" style="height:${pct}%"></div>
          </div>
          ${showRightAxis ? `<div class="score-axis"><span>${SCORE_MAX}</span><span></span><span>0</span></div>` : ""}
        </div>
        <div class="score-label">${escapeHtml(getScoreLabel(key))}</div>
        <div class="score-actions">
          <button type="button" onclick="adjustScore('${key}', getScoreStep())" aria-label="Increase ${key}">+</button>
          <button type="button" class="secondary" onclick="adjustScore('${key}', -getScoreStep())" aria-label="Decrease ${key}">-</button>
        </div>
      </div>
    `;
  }).join("");
}

document.getElementById("btn-score-reset")?.addEventListener("click", resetScores);

document.getElementById("btn-score-edit-period")?.addEventListener("click", () => {
  toggleScorePeriodEditor();
});

document.getElementById("btn-score-cancel-period")?.addEventListener("click", () => {
  toggleScorePeriodEditor(false);
});

document.getElementById("btn-score-save-period")?.addEventListener("click", async () => {
  const startDate = document.getElementById("score-start-date")?.value;
  const endDate = document.getElementById("score-end-date")?.value;
  if (!startDate || !endDate) return;
  if (endDate < startDate) {
    alert("End date must be on or after start date.");
    return;
  }

  const resetFlag =
    scoreCycle.lastAutoResetEndDate === endDate ? scoreCycle.lastAutoResetEndDate : null;

  await persistScoreCycle({
    startDate,
    endDate,
    lastAutoResetEndDate: resetFlag
  });
  toggleScorePeriodEditor(false);
  await checkAndAutoResetScores();
});

const origRenderAll = window.renderAllOtherModules;
window.renderAllOtherModules = function () {
  if (typeof origRenderAll === "function") origRenderAll();
  renderScores();
};

renderScorePeriod();
renderScores();


