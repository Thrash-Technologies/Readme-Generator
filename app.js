/*
 * README Generator (web) | Copyright (C) 2026 Muhammad Zaini
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Renders templates/readme.md.j2 with nunjucks, entirely in the browser.
 */
"use strict";

// Keep in sync with DEFAULT_THEME in generate.py
const DEFAULT_THEME = { accent: "#fed001", dark: "#2d2d2d", badge_style: "for-the-badge" };
const SECTION_TYPES = ["paragraph", "bullets", "code", "table", "gallery", "images", "badges", "groups", "note", "header"];
const TYPE_LABEL = {
  header: "Header", paragraph: "Paragraph", note: "Note", bullets: "Bullets", code: "Code block",
  table: "Table", gallery: "Gallery table", images: "Images", badges: "Badges / links", groups: "Grouped badges",
};
const STORE_KEY = "readme-generator-data";
const BADGE_COLS = ["label", "url", "variant", "logo"];
const IMG_COLS = ["src", "alt", "width"];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const getPath = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
const setPath = (o, p, v) => { const ks = p.split("."), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

let data, example, template;
const undoHistory = createHistory();
const env = new nunjucks.Environment(null, { autoescape: false });

/* ---------- text <-> data kinds (one line per item, columns split by "|") ---------- */
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));
const toCols = (arr, names) => (arr || []).map((o) => {
  const c = names.map((n) => o[n] || "");
  while (c.length && !c[c.length - 1]) c.pop();
  return c.join(" | ");
}).join("\n");
const fromCols = (t, names) => t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
  const c = l.split("|").map((x) => x.trim());
  return clean(Object.fromEntries(names.map((n, i) => [n, c[i]])));
});
// The text form only shows some columns. Carry the others (bg, style, logo_color, ...)
// over from the previous item: the one with the same name, or else the same line.
function keepHidden(items, prev, shown) {
  if (!Array.isArray(prev)) return items;
  const name = shown[0];
  return items.map((item, i) => {
    const old = prev[i]?.[name] === item[name] ? prev[i]
      : prev.find((x) => x && x[name] === item[name]) || (items.length === prev.length ? prev[i] : null);
    const hidden = Object.entries(old || {}).filter(([k]) => !shown.includes(k));
    return { ...item, ...Object.fromEntries(hidden) };
  });
}
const KINDS = {
  lines:  { to: (v) => (v || []).join("\n"), from: (t) => t.split("\n").map((s) => s.trim()).filter(Boolean) },
  badges: { to: (v) => toCols(v, BADGE_COLS), from: (t, prev) => keepHidden(fromCols(t, BADGE_COLS), prev, BADGE_COLS) },
  images: { to: (v) => toCols(v, IMG_COLS),   from: (t, prev) => keepHidden(fromCols(t, IMG_COLS), prev, IMG_COLS) },
  gallery: {
    to: (v) => (v || []).map((e) => [
      e.title || "", e.role || "", e.description || "", e.image || "", e.url || "",
      (e.badges || []).map((b) => b.label + "@" + (b.url || "") + (b.variant ? "~" + b.variant : "")).join("; "),
    ].join(" | ")).join("\n"),
    from: (t, prev) => t.split("\n").map((s) => s.trim()).filter(Boolean).map((line, idx) => {
      const c = line.split("|").map((x) => x.trim());
      while (c.length && !c[c.length - 1]) c.pop();
      const e = clean({ title: c[0] || "", role: c[1] || "", description: c[2] || "", image: c[3] || "", url: c[4] || "" });
      const prevItem = Array.isArray(prev) ? (prev[idx] || prev.find((x) => x.title && x.title === e.title)) : null;
      const bs = (c[5] || "").split(";").map((x) => x.trim()).filter(Boolean).map((tok, bi) => {
        const at = tok.indexOf("@"), tilde = tok.indexOf("~");
        const b = at < 0 ? { label: tok }
          : { label: tok.slice(0, at), url: tok.slice(at + 1, tilde < 0 ? undefined : tilde) };
        if (tilde >= 0) b.variant = tok.slice(tilde + 1);
        if (prevItem && Array.isArray(prevItem.badges)) {
          const oldB = prevItem.badges[bi]?.label === b.label
            ? prevItem.badges[bi]
            : prevItem.badges.find((x) => x.label === b.label);
          if (oldB) {
            for (const k of ["logo", "bg", "logo_color", "style"]) {
              if (oldB[k] != null && oldB[k] !== "" && b[k] == null) b[k] = oldB[k];
            }
          }
        }
        return clean(b);
      });
      if (bs.length) e.badges = bs;
      return e;
    }),
  },
};
const tableToText = (s) => [s.headers || [], ...(s.rows || [])].map((r) => r.join(" | ")).join("\n");
const textToTable = (s, t) => {
  const L = t.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((r) => r.some(Boolean));
  s.headers = L[0] || []; s.rows = L.slice(1);
};

