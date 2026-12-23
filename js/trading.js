const trDateInput = document.getElementById("tr-date");
if (trDateInput) trDateInput.value = todayStr;

const fngImg = document.getElementById("fng-img");
if (fngImg) {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  fngImg.src = `https://alternative.me/crypto/fear-and-greed-index.png?d=${day}`;
}

const btnModeBuilding = document.getElementById("btn-mode-building");
const btnModeScheduled = document.getElementById("btn-mode-scheduled");
const btnModeAutomated = document.getElementById("btn-mode-automated");
const btnModeAccount = document.getElementById("btn-mode-account");

const boxBuilding = document.getElementById("trading-building-box");
const boxScheduled = document.getElementById("trading-scheduled-box");
const boxAutomated = document.getElementById("trading-automated-box");
const boxAccount = document.getElementById("trading-account-box");
const boxFearGreed = document.querySelector(".fng-box");

function setTradingMode(mode) {
  btnModeAccount?.classList.toggle("secondary", mode !== "account");
  btnModeBuilding?.classList.toggle("secondary", mode !== "building");
  btnModeScheduled?.classList.toggle("secondary", mode !== "scheduled");
  btnModeAutomated?.classList.toggle("secondary", mode !== "automated");

  boxAccount?.classList.toggle("hidden", mode !== "account");
  boxBuilding?.classList.toggle("hidden", mode !== "building");
  boxScheduled?.classList.toggle("hidden", mode !== "scheduled");
  boxAutomated?.classList.toggle("hidden", mode !== "automated");
  boxFearGreed?.classList.toggle("hidden", mode === "account");
  if (mode === "account" && typeof loadPnlCalendar === "function") loadPnlCalendar();
}

btnModeAccount?.addEventListener("click", () => setTradingMode("account"));
btnModeBuilding?.addEventListener("click", () => setTradingMode("building"));
btnModeScheduled?.addEventListener("click", () => setTradingMode("scheduled"));
btnModeAutomated?.addEventListener("click", () => setTradingMode("automated"));


async function loadFearGreedGauge() {
  const valEl = document.getElementById("fng-val");
  const labelEl = document.getElementById("fng-label");
  const updatedEl = document.getElementById("fng-updated");
  const arcEl = document.getElementById("fng-arc");
  const needleEl = document.getElementById("fng-needle");
  if (!valEl || !labelEl || !arcEl || !needleEl) return;

  const cacheKey = "fng_cache_v1";
  const now = Date.now();
  let item = null;

  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
    if (cached && now - cached.ts < 3600 * 1000) item = cached.data;
  } catch {}

  if (!item) {
    try {
      const res = await fetch("https://api.alternative.me/fng/?limit=1");
      if (!res.ok) throw new Error("FNG fetch failed");
      const json = await res.json();
      item = json?.data?.[0] || null;
      if (item) localStorage.setItem(cacheKey, JSON.stringify({ ts: now, data: item }));
    } catch (err) {
      console.error(err);
      labelEl.textContent = "Unavailable";
      return;
    }
  }
  if (!item) return;

  const val = Math.max(0, Math.min(100, Number(item.value) || 0));
  const rad = ((180 - (val / 100) * 180) * Math.PI) / 180;
  const r = 78;
  const nx = 110 + r * Math.cos(rad);
  const ny = 110 - r * Math.sin(rad);

  const colorMap = {
    "Extreme Fear": "#dc2626",
    "Fear": "#ea580c",
    "Neutral": "#ca8a04",
    "Greed": "#65a30d",
    "Extreme Greed": "#16a34a"
  };
  const color = colorMap[item.value_classification] || "#7c3aed";

  valEl.textContent = String(val);
  valEl.style.color = color;
  labelEl.textContent = item.value_classification || "";
  arcEl.setAttribute("stroke", color);
  arcEl.style.strokeDashoffset = String(283 * (1 - val / 100));
  needleEl.setAttribute("x2", nx.toFixed(1));
  needleEl.setAttribute("y2", ny.toFixed(1));

  if (updatedEl && item.timestamp) {
    const d = new Date(Number(item.timestamp) * 1000);
    updatedEl.textContent = `UTC: ${d.toISOString().slice(0, 10)}`;
  }
}

document.getElementById("trading-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  await addModuleRow("trading", {
    strategy: document.getElementById("tr-strategy").value.trim(),
    symbol: document.getElementById("tr-symbol").value.trim().toUpperCase(),
    side: document.getElementById("tr-side").value,
    pnl: parseFloat(document.getElementById("tr-pnl").value) || 0,
    occurred_on: trDateInput.value,
    note: document.getElementById("tr-note").value.trim()
  });
  document.getElementById("tr-pnl").value = "";
  document.getElementById("tr-note").value = "";
});

function renderTrading() {
  const tbody = document.getElementById("trading-list");
  if (!tbody) return;
  tbody.innerHTML = "";
  let sum = 0;
  let wins = 0;
  for (const r of moduleData.trading) {
    const pnl = Number(r.pnl || 0);
    sum += pnl;
    if (pnl > 0) wins++;
    tbody.innerHTML += `
      <tr>
        <td>${r.occurred_on || "-"}</td>
        <td>${escapeHtml(r.strategy)}</td>
        <td>${escapeHtml(r.symbol)}</td>
        <td>${escapeHtml(r.side)}</td>
        <td class="${pnl >= 0 ? "income" : "expense"}">${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}</td>
        <td>${escapeHtml(r.note || "")}</td>
        <td><button class="danger" onclick="deleteModuleRow('trading', '${r.id}')">${t("btnDelete")}</button></td>
      </tr>`;
  }
  const winRate = moduleData.trading.length ? Math.round((wins / moduleData.trading.length) * 100) : 0;
  const totalPnlEl = document.getElementById("tr-total-pnl");
  const winRateEl = document.getElementById("tr-win-rate");
  if (totalPnlEl) totalPnlEl.textContent = (sum >= 0 ? "+" : "") + sum.toFixed(2);
  if (winRateEl) winRateEl.textContent = `${winRate}%`;
}

loadFearGreedGauge();

