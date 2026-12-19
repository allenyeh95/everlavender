const SCORE_MAX = 50;
const SCORE_CATEGORIES = ["school", "book", "exercise", "trading", "language"];

let scoreState = Object.fromEntries(SCORE_CATEGORIES.map((k) => [k, 0]));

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

function saveLocalScores() {
  saveLocalModule("scores", scoreState);
}

function loadLocalScores() {
  const raw = localStorage.getItem(localKey("scores"));
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    for (const k of SCORE_CATEGORIES) {
      if (parsed && parsed[k] !== undefined) scoreState[k] = clampScore(parsed[k]);
    }
  } catch {}
}

async function loadScores() {
  loadLocalScores();
  if (!currentUserId) {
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
  renderScores();
}

async function persistScore(category, value) {
  scoreState[category] = clampScore(value);
  saveLocalScores();
  renderScores();

  if (!currentUserId) return;
  const { error } = await db
    .from("scores")
    .upsert(
      {
        user_id: currentUserId,
        category,
        score: scoreState[category],
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id,category" }
    );
  if (error) console.error("SCORES UPSERT ERROR:", error);
}

function adjustScore(category, delta) {
  const next = clampScore((scoreState[category] || 0) + delta);
  persistScore(category, next);
}

async function resetScores() {
  for (const k of SCORE_CATEGORIES) {
    scoreState[k] = 0;
  }
  saveLocalScores();
  renderScores();

  if (!currentUserId) return;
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

function renderScores() {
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

const origRenderAll = window.renderAllOtherModules;
window.renderAllOtherModules = function () {
  if (typeof origRenderAll === "function") origRenderAll();
  renderScores();
};

renderScores();

