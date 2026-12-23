const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const authMsg = document.getElementById("auth-msg");
const userEmailEl = document.getElementById("user-email");

document.getElementById("btn-login")?.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  authMsg.textContent = t("msgSigningIn");
  const { error } = await db.auth.signInWithPassword({ email, password });
  authMsg.textContent = error ? t("msgLoginFail") + error.message : "";
});

document.getElementById("btn-signup")?.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  authMsg.textContent = t("msgSigningUp");
  const { error } = await db.auth.signUp({ email, password });
  authMsg.textContent = error ? t("msgSignupFail") + error.message : t("msgSignupOk");
});

document.getElementById("btn-logout")?.addEventListener("click", async () => {
  await db.auth.signOut();
});

const tabButtons = [...document.querySelectorAll("#main-tabs button")];
const panels = {
  tx: document.getElementById("panel-tx"),
  plan: document.getElementById("panel-plan"),
  savings: document.getElementById("panel-savings"),
  trading: document.getElementById("panel-trading"),
  school: document.getElementById("panel-school"),
  language: document.getElementById("panel-language"),
  book: document.getElementById("panel-book"),
  score: document.getElementById("panel-score")
};

tabButtons.forEach((btn) => {
  btn.onclick = () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
    Object.entries(panels).forEach(([key, el]) => el?.classList.toggle("hidden", key !== target));
    if (target === "trading") {
      if (typeof loadFearGreedGauge === "function") loadFearGreedGauge();
      const accountBox = document.getElementById("trading-account-box");
      if (accountBox && !accountBox.classList.contains("hidden") && typeof loadPnlCalendar === "function") {
        loadPnlCalendar();
      }
    }
    if (target === "score" && typeof renderScores === "function") renderScores();
  };
});

db.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    currentUserId = session.user.id;
    authSection?.classList.add("hidden");
    appSection?.classList.remove("hidden");
    if (userEmailEl) userEmailEl.textContent = session.user.email;
    if (typeof loadTransactions === "function") loadTransactions();
    if (typeof loadPlans === "function") loadPlans();
    if (typeof loadSavings === "function") loadSavings();
    if (typeof loadAllOtherModules === "function") loadAllOtherModules();
    if (typeof loadScores === "function") loadScores();
  } else {
    currentUserId = null;
    cachedTx = [];
    cachedPlans = [];
    location.replace("login.html");
  }
});

applyLanguage(currentLang);


