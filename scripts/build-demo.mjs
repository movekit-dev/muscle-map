import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MUSCLES } from "../dist/esm/muscles.js";
import { BODY_SILHOUETTES, MUSCLE_MAP_VIEWBOX, MUSCLE_PATHS } from "../dist/esm/paths.js";

const payload = JSON.stringify({
  viewBox: MUSCLE_MAP_VIEWBOX,
  muscles: MUSCLES,
  silhouettes: BODY_SILHOUETTES,
  paths: MUSCLE_PATHS,
});

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>@movekit-dev/muscle-map Interactive Demo</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #475569;
      --body: #e2e8f0;
      --outline: #94a3b8;
      --idle: #cbd5e1;
      --hover: #94a3b8;
      --primary: #ef4444;
      --secondary: #fca5a5;
      --muscle-stroke: rgba(15, 23, 42, 0.2);
      --pill-bg: #f1f5f9;
    }
    [data-theme="dark"] {
      --bg: #090d16;
      --surface: #111827;
      --border: #1f2937;
      --text: #f8fafc;
      --muted: #94a3b8;
      --body: #151d2c;
      --outline: #334155;
      --idle: #243044;
      --hover: #3b4a63;
      --primary: #ef4444;
      --secondary: #f97316;
      --muscle-stroke: rgba(2, 6, 23, 0.55);
      --pill-bg: #1e293b;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .wrap {
      max-width: 1120px;
      margin: 0 auto;
      padding: 28px 20px 56px;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .sub {
      margin: 4px 0 0;
      font-size: 14px;
      color: var(--muted);
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    button {
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
      transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    button:hover { border-color: var(--outline); }
    button.active {
      background: var(--primary);
      border-color: var(--primary);
      color: #ffffff;
    }
    .grid {
      display: grid;
      grid-template-columns: minmax(320px, 1.15fr) minmax(300px, 0.85fr);
      gap: 20px;
      align-items: start;
    }
    @media (max-width: 820px) {
      .grid { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
    }
    .figures {
      display: flex;
      justify-content: center;
      gap: 24px;
      padding: 8px 0 12px;
    }
    .figure-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1 1 0;
      max-width: 240px;
    }
    .figure-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 6px;
    }
    svg.body-svg {
      width: 100%;
      height: auto;
      display: block;
      user-select: none;
    }
    .muscle-group {
      cursor: pointer;
      outline: none;
    }
    .muscle-group path {
      transition: fill 150ms ease, opacity 150ms ease;
    }
    .muscle-group:focus-visible path {
      stroke: var(--primary);
      stroke-width: 1.6;
    }
    .status-bar {
      text-align: center;
      font-size: 13px;
      color: var(--muted);
      min-height: 22px;
      margin-bottom: 12px;
    }
    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
    }
    .pill {
      padding: 4px 10px;
      font-size: 12px;
      border-radius: 999px;
      background: var(--pill-bg);
      border-color: transparent;
    }
    .presets {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 16px;
    }
    .section-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      margin: 0 0 10px;
    }
    .ex-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 460px;
      overflow-y: auto;
    }
    .ex-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      text-decoration: none;
      color: inherit;
      font-size: 13px;
    }
    .ex-item:hover { border-color: var(--outline); }
    .ex-meta {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .badge {
      font-size: 11px;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--pill-bg);
      color: var(--muted);
      white-space: nowrap;
    }
    footer {
      margin-top: 24px;
      font-size: 13px;
      color: var(--muted);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 10px;
    }
    footer a { color: var(--text); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>@movekit-dev/muscle-map</h1>
        <p class="sub">Zero-dependency anatomical SVG geometry aligned 1:1 with MoveKit's 16 canonical muscles.</p>
      </div>
      <div class="toolbar">
        <button data-view="both" class="active">Both</button>
        <button data-view="front">Front</button>
        <button data-view="back">Back</button>
        <button id="themeBtn">Dark Mode</button>
        <button id="clearBtn">Clear</button>
      </div>
    </header>

    <div class="grid">
      <section class="card">
        <div class="presets">
          <button data-preset="push">Push Day</button>
          <button data-preset="pull">Pull Day</button>
          <button data-preset="legs">Leg Day</button>
          <button data-preset="upper">Upper Body</button>
        </div>
        <div id="statusBar" class="status-bar">Click any muscle region or pick a workout preset</div>
        <div id="figures" class="figures"></div>
        <div id="pills" class="pills"></div>
      </section>

      <aside class="card">
        <h2 class="section-title" id="exHeading">Matching MoveKit Exercises</h2>
        <div id="exList" class="ex-list"></div>
      </aside>
    </div>

    <footer>
      <span>MIT License. Built by <a href="https://movekit.com/packs?utm_source=github&utm_medium=readme&utm_campaign=muscle-map" target="_blank" rel="noreferrer">MoveKit</a>.</span>
      <span><a href="https://github.com/movekit-dev/muscle-map" target="_blank" rel="noreferrer">GitHub</a> / <a href="https://www.npmjs.com/package/@movekit-dev/muscle-map" target="_blank" rel="noreferrer">npm</a></span>
    </footer>
  </div>

  <script>
    const DATA = ${payload};
    const PRESETS = {
      push: { primary: ["Chest", "Shoulders"], secondary: ["Triceps", "Core"] },
      pull: { primary: ["Back", "Trapezius"], secondary: ["Biceps", "Forearms", "Lower Back"] },
      legs: { primary: ["Quadriceps", "Glutes"], secondary: ["Hamstrings", "Adductors", "Calves", "Tibialis"] },
      upper: { primary: ["Chest", "Back", "Shoulders"], secondary: ["Biceps", "Triceps", "Trapezius", "Forearms", "Neck"] },
    };
    const FALLBACK_EXERCISES = [
      { slug: "barbell-bench-press", name: "Barbell Bench Press", primaryMuscles: ["Chest"], secondaryMuscles: ["Shoulders", "Triceps"], difficulty: "intermediate" },
      { slug: "incline-dumbbell-bench-press", name: "Incline Dumbbell Bench Press", primaryMuscles: ["Chest"], secondaryMuscles: ["Shoulders", "Triceps"], difficulty: "beginner" },
      { slug: "archer-push-up", name: "Archer Push-Up", primaryMuscles: ["Chest"], secondaryMuscles: ["Shoulders", "Triceps", "Core"], difficulty: "advanced" },
      { slug: "cable-chest-fly", name: "Cable Chest Fly", primaryMuscles: ["Chest"], secondaryMuscles: ["Shoulders"], difficulty: "beginner" },
      { slug: "barbell-squat", name: "Barbell Back Squat", primaryMuscles: ["Quadriceps", "Glutes"], secondaryMuscles: ["Hamstrings", "Core", "Lower Back"], difficulty: "intermediate" },
      { slug: "dumbbell-goblet-squat", name: "Dumbbell Goblet Squat", primaryMuscles: ["Quadriceps", "Glutes"], secondaryMuscles: ["Core"], difficulty: "beginner" },
      { slug: "pull-up", name: "Pull-Up", primaryMuscles: ["Back"], secondaryMuscles: ["Biceps", "Forearms", "Trapezius"], difficulty: "intermediate" },
      { slug: "cable-row-bar-standing-row", name: "Standing Cable Row", primaryMuscles: ["Back"], secondaryMuscles: ["Biceps", "Trapezius", "Forearms"], difficulty: "beginner" },
      { slug: "romanian-deadlift", name: "Romanian Deadlift", primaryMuscles: ["Hamstrings", "Glutes"], secondaryMuscles: ["Lower Back", "Forearms"], difficulty: "intermediate" },
      { slug: "barbell-hip-thrust", name: "Barbell Hip Thrust", primaryMuscles: ["Glutes"], secondaryMuscles: ["Hamstrings", "Core"], difficulty: "intermediate" },
      { slug: "dumbbell-shoulder-press", name: "Dumbbell Shoulder Press", primaryMuscles: ["Shoulders"], secondaryMuscles: ["Triceps", "Trapezius"], difficulty: "beginner" },
      { slug: "dumbbell-shrug", name: "Dumbbell Shrug", primaryMuscles: ["Trapezius"], secondaryMuscles: ["Forearms"], difficulty: "beginner" },
      { slug: "back-extension", name: "Back Extension", primaryMuscles: ["Lower Back"], secondaryMuscles: ["Glutes", "Hamstrings"], difficulty: "beginner" },
      { slug: "barbell-bicep-curl", name: "Barbell Bicep Curl", primaryMuscles: ["Biceps"], secondaryMuscles: ["Forearms"], difficulty: "beginner" },
      { slug: "cable-triceps-pushdown", name: "Cable Triceps Pushdown", primaryMuscles: ["Triceps"], secondaryMuscles: ["Forearms"], difficulty: "beginner" },
      { slug: "wrist-curl", name: "Dumbbell Wrist Curl", primaryMuscles: ["Forearms"], secondaryMuscles: [], difficulty: "beginner" },
      { slug: "hanging-leg-raise", name: "Hanging Leg Raise", primaryMuscles: ["Core"], secondaryMuscles: ["Forearms"], difficulty: "intermediate" },
      { slug: "standing-calf-raise", name: "Standing Calf Raise", primaryMuscles: ["Calves"], secondaryMuscles: ["Tibialis"], difficulty: "beginner" },
      { slug: "copenhagen-plank", name: "Copenhagen Adductor Plank", primaryMuscles: ["Adductors"], secondaryMuscles: ["Core"], difficulty: "advanced" },
      { slug: "tibialis-raise", name: "Wall Tibialis Raise", primaryMuscles: ["Tibialis"], secondaryMuscles: [], difficulty: "beginner" },
      { slug: "neck-flexion", name: "Supine Neck Flexion", primaryMuscles: ["Neck"], secondaryMuscles: [], difficulty: "beginner" }
    ];

    let view = "both";
    let theme = "light";
    let selected = new Set(["Chest"]);
    let secondary = new Set(["Shoulders", "Triceps"]);
    let hovered = null;
    let catalog = FALLBACK_EXERCISES;

    const SVG_NS = "http://www.w3.org/2000/svg";

    function el(tag, attrs, parent) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, String(v));
      if (parent) parent.appendChild(node);
      return node;
    }

    function fillFor(muscle) {
      if (selected.has(muscle)) return "var(--primary)";
      if (secondary.has(muscle)) return "var(--secondary)";
      if (hovered === muscle) return "var(--hover)";
      return "var(--idle)";
    }

    function toggleMuscle(muscle) {
      secondary.delete(muscle);
      if (selected.has(muscle)) selected.delete(muscle);
      else selected.add(muscle);
      render();
    }

    function renderFigure(side) {
      const col = document.createElement("div");
      col.className = "figure-col";
      const lbl = document.createElement("div");
      lbl.className = "figure-label";
      lbl.textContent = side;
      col.appendChild(lbl);

      const svg = el("svg", { viewBox: DATA.viewBox, class: "body-svg", role: "img", "aria-label": side + " muscle map" });
      const sil = DATA.silhouettes[side];
      const silGroup = el("g", { "pointer-events": "none" }, svg);
      el("path", { d: sil.body, fill: "var(--body)", stroke: "var(--outline)", "stroke-width": 1.4, "stroke-linejoin": "round" }, silGroup);
      for (const d of sil.ears) el("path", { d, fill: "var(--body)", stroke: "var(--outline)", "stroke-width": 1.2 }, silGroup);
      el("path", { d: sil.head, fill: "var(--body)", stroke: "var(--outline)", "stroke-width": 1.4 }, silGroup);
      for (const d of sil.accents) el("path", { d, fill: "none", stroke: "var(--outline)", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0.6 }, silGroup);

      const mGroup = el("g", {}, svg);
      for (const [muscle, paths] of Object.entries(DATA.paths[side])) {
        const g = el("g", {
          class: "muscle-group",
          role: "button",
          tabindex: 0,
          "aria-label": muscle,
          "aria-pressed": selected.has(muscle),
          "data-muscle": muscle,
        }, mGroup);
        const title = el("title", {}, g);
        title.textContent = muscle;
        for (const d of paths) {
          el("path", {
            d,
            fill: fillFor(muscle),
            stroke: "var(--muscle-stroke)",
            "stroke-width": 0.85,
            "stroke-linejoin": "round",
          }, g);
        }
        g.addEventListener("click", () => toggleMuscle(muscle));
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleMuscle(muscle); }
        });
        g.addEventListener("mouseenter", () => { hovered = muscle; updateVisuals(); });
        g.addEventListener("mouseleave", () => { hovered = null; updateVisuals(); });
      }
      col.appendChild(svg);
      return col;
    }

    function updateVisuals() {
      document.querySelectorAll(".muscle-group").forEach((g) => {
        const m = g.getAttribute("data-muscle");
        const fill = fillFor(m);
        g.setAttribute("aria-pressed", String(selected.has(m)));
        g.querySelectorAll("path").forEach((p) => p.setAttribute("fill", fill));
      });
      const bar = document.getElementById("statusBar");
      if (hovered) {
        bar.textContent = hovered;
      } else if (selected.size > 0) {
        bar.textContent = "Primary: " + Array.from(selected).join(", ") + (secondary.size ? " | Secondary: " + Array.from(secondary).join(", ") : "");
      } else {
        bar.textContent = "Click any muscle region or pick a workout preset";
      }
    }

    function renderExercises() {
      const list = document.getElementById("exList");
      const heading = document.getElementById("exHeading");
      const active = Array.from(selected);
      const matches = active.length === 0
        ? catalog.slice(0, 15)
        : catalog.filter((ex) => (ex.primaryMuscles || []).some((m) => selected.has(m))).slice(0, 20);

      heading.textContent = active.length === 0
        ? "MoveKit Exercises (" + catalog.length + " total)"
        : "Exercises for " + active.join(" + ") + " (" + matches.length + " shown)";

      list.innerHTML = "";
      if (matches.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ex-meta";
        empty.textContent = "No exercises matched the current selection.";
        list.appendChild(empty);
        return;
      }
      for (const ex of matches) {
        const a = document.createElement("a");
        a.className = "ex-item";
        a.href = "https://movekit.com/exercises/" + ex.slug + "?utm_source=github&utm_medium=demo&utm_campaign=muscle-map";
        a.target = "_blank";
        a.rel = "noreferrer";
        const left = document.createElement("div");
        const name = document.createElement("div");
        name.style.fontWeight = "600";
        name.textContent = ex.name;
        const meta = document.createElement("div");
        meta.className = "ex-meta";
        meta.textContent = (ex.primaryMuscles || []).join(", ") + ((ex.secondaryMuscles && ex.secondaryMuscles.length) ? " / " + ex.secondaryMuscles.join(", ") : "");
        left.appendChild(name);
        left.appendChild(meta);
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = ex.difficulty || "exercise";
        a.appendChild(left);
        a.appendChild(badge);
        list.appendChild(a);
      }
    }

    function render() {
      document.documentElement.setAttribute("data-theme", theme);
      const figures = document.getElementById("figures");
      figures.innerHTML = "";
      const sides = view === "both" ? ["front", "back"] : [view];
      for (const side of sides) figures.appendChild(renderFigure(side));

      const pills = document.getElementById("pills");
      pills.innerHTML = "";
      for (const meta of DATA.muscles) {
        const b = document.createElement("button");
        b.className = "pill" + (selected.has(meta.name) ? " active" : "");
        b.textContent = meta.label;
        b.addEventListener("click", () => toggleMuscle(meta.name));
        pills.appendChild(b);
      }
      updateVisuals();
      renderExercises();
    }

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        view = btn.getAttribute("data-view");
        document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b === btn));
        render();
      });
    });

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = PRESETS[btn.getAttribute("data-preset")];
        selected = new Set(p.primary);
        secondary = new Set(p.secondary);
        render();
      });
    });

    document.getElementById("themeBtn").addEventListener("click", (e) => {
      theme = theme === "light" ? "dark" : "light";
      e.target.textContent = theme === "light" ? "Dark Mode" : "Light Mode";
      render();
    });

    document.getElementById("clearBtn").addEventListener("click", () => {
      selected = new Set();
      secondary = new Set();
      render();
    });

    render();

    fetch("https://movekit.com/catalog.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const items = Array.isArray(data) ? data : data && Array.isArray(data.exercises) ? data.exercises : null;
        if (items && items.length > 0) {
          catalog = items;
          renderExercises();
        }
      })
      .catch(() => {});
  </script>
</body>
</html>
`;

mkdirSync("docs", { recursive: true });
writeFileSync(join("docs", "index.html"), html);
console.log("Built docs/index.html");
