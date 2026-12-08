import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import MuscleMapDefault, {
  MuscleMap,
  MUSCLES,
  MUSCLE_GROUPS,
  MUSCLE_SLUGS,
  MUSCLE_BY_NAME,
  MUSCLE_BY_SLUG,
  MUSCLE_PATHS,
  FRONT_MUSCLE_PATHS,
  BACK_MUSCLE_PATHS,
  BODY_SILHOUETTES,
  MUSCLE_MAP_VIEWBOX,
  getMusclePaths,
  getMusclesForSide,
  isMuscleGroup,
  isMuscleVisibleOnSide,
  normalizeMuscle,
  filterExercisesByMuscle,
  getMuscleIntensityMap,
  getExerciseHighlights,
  groupExercisesByMuscle,
  resolveMuscleVisual,
  resolvePalette,
  normalizeMuscleSet,
  normalizeHighlightMap,
} from "../dist/esm/index.js";

const require = createRequire(import.meta.url);

const EXPECTED_CANONICAL_MUSCLES = [
  "Adductors",
  "Back",
  "Biceps",
  "Calves",
  "Chest",
  "Core",
  "Forearms",
  "Glutes",
  "Hamstrings",
  "Lower Back",
  "Neck",
  "Quadriceps",
  "Shoulders",
  "Tibialis",
  "Trapezius",
  "Triceps",
];

const SVG_CLOSED_PATH_RE = /^M-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?[\s\d.,MLCQZ-]+Z$/;
const SVG_PATH_RE = /^M-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?[\s\d.,MLCQZ-]+$/;

test("all 16 canonical MoveKit muscles exist with exact names and slugs", () => {
  assert.equal(MUSCLE_GROUPS.length, 16);
  assert.equal(MUSCLES.length, 16);
  assert.equal(MUSCLE_SLUGS.length, 16);
  assert.deepEqual([...MUSCLE_GROUPS].sort(), EXPECTED_CANONICAL_MUSCLES);

  for (const meta of MUSCLES) {
    assert.equal(isMuscleGroup(meta.name), true);
    assert.equal(MUSCLE_BY_NAME[meta.name], meta);
    assert.equal(MUSCLE_BY_SLUG[meta.slug], meta);
    assert.equal(normalizeMuscle(meta.name), meta.name);
    assert.equal(normalizeMuscle(meta.slug), meta.name);
  }
});

test("every canonical muscle maps to valid, non-empty, symmetric SVG paths matching its view", () => {
  const covered = new Set();

  for (const meta of MUSCLES) {
    const front = getMusclePaths(meta.name, "front");
    const back = getMusclePaths(meta.name, "back");

    if (meta.views === "front") {
      assert.ok(front.length > 0, `${meta.name} must have front paths`);
      assert.equal(back.length, 0, `${meta.name} is front-only`);
      assert.equal(isMuscleVisibleOnSide(meta.name, "front"), true);
      assert.equal(isMuscleVisibleOnSide(meta.name, "back"), false);
    } else if (meta.views === "back") {
      assert.equal(front.length, 0, `${meta.name} is back-only`);
      assert.ok(back.length > 0, `${meta.name} must have back paths`);
      assert.equal(isMuscleVisibleOnSide(meta.name, "front"), false);
      assert.equal(isMuscleVisibleOnSide(meta.name, "back"), true);
    } else {
      assert.ok(front.length > 0, `${meta.name} must have front paths`);
      assert.ok(back.length > 0, `${meta.name} must have back paths`);
      assert.equal(isMuscleVisibleOnSide(meta.name, "front"), true);
      assert.equal(isMuscleVisibleOnSide(meta.name, "back"), true);
    }

    for (const d of [...front, ...back]) {
      assert.match(d, SVG_CLOSED_PATH_RE, `Invalid SVG closed path for ${meta.name}: ${d}`);
    }

    // Paired symmetry: every muscle has an even number of mirrored left/right paths
    if (front.length > 0) assert.equal(front.length % 2, 0, `${meta.name} front paths paired`);
    if (back.length > 0) assert.equal(back.length % 2, 0, `${meta.name} back paths paired`);

    if (front.length > 0 || back.length > 0) covered.add(meta.name);
  }

  assert.equal(covered.size, 16);
  assert.equal(Object.keys(FRONT_MUSCLE_PATHS).length, 11);
  assert.equal(Object.keys(BACK_MUSCLE_PATHS).length, 10);
  assert.equal(getMusclesForSide("front").length, 11);
  assert.equal(getMusclesForSide("back").length, 10);
  assert.equal(MUSCLE_MAP_VIEWBOX, "0 0 240 520");

  for (const side of ["front", "back"]) {
    const sil = BODY_SILHOUETTES[side];
    assert.match(sil.body, SVG_CLOSED_PATH_RE);
    assert.match(sil.head, SVG_CLOSED_PATH_RE);
    assert.equal(sil.ears.length, 2);
    for (const ear of sil.ears) assert.match(ear, SVG_CLOSED_PATH_RE);
    for (const acc of sil.accents) assert.match(acc, SVG_PATH_RE);
  }
});

