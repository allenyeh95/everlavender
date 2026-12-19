const SUPABASE_URL = "https://wutlcxcqixqlkechahqj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_qkz8CQmMn4643HZG1KBtHw_FBh78Q--";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CATEGORIES_BY_TYPE = {
  expense: ["FOOD", "TRANSPORT", "RENT", "OTHER"],
  income: ["ALLOWANCE", "WORK", "TRADE"]
};

const DEFAULT_BUCKETS = [
  { bucket_index: 1, name: "Bucket #1 (Immediate funds)", current_amount: 0, target_amount: 3000, currency: "NTD" },
  { bucket_index: 2, name: "Bucket #2 (1-year big expenses + savings)", current_amount: 0, target_amount: 6000, currency: "NTD" },
  { bucket_index: 3, name: "Bucket #3 (2+ years out)", current_amount: 0, target_amount: 12000, currency: "NTD" },
  { bucket_index: 4, name: "Bucket #4 (Retirement)", current_amount: 0, target_amount: 30000, currency: "NTD" }
];

const _now = new Date();
const todayStr = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, "0")}-${String(_now.getDate()).padStart(2, "0")}`;

let currentLang = localStorage.getItem("app_lang") === "zh" ? "zh" : "en";
let txSortAsc = localStorage.getItem("tx_sort_asc") !== "false";
let currentUserId = null;
let cachedTx = [];
let cachedPlans = [];
let savingsBuckets = structuredClone(DEFAULT_BUCKETS);
let moduleData = { trading: [], school: [], language: [], book: [] };

const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const localKey = (mod) => `dash_${currentUserId || "guest"}_${mod}`;
const loadLocalModule = (mod) => {
  try {
    return JSON.parse(localStorage.getItem(localKey(mod)) || "[]");
  } catch {
    return [];
  }
};
const saveLocalModule = (mod, rows) => localStorage.setItem(localKey(mod), JSON.stringify(rows));

async function loadModule(mod) {
  const { data, error } = await db.from(mod).select("*").order("created_at", { ascending: false });
  moduleData[mod] = error ? loadLocalModule(mod) : (data || []);
}

async function addModuleRow(mod, payload) {
  const row = { id: crypto.randomUUID(), created_at: new Date().toISOString(), user_id: currentUserId, ...payload };
  const { error } = await db.from(mod).insert(row);
  if (error) {
    const list = loadLocalModule(mod);
    list.unshift(row);
    saveLocalModule(mod, list);
    moduleData[mod] = list;
  } else {
    await loadModule(mod);
  }
  renderAllOtherModules();
}

async function deleteModuleRow(mod, id) {
  const { error } = await db.from(mod).delete().eq("id", id);
  if (error) {
    const list = loadLocalModule(mod).filter((r) => r.id !== id);
    saveLocalModule(mod, list);
    moduleData[mod] = list;
  } else {
    await loadModule(mod);
  }
  renderAllOtherModules();
}

async function loadAllOtherModules() {
  await Promise.all(["trading", "school", "language", "book"].map(loadModule));
  renderAllOtherModules();
}

function renderAllOtherModules() {
  if (typeof renderTrading === "function") renderTrading();
  if (typeof renderSchool === "function") renderSchool();
  if (typeof renderLanguage === "function") renderLanguage();
  if (typeof renderBook === "function") renderBook();
}

