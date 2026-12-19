function mergeWithDefaultBuckets(rows) {
  return DEFAULT_BUCKETS.map((def) => {
    const found = (rows || []).find((r) => Number(r.bucket_index) === def.bucket_index);
    return found
      ? {
          ...def,
          id: found.id,
          name: found.name || def.name,
          current_amount: Number(found.current_amount || 0),
          target_amount: Math.max(1, Number(found.target_amount || def.target_amount)),
          currency: "NTD"
        }
      : { ...def };
  });
}

async function loadSavings() {
  const { data, error } = await db
    .from("savings")
    .select("*")
    .order("bucket_index", { ascending: true });

  if (error) {
    savingsBuckets = mergeWithDefaultBuckets(loadLocalModule("savings"));
  } else {
    savingsBuckets = mergeWithDefaultBuckets(data);
    saveLocalModule("savings", savingsBuckets);
  }
  renderSavings();
}

async function saveBucket(idx) {
  const bucket = savingsBuckets.find((b) => b.bucket_index === idx);
  if (!bucket) return;

  const { data: { user }, error: authErr } = await db.auth.getUser();
  if (authErr || !user) {
    console.error("AUTH USER MISSING:", authErr);
    return;
  }

  const curInput = document.getElementById(`sav-cur-${idx}`);
  const tgtInput = document.getElementById(`sav-tgt-${idx}`);

  const current_amount = Math.max(0, parseFloat(curInput.value) || 0);
  const target_amount = Math.max(1, parseFloat(tgtInput.value) || bucket.target_amount);

  bucket.current_amount = current_amount;
  bucket.target_amount = target_amount;
  bucket.currency = "NTD";
  renderSavings();

  const payload = {
    user_id: user.id,
    bucket_index: bucket.bucket_index,
    name: bucket.name,
    current_amount,
    target_amount,
    currency: "NTD",
    updated_at: new Date().toISOString()
  };

  const { error } = await db
    .from("savings")
    .upsert(payload, { onConflict: "user_id,bucket_index" });

  if (error) console.error("SAVINGS UPSERT ERROR:", error);
  saveLocalModule("savings", savingsBuckets);

  const nextStatusEl = document.getElementById(`sav-status-${idx}`);
  if (nextStatusEl) {
    nextStatusEl.textContent = error ? t("msgSavedLocal") : t("msgSaved");
    setTimeout(() => { if (nextStatusEl) nextStatusEl.textContent = ""; }, 2200);
  }
}

function renderSavings() {
  const container = document.getElementById("buckets-container");
  if (!container) return;
  container.innerHTML = "";

  let totalSaved = 0;
  for (const b of savingsBuckets) {
    const cur = Math.max(0, Number(b.current_amount || 0));
    const tgt = Math.max(1, Number(b.target_amount || 1));
    totalSaved += cur;

    const pct = Math.min(100, Math.round((cur / tgt) * 100));
    const pctClass = pct <= 4 ? "at-start" : pct >= 96 ? "at-end" : "";

    const div = document.createElement("div");
    div.className = "bucket-item";
    div.innerHTML = `
      <div class="bucket-title">${escapeHtml(b.name)}</div>
      <div class="bucket-bar-row">
        <div class="bucket-track">
          <div class="bucket-fill" style="width:${pct}%"></div>
        </div>
        <div class="bucket-target-label">${tgt} NTD</div>
      </div>
      <div class="bucket-pct-row">
        <span class="bucket-pct-label ${pctClass}" style="left:${pct}%">${pct}%</span>
      </div>
      <div class="bucket-controls">
        <label>
          ${t("lblCurrent")}
          <input id="sav-cur-${b.bucket_index}" type="number" step="0.01" min="0" value="${cur}" />
        </label>
        <label>
          ${t("lblTarget")}
          <input id="sav-tgt-${b.bucket_index}" type="number" step="0.01" min="1" value="${tgt}" />
        </label>
        <button type="button" class="small" onclick="saveBucket(${b.bucket_index})">${t("btnSave")}</button>
        <span id="sav-status-${b.bucket_index}" class="bucket-status"></span>
      </div>
    `;
    container.appendChild(div);
  }

  const totalEl = document.getElementById("sav-total");
  if (totalEl) totalEl.textContent = totalSaved.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