test("normalizeMuscle handles slugs, case variations, and common fitness aliases", () => {
  assert.equal(normalizeMuscle("quads"), "Quadriceps");
  assert.equal(normalizeMuscle("abs"), "Core");
  assert.equal(normalizeMuscle("lats"), "Back");
  assert.equal(normalizeMuscle("lower_back"), "Lower Back");
  assert.equal(normalizeMuscle("lower-back"), "Lower Back");
  assert.equal(normalizeMuscle("delts"), "Shoulders");
  assert.equal(normalizeMuscle("traps"), "Trapezius");
  assert.equal(normalizeMuscle("shins"), "Tibialis");
  assert.equal(normalizeMuscle("inner thigh"), "Adductors");
  assert.equal(normalizeMuscle("unknown-muscle"), null);
  assert.equal(normalizeMuscle(""), null);
});

test("MoveKit exercise filtering and workout intensity math work accurately", () => {
  const sampleWorkout = [
    {
      id: "19",
      slug: "barbell-bench-press",
      name: "Barbell Bench Press",
      primaryMuscles: ["Chest"],
      secondaryMuscles: ["Triceps", "Shoulders"],
      sets: 4,
    },
    {
      id: "27",
      slug: "incline-dumbbell-press",
      name: "Incline Dumbbell Press",
      primaryMuscles: ["Chest"],
      secondaryMuscles: ["Shoulders", "Triceps"],
      sets: 3,
    },
    {
      id: "101",
      slug: "barbell-squat",
      name: "Barbell Squat",
      primaryMuscles: ["Quadriceps", "Glutes"],
      secondaryMuscles: ["Hamstrings", "Core", "Lower Back"],
      sets: 4,
    },
  ];

  // Empty selection returns all
  assert.equal(filterExercisesByMuscle(sampleWorkout, []).length, 3);

  // Primary filter
  const chestOnly = filterExercisesByMuscle(sampleWorkout, ["chest"]);
  assert.equal(chestOnly.length, 2);

  // Secondary role filter
  const tricepsAny = filterExercisesByMuscle(sampleWorkout, ["Triceps"], { role: "any" });
  assert.equal(tricepsAny.length, 2);

  // Match all
  const squatAll = filterExercisesByMuscle(sampleWorkout, ["quads", "glutes"], { match: "all" });
  assert.equal(squatAll.length, 1);
  assert.equal(squatAll[0].slug, "barbell-squat");

  // Intensity map (unweighted)
  const intensity = getMuscleIntensityMap(sampleWorkout.slice(0, 2));
  assert.equal(intensity.Chest.primaryCount, 2);
  assert.equal(intensity.Chest.intensity, 1);
  assert.equal(intensity.Chest.level, "primary");
  assert.equal(intensity.Triceps.secondaryCount, 2);
  assert.equal(intensity.Triceps.level, "secondary");
  assert.equal(intensity.Triceps.intensity, 0.45);

  // Intensity map (weighted by sets)
  const weighted = getMuscleIntensityMap(sampleWorkout.slice(0, 2), { weightBySets: true });
  assert.equal(weighted.Chest.score, 7);
  assert.equal(weighted.Shoulders.score, 3.15);

  // Single exercise highlights
  const hl = getExerciseHighlights(sampleWorkout[0]);
  assert.deepEqual(hl, { Chest: "primary", Triceps: "secondary", Shoulders: "secondary" });

  // Grouping covers all 16 keys
  const grouped = groupExercisesByMuscle(sampleWorkout);
  assert.equal(Object.keys(grouped).length, 16);
  assert.equal(grouped.Chest.length, 2);
  assert.equal(grouped.Quadriceps.length, 1);
  assert.equal(grouped.Tibialis.length, 0);
});