/* ---------- rendering ---------- */
// Keep in sync with tidy() in generate.py
function tidy(text) {
  return text.split("```").map((p, i) => (i % 2 ? p : p.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n"))).join("```").trim() + "\n";
}
function render() {
  const theme = { ...DEFAULT_THEME, ...(data.theme || {}) };
  return tidy(env.renderString(template, { sections: data.sections || [], theme }));
}
function showError(msg) { $("err").hidden = !msg; $("err").textContent = msg || ""; }
function syncUndoButtons() {
  $("undo").disabled = !undoHistory.canUndo();
  $("redo").disabled = !undoHistory.canRedo();
}
function travel(step) {
  const snapshot = undoHistory.move(step);
  if (!snapshot) return;
  const path = document.activeElement?.dataset?.path;
  const aside = document.querySelector("aside"), top = [aside.scrollTop, window.scrollY];
  load(JSON.parse(snapshot));
  if (path) document.querySelector(`[data-path="${path}"]`)?.focus({ preventScroll: true });
  aside.scrollTop = top[0]; window.scrollTo(0, top[1]);
}
// key: the edited field, so quick typing in one field is a single undo step
function update(key = null) {
  undoHistory.record(JSON.stringify(data), key);
  syncUndoButtons();
  try {
    const md = render();
    $("raw").textContent = md;
    const html = DOMPurify.sanitize(marked.parse(md));
    $("rendered").innerHTML = html;
    $("rendered").querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
    showError("");
  } catch (e) { showError("Render error: " + e.message); }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
}

/* ---------- form ---------- */
function newSection(type) {
  const base = {
    header: { title: "Project Name", tagline: "", align: "left", badges: [] },
    paragraph: { title: "About", text: "" },
    note: { text: "" },
    bullets: { title: "Features", points: [] },
    code: { title: "Usage", lang: "bash", text: "", code: "" },
    table: { title: "Options", headers: ["Name", "Description"], rows: [] },
    gallery: { title: "My Games", columns: "3", width: "33%", entries: [] },
    images: { title: "Preview", align: "center", images: [] },
    badges: { title: "Connect", badges: [] },
    groups: { title: "Tech Stack", groups: [{ name: "Group", badges: [] }] },
  };
  return { type, ...base[type] };
}
function F(label, path, o = {}) {
  const raw = getPath(data, path);
  const val = o.kind === "table" ? tableToText(raw) : o.kind ? KINDS[o.kind].to(raw) : raw;
  const k = o.kind ? ` data-kind="${o.kind}"` : "";
  const ph = o.ph ? ` placeholder="${esc(o.ph)}"` : "";
  const input = o.area
    ? `<textarea rows="${o.rows || 4}" data-path="${path}"${k}${ph}>${esc(val)}</textarea>`
    : `<input data-path="${path}" value="${esc(val)}"${ph}>`;
  return `<label class="f"><span>${label}</span>${input}</label>`;
}
const SEL = (label, path, opts) => `<label class="f"><span>${label}</span><select data-path="${path}">${opts.map((o) => `<option${o === getPath(data, path) ? " selected" : ""}>${o}</option>`).join("")}</select></label>`;
const BADGE_PH = "label | url | accent or dark | logo (one badge per line)";
const GAL_PH = "Title | Role | Description | Image URL | Link URL | label@url~variant (badges split by ; )";

function sectionCard(s, i) {
  const p = `sections.${i}`;
  let body = "";
  switch (s.type) {
    case "header":
      body = F("Title", `${p}.title`) + F("Tagline", `${p}.tagline`) + SEL("Align", `${p}.align`, ["left", "center", "right"]) +
        F("Badges", `${p}.badges`, { area: 1, kind: "badges", ph: BADGE_PH }); break;
    case "paragraph": body = F("Title", `${p}.title`) + F("Text", `${p}.text`, { area: 1, rows: 5 }); break;
    case "note": body = F("Text", `${p}.text`, { area: 1 }); break;
    case "bullets": body = F("Title", `${p}.title`) + F("Points (one per line)", `${p}.points`, { area: 1, kind: "lines", rows: 6 }); break;
    case "code":
      body = F("Title", `${p}.title`) + F("Language", `${p}.lang`) + F("Intro text (optional)", `${p}.text`) +
        F("Code", `${p}.code`, { area: 1, rows: 6 }); break;
    case "table":
      body = F("Title", `${p}.title`) + `<label class="f"><span>Rows (first line is the header, cells split by |)</span><textarea rows="6" data-path="${p}" data-kind="table">${esc(tableToText(s))}</textarea></label>`; break;
    case "gallery":
      body = F("Title", `${p}.title`) +
        F("Entries (Title | Role | Description | Image URL | Link URL | Badges)", `${p}.entries`, { area: 1, kind: "gallery", rows: 6, ph: GAL_PH }) +
        `<div class="row">` + F("Columns", `${p}.columns`) + F("Cell width", `${p}.width`, { ph: "33%" }) + `</div>`; break;
    case "images":
      body = F("Title", `${p}.title`) + SEL("Align", `${p}.align`, ["left", "center", "right"]) +
        F("Images", `${p}.images`, { area: 1, kind: "images", ph: "src | alt | width (one image per line)" }); break;
    case "badges": body = F("Title", `${p}.title`) + F("Badges", `${p}.badges`, { area: 1, kind: "badges", ph: BADGE_PH, rows: 6 }); break;
    case "groups":
      body = F("Title", `${p}.title`) + (s.groups || []).map((g, j) =>
        `<div class="card"><header><b>Group ${j + 1}</b><button data-act="del-group" data-i="${i}" data-j="${j}" title="Remove group">✕</button></header>` +
        F("Name", `${p}.groups.${j}.name`) + F("Badges", `${p}.groups.${j}.badges`, { area: 1, kind: "badges", ph: BADGE_PH }) + `</div>`).join("") +
        `<button data-act="add-group" data-i="${i}">Add group</button>`; break;
  }
  const rule = `<label class="chk"><input type="checkbox" data-path="${p}.rule" data-kind="bool"${s.rule ? " checked" : ""}> Divider after section</label>`;
  return `<div class="card"><header><b>${TYPE_LABEL[s.type] || s.type}</b>` +
    `<button data-act="up" data-i="${i}" title="Move up">↑</button><button data-act="down" data-i="${i}" title="Move down">↓</button>` +
    `<button data-act="del" data-i="${i}" title="Remove section">✕</button></header>${body}${rule}</div>`;
}
function renderForm() {
  $("form").innerHTML = (data.sections || []).map(sectionCard).join("");
  document.querySelectorAll("aside fieldset [data-path]").forEach((el) => { el.value = getPath(data, el.dataset.path) ?? ""; });
}

/* ---------- data in / out ---------- */
function load(obj) {
  if (!obj || !Array.isArray(obj.sections)) throw new Error("JSON needs a \"sections\" array.");
  data = obj; data.theme = { ...DEFAULT_THEME, ...(data.theme || {}) };
  renderForm(); update();
}
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

/* ---------- events ---------- */
function wire() {
  document.addEventListener("input", (e) => {
    const el = e.target, path = el.dataset && el.dataset.path;
    if (!path || !data) return;
    const kind = el.dataset.kind;
    if (kind === "table") textToTable(getPath(data, path), el.value);
    else setPath(data, path, kind === "bool" ? el.checked : KINDS[kind] ? KINDS[kind].from(el.value, getPath(data, path)) : el.value);
    update(path);
  });
  $("file").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { load(JSON.parse(r.result)); } catch (err) { showError("Could not load file: " + err.message); } };
    r.readAsText(f); e.target.value = "";
  });
  document.addEventListener("click", (e) => {
    if (e.target.id === "modal") { $("modal").hidden = true; return; }
    const b = e.target.closest("[data-act]"); if (!b || !data) return;
    const i = +b.dataset.i, j = +b.dataset.j, S = data.sections;
    switch (b.dataset.act) {
      case "up": if (i > 0) [S[i - 1], S[i]] = [S[i], S[i - 1]]; break;
      case "down": if (i < S.length - 1) [S[i + 1], S[i]] = [S[i], S[i + 1]]; break;
      case "del": S.splice(i, 1); break;
      case "add": S.push(newSection($("add-type").value)); break;
      case "add-group": if (!Array.isArray(S[i].groups)) S[i].groups = []; S[i].groups.push({ name: "Group", badges: [] }); break;
      case "del-group": S[i].groups.splice(j, 1); break;
      case "undo": travel(-1); return;
      case "redo": travel(1); return;
      case "upload": $("file").click(); return;
      case "download-json": download("readme-data.json", JSON.stringify(data, null, 2), "application/json"); return;
      case "download-md": download("README.md", $("raw").textContent, "text/markdown"); return;
      case "copy": navigator.clipboard.writeText($("raw").textContent).catch(() => showError("Clipboard unavailable. Select the text in the Markdown tab instead.")); return;
      case "copy-json": navigator.clipboard.writeText(JSON.stringify(data, null, 2)).catch(() => showError("Clipboard unavailable. Use Save JSON instead.")); return;
      case "copy-prompt":
        fetch("PROMPT.md")
          .then((r) => { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
          .then((t) => navigator.clipboard.writeText(t).catch(() => { throw new Error("clipboard"); }))
          .catch((e) => showError(e.message === "clipboard"
            ? "Clipboard unavailable."
            : "Could not load PROMPT.md. Serve this folder over http (python -m http.server 8000)."));
        return;
      case "paste": $("paste").value = ""; $("modal-err").hidden = true; $("modal").hidden = false; $("paste").focus(); return;
      case "paste-cancel": $("modal").hidden = true; return;
      case "paste-load":
        try {
          load(JSON.parse($("paste").value));
          $("modal").hidden = true;
        } catch (err) { $("modal-err").hidden = false; $("modal-err").textContent = "Invalid JSON: " + err.message; }
        return;
      case "reset": if (confirm("Reset to the example? You can undo this until you close the page.")) load(JSON.parse(JSON.stringify(example))); return;
      case "bg": $("rendered").classList.toggle("light"); return;
      case "tab":
        $("rendered").hidden = b.dataset.tab !== "preview"; $("raw").hidden = b.dataset.tab !== "raw";
        document.querySelectorAll("[data-act=tab]").forEach((t) => t.classList.toggle("on", t === b)); return;
    }
    renderForm(); update();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target.id !== "paste") $("modal").hidden = true; });
  document.addEventListener("keydown", (e) => {
    if (!data || !$("modal").hidden) return; // the paste box keeps its own undo
    const step = undoKey(e);
    if (step) { e.preventDefault(); travel(step); }
    else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      document.querySelector("[data-act=download-md]").click();
    }
  });
}

/* ---------- boot ---------- */
(async function init() {
  $("add-type").innerHTML = SECTION_TYPES.map((t) => `<option value="${t}">${TYPE_LABEL[t]}</option>`).join("");
  wire();
  const ok = (r) => { if (!r.ok) throw new Error(`${r.url}: HTTP ${r.status}`); return r; };
  try {
    const [t, ex] = await Promise.all([
      fetch("templates/readme.md.j2").then(ok).then((r) => r.text()),
      fetch("data/example.json").then(ok).then((r) => r.json()),
    ]);
    template = t; example = ex;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { /* ignore */ }
    try { load(saved); return; } catch (e) { /* nothing saved, or not usable: start from the example */ }
    load(JSON.parse(JSON.stringify(ex)));
  } catch (e) {
    showError("Could not load the template or example. Serve this folder over http (python -m http.server 8000), not file://.");
  }
})();
