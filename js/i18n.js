const I18N = {
  en: {
    htmlLang: "en", pageTitle: "Dashboard", appTitle: "everlavender",
    tabScore: "Score",
scoreTitle: "Score Tracker",
scoreStepLabel: "Step:",
btnReset: "Reset",
scoreCategories: {
  school: "School",
  book: "Book",
  exercise: "Exercise",
  trading: "Trading",
  language: "Language"
},
    authTitle: "Sign In / Sign Up", emailPlaceholder: "Email",
    schoolHistoryTitle: "History",
msgNoSchoolHistory: "No history yet.",
    btnBuilding: "Building",
buildingTitle: "Building",
buildingDesc: "Strategies currently in development / backtesting.",
    planScorePlaceholder: "Score", thScore: "Score", btnApplyScore: "Score", msgScoreApplied: "Score added!", msgScoreAlreadyApplied: "Score already applied.",
    passwordPlaceholder: "Password (at least 6 characters)",
    btnLogin: "Sign In", btnSignup: "Create Account", signedInAs: "Signed in as:", btnLogout: "Sign Out",
    tabTx: "Transactions", tabPlan: "Planner", tabSavings: "Savings", tabTrading: "System Trading",
    tabSchool: "School", tabLanguage: "Language", tabBook: "Book",
    addTxTitle: "Add Transaction", typeExpense: "Expense", typeIncome: "Income",
    amountPlaceholder: "Amount", notePlaceholder: "Note (optional)", btnAdd: "Add", btnDelete: "Delete",
    btnExportCsv: "Export CSV", balanceLabel: "Current Balance:",
    thDate: "Date", thCategory: "Category", thAmount: "Amount", thNote: "Note", thAction: "Action",
    addPlanTitle: "Add Plan", planPlaceholder: "Plan description",
    statusTodo: "To Do", statusDoing: "In Progress", statusDone: "Done",
    thTargetDate: "Target Date", thDescription: "Description", thTask: "Task", thStatus: "Status",
    sortTitleAsc: "Date: Oldest first (click for newest)", sortTitleDesc: "Date: Newest first (click for oldest)",
    savingsTitle: "Financial Buckets Overview", savTotalLabel: "Total Saved:",
    lblCurrent: "Current:", lblTarget: "Target:", btnSave: "Save", msgSaved: "Saved!",
    msgSavedLocal: "Saved locally",
    tradingTitle: "System Trading Log",
    btnMyAccount: "My account", btnSyncNow: "Sync now",
    hlWalletPlaceholder: "Hyperliquid wallet address (0x...)", hlImportFrom: "Import history from",
    hlAccountSaved: "Wallet saved. Daily sync will run once the Supabase schedule is configured.",
    hlSyncing: "Syncing Hyperliquid trade history...", hlSyncComplete: "Sync complete: {count} fills synced.",
    hlSyncFailed: "Sync failed: ", hlNotConfigured: "Enter and save your Hyperliquid wallet address first.",
    hlInvalidWallet: "Enter a valid 0x wallet address.",
    hlSaveFailed: "Could not save wallet: ", hlLastSynced: "Last synced: ", hlNeverSynced: "Not synced yet.",
    hlSetupRlsRequired: "Supabase setup incomplete: apply the latest hyperliquid PnL RLS migration.",
    pnlMonthTotal: "Monthly PnL", pnlTradeDays: "Trading days", pnlWinRate: "Win rate",
    pnlProfitFactor: "Profit factor",
    pnlProfitFactorDefinition: "Total positive daily closed PnL divided by total absolute negative daily closed PnL.",
    pnlNoTrades: "No trades this month.", btnPreviousMonth: "‹", btnNextMonth: "›",
    btnScheduledTrade: "Scheduled trade", btnAutomatedTrade: "Automated trade",
    fngWidgetTitle: "Crypto Fear & Greed Index",
    scheduledTitle: "Scheduled Trade",
    scheduledDesc: "Daily F&G check + DCA / regime rules. Connect your cron or Supabase snapshot here.",
    trStrategyPh: "Strategy (e.g., OBI Scalp)", trSymbolPh: "Symbol (e.g., ETH)",
    trPnlPh: "PnL (+/-)", trTotalPnl: "Total PnL:", trWinRate: "Win Rate:",
    thStrategy: "Strategy", thSymbol: "Symbol", thSide: "Side", thPnl: "PnL",
    schoolTitle: "School Tracker", scCoursePh: "Course (e.g., Operations Research)", scTaskPh: "Assignment / Exam",
    thDueDate: "Due Date", thCourse: "Course", thTask: "Task",
    languageTitle: "Language Study Log", langSubjectPh: "Language (e.g., English, Japanese)", langHoursPh: "Hours",
    langTotalHours: "Total Study Hours:", thLanguage: "Language", thHours: "Hours",
    bookTitle: "Reading Log", bkTitlePh: "Book title", bkAuthorPh: "Author", bkProgressPh: "Progress (e.g., 30/350)",
    bookInProgressTitle: "In Progress", bookHistoryTitle: "Reading history",
    bookCurrentPagePh: "Current", bookTotalPagePh: "Total", bookNotePh: "note",
    btnFinish: "Finish", msgNoInProgressBooks: "No books in progress.", msgNoFinishedBooks: "No finished books yet.",
    thBook: "Book", thAuthor: "Author", thProgress: "Progress", thRating: "Rating",
    categories: {
      FOOD: "FOOD", TRANSPORT: "TRANSPORT", RENT: "RENT", OTHER: "OTHER",
      ALLOWANCE: "ALLOWANCE", WORK: "WORK", TRADE: "TRADE"
    },
    csvHeaders: ["Date", "Type", "Category", "Note", "Amount"],
    msgNoTxToExport: "No transactions to export.", msgSigningIn: "Signing in...", msgLoginFail: "Sign-in failed: ",
    msgSigningUp: "Creating account...", msgSignupFail: "Sign-up failed: ",
    msgSignupOk: "Sign-up successful! Verify your inbox if required.",
    errAddTx: "Failed to add transaction: ", errDeleteTx: "Failed to delete transaction: ",
    statusEmergency: "Emergency",
    errAddPlan: "Failed to add plan: ", errUpdateStatus: "Failed to update status: ", errDeletePlan: "Failed to delete plan: "
  },
  zh: {
    htmlLang: "zh-Hant", pageTitle: "Dashboard", appTitle: "everlavender",
    tabScore: "分數",
scoreTitle: "分數追蹤（0–50）",
scoreStepLabel: "增減幅度：",
btnReset: "重設",
scoreCategories: {
  school: "School",
  book: "Book",
  exercise: "Exercise",
  trading: "Trading",
  language: "Language"
},
    authTitle: "登入 / 註冊", emailPlaceholder: "Email",
    schoolHistoryTitle: "歷史紀錄",
msgNoSchoolHistory: "尚無紀錄。",
    btnBuilding: "Building",
buildingTitle: "Building（開發中）",
buildingDesc: "這裡可以放正在開發或回測中的策略。",
    planScorePlaceholder: "加分", thScore: "分數", btnApplyScore: "加分", msgScoreApplied: "已加分！", msgScoreAlreadyApplied: "這筆已經加過分了。",
    passwordPlaceholder: "密碼（至少 6 碼）",
    btnLogin: "登入", btnSignup: "註冊新帳號", signedInAs: "目前登入：", btnLogout: "登出",
    tabTx: "記帳", tabPlan: "計劃表", tabSavings: "儲蓄", tabTrading: "系統交易",
    tabSchool: "課業", tabLanguage: "語言", tabBook: "書籍",
    addTxTitle: "新增記帳", typeExpense: "支出", typeIncome: "收入",
    amountPlaceholder: "金額", notePlaceholder: "備註（選填）", btnAdd: "新增", btnDelete: "刪除",
    btnExportCsv: "匯出 CSV", balanceLabel: "目前結餘：",
    thDate: "日期", thCategory: "分類", thAmount: "金額", thNote: "備註", thAction: "操作",
    addPlanTitle: "新增計劃", planPlaceholder: "計劃內容",
    statusTodo: "待辦", statusDoing: "進行中", statusDone: "已完成",
    thTargetDate: "目標日期", thDescription: "內容", thTask: "任務", thStatus: "狀態",
    sortTitleAsc: "日期：舊到新（點擊切換新到舊）", sortTitleDesc: "日期：新到舊（點擊切換舊到新）",
    savingsTitle: "Financial Buckets Overview（儲蓄桶總覽）", savTotalLabel: "儲蓄總額：",
    lblCurrent: "已存：", lblTarget: "目標：", btnSave: "儲存", msgSaved: "已同步雲端！",
    msgSavedLocal: "已存於本機",
    tradingTitle: "系統交易日誌",
    btnMyAccount: "My account", btnSyncNow: "立即同步",
    hlWalletPlaceholder: "Hyperliquid 錢包地址（0x...）", hlImportFrom: "匯入起始日期",
    hlAccountSaved: "錢包地址已儲存；設定好 Supabase 排程後將每日自動同步。",
    hlSyncing: "正在同步 Hyperliquid 交易紀錄...", hlSyncComplete: "同步完成：更新 {count} 筆成交。",
    hlSyncFailed: "同步失敗：", hlNotConfigured: "請先輸入並儲存 Hyperliquid 錢包地址。",
    hlInvalidWallet: "請輸入有效的 0x 錢包地址。",
    hlSaveFailed: "儲存錢包地址失敗：", hlLastSynced: "上次同步：", hlNeverSynced: "尚未同步。",
    hlSetupRlsRequired: "Supabase 設定尚未完成：請套用最新的 Hyperliquid PnL RLS migration。",
    pnlMonthTotal: "當月損益", pnlTradeDays: "交易天數", pnlWinRate: "勝率",
    pnlProfitFactor: "Profit factor",
    pnlProfitFactorDefinition: "每日正已實現損益總和除以每日負已實現損益絕對值總和。",
    pnlNoTrades: "本月沒有交易紀錄。", btnPreviousMonth: "‹", btnNextMonth: "›",
    btnScheduledTrade: "排程交易", btnAutomatedTrade: "自動化交易",
    fngWidgetTitle: "加密貨幣恐懼與貪婪指數",
    scheduledTitle: "排程交易（Scheduled Trade）",
    scheduledDesc: "每日情緒檢查與定投／濾網規則；可在此串接排程或 Supabase 快照狀態。",
    trStrategyPh: "策略（例：OBI Scalp）", trSymbolPh: "標的（例：ETH）",
    trPnlPh: "損益 (+/-)", trTotalPnl: "總損益：", trWinRate: "勝率：",
    thStrategy: "策略", thSymbol: "標的", thSide: "方向", thPnl: "損益",
    schoolTitle: "課業追蹤", scCoursePh: "課程（例：作業研究）", scTaskPh: "作業／考試",
    thDueDate: "截止日", thCourse: "課程", thTask: "項目",
    languageTitle: "語言學習紀錄", langSubjectPh: "語言（例：英文、日文）", langHoursPh: "時數",
    langTotalHours: "累計時數：", thLanguage: "語言", thHours: "時數",
    bookTitle: "閱讀紀錄", bkTitlePh: "書名", bkAuthorPh: "作者", bkProgressPh: "進度（例：30/350）",
    bookInProgressTitle: "In Progress（閱讀中）", bookHistoryTitle: "Reading history（已讀紀錄）",
    bookCurrentPagePh: "目前頁數", bookTotalPagePh: "總頁數", bookNotePh: "note",
    btnFinish: "Finish", msgNoInProgressBooks: "目前沒有閱讀中的書籍。", msgNoFinishedBooks: "尚無已讀完成的書籍。",
    thBook: "書名", thAuthor: "作者", thProgress: "進度", thRating: "評分",
    categories: {
      FOOD: "FOOD（餐飲）", TRANSPORT: "TRANSPORT（交通）", RENT: "RENT（租金）", OTHER: "OTHER（其他）",
      ALLOWANCE: "ALLOWANCE（零用錢）", WORK: "WORK（工作）", TRADE: "TRADE（交易）"
    },
    csvHeaders: ["日期", "類型", "分類", "備註", "金額"],
    msgNoTxToExport: "目前沒有記帳資料可匯出。", msgSigningIn: "登入中...", msgLoginFail: "登入失敗：",
    msgSigningUp: "註冊中...", msgSignupFail: "註冊失敗：",
    msgSignupOk: "註冊成功！如果專案有開啟信箱驗證，請先收信確認再登入。",
    errAddTx: "新增記帳失敗：", errDeleteTx: "刪除記帳失敗：",
    statusEmergency: "緊急",
    errAddPlan: "新增計劃失敗：", errUpdateStatus: "更新狀態失敗：", errDeletePlan: "刪除計劃失敗："
  }
};

const t = (k) => I18N[currentLang][k] || k;
const formatCategory = (code) => I18N[currentLang].categories[String(code || "").toUpperCase()] || code || "";

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("app_lang", lang);
  document.documentElement.lang = t("htmlLang");
  document.title = t("pageTitle");
  document.getElementById("lang-en")?.classList.toggle("active", lang === "en");
  document.getElementById("lang-zh")?.classList.toggle("active", lang === "zh");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });

  const authMsg = document.getElementById("auth-msg");
  if (authMsg) authMsg.textContent = "";

  if (typeof syncCategoryOptions === "function") syncCategoryOptions(true);
  if (typeof syncSortIndicator === "function") syncSortIndicator();
  if (typeof renderTransactions === "function") renderTransactions(cachedTx);
  if (typeof renderPlans === "function") renderPlans(cachedPlans);
  if (typeof renderSavings === "function") renderSavings();
  renderAllOtherModules();
}

document.getElementById("lang-en")?.addEventListener("click", () => applyLanguage("en"));
document.getElementById("lang-zh")?.addEventListener("click", () => applyLanguage("zh"));