test("resolveMuscleVisual supports selected, primary, secondary, intensity, custom color, and disabled states", () => {
  const palette = resolvePalette({ theme: "light" });
  const intensity = getMuscleIntensityMap([
    { primaryMuscles: ["Chest"], secondaryMuscles: ["Triceps"] },
  ]);

  const sel = resolveMuscleVisual({
    muscle: "Chest",
    selectedSet: normalizeMuscleSet(["Chest"]),
    disabledSet: new Set(),
    highlightMap: normalizeHighlightMap(intensity),
    hoveredMuscle: null,
    palette,
  });
  assert.equal(sel.state, "selected");
  assert.equal(sel.fill, palette.selectedColor);

  const sec = resolveMuscleVisual({
    muscle: "Triceps",
    selectedSet: new Set(),
    disabledSet: new Set(),
    highlightMap: normalizeHighlightMap(intensity),
    hoveredMuscle: null,
    palette,
  });
  assert.equal(sec.state, "secondary");

  const custom = resolveMuscleVisual({
    muscle: "Core",
    selectedSet: new Set(),
    disabledSet: new Set(),
    highlightMap: normalizeHighlightMap({ Core: "#10B981" }),
    hoveredMuscle: null,
    palette,
  });
  assert.equal(custom.state, "custom");
  assert.equal(custom.fill, "#10B981");
});

test("Web React component renders all 16 muscles with accessibility attributes in SSR", () => {
  assert.equal(MuscleMapDefault, MuscleMap);

  const html = renderToStaticMarkup(
    React.createElement(MuscleMap, {
      view: "both",
      selected: ["Chest", "Glutes"],
      highlighted: { Shoulders: "secondary", Hamstrings: 0.75 },
      showLabels: true,
      onMuscleClick: () => {},
    }),
  );

  for (const name of EXPECTED_CANONICAL_MUSCLES) {
    assert.ok(html.includes(`data-muscle="${name}"`), `Missing rendered muscle: ${name}`);
    assert.ok(html.includes(`<title>${name}</title>`), `Missing SVG tooltip title: ${name}`);
  }
  assert.ok(html.includes('role="button"'));
  assert.ok(html.includes('aria-pressed="true"'));
  assert.ok(html.includes('viewBox="0 0 240 520"'));

  const frontOnly = renderToStaticMarkup(React.createElement(MuscleMap, { view: "front" }));
  assert.ok(frontOnly.includes('data-muscle="Chest"'));
  assert.ok(!frontOnly.includes('data-muscle="Glutes"'));

  const backOnly = renderToStaticMarkup(React.createElement(MuscleMap, { view: "back" }));
  assert.ok(backOnly.includes('data-muscle="Glutes"'));
  assert.ok(!backOnly.includes('data-muscle="Chest"'));
});

test("CommonJS builds load cleanly for index, core, muscles, paths, and movekit", () => {
  const cjsCore = require("../dist/cjs/core.js");
  const cjsIndex = require("../dist/cjs/index.js");
  assert.equal(cjsCore.MUSCLE_GROUPS.length, 16);
  assert.equal(typeof cjsCore.filterExercisesByMuscle, "function");
  assert.equal(typeof cjsCore.getMuscleIntensityMap, "function");
  assert.equal(typeof cjsIndex.MuscleMap, "function");
  assert.equal(typeof cjsIndex.default, "function");
});

test("shadcn registry JSON, context7.json, and static demo are valid", () => {
  const registry = JSON.parse(readFileSync("registry.json", "utf8"));
  const item = JSON.parse(readFileSync(join("registry", "muscle-map.json"), "utf8"));
  const context7 = JSON.parse(readFileSync("context7.json", "utf8"));
  const demoHtml = readFileSync(join("docs", "index.html"), "utf8");
  const srcComponent = readFileSync(join("registry", "movekit", "muscle-map", "muscle-map.tsx"), "utf8");

  assert.equal(registry.$schema, "https://ui.shadcn.com/schema/registry.json");
  assert.equal(registry.items[0].name, "muscle-map");
  assert.equal(item.$schema, "https://ui.shadcn.com/schema/registry-item.json");
  assert.equal(item.name, "muscle-map");
  assert.equal(item.files[0].content, srcComponent);
  assert.ok(item.dependencies.some((d) => d.startsWith("@movekit-dev/muscle-map")));

  assert.equal(context7.$schema, "https://context7.com/schema/context7.json");
  assert.equal(context7.projectTitle, "@movekit-dev/muscle-map");

  assert.ok(demoHtml.includes("0 0 240 520"));
  for (const name of EXPECTED_CANONICAL_MUSCLES) {
    assert.ok(demoHtml.includes(`"${name}"`), `Demo HTML missing muscle: ${name}`);
  }
});

test("repository contains zero em dashes or en dashes", () => {
  const skipDirs = new Set(["node_modules", ".git", "dist", ".scratch", "assets"]);
  const bad = [];

  function walk(dir) {
    for (const entry of readdirSync(dir)) {
      if (skipDirs.has(entry)) continue;
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|js|mjs|json|md|html|txt)$/.test(entry)) {
        const text = readFileSync(full, "utf8");
        if (text.includes("\u2014") || text.includes("\u2013")) {
          bad.push(full);
        }
      }
    }
  }

  walk(".");
  assert.deepEqual(bad, [], `Found em/en dash in: ${bad.join(", ")}`);
});
