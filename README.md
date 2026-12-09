# @movekit-dev/muscle-map

[![npm version](https://img.shields.io/npm/v/@movekit-dev/muscle-map?color=ef4444&label=%40movekit-dev%2Fmuscle-map)](https://www.npmjs.com/package/@movekit-dev/muscle-map)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org/)
[![Expo Go & New Architecture](https://img.shields.io/badge/Expo%20Go%20%26%20RN%20Fabric-ready-10b981.svg)](#react-native--expo)

Interactive front and back anatomical SVG muscle map for **React**, **React Native (Expo / `react-native-svg`)**, and **shadcn/ui**, mapped 1:1 to [MoveKit](https://movekit.com/packs?utm_source=github&utm_medium=readme&utm_campaign=muscle-map)'s <!-- movekit:muscles -->16<!-- /movekit:muscles --> canonical exercise muscles and <!-- movekit:count -->697<!-- /movekit:count --> 3D exercise animations.

<p align="center">
  <img src="https://raw.githubusercontent.com/movekit-dev/muscle-map/main/assets/muscle-map-preview.png" alt="MoveKit Muscle Map front and back SVG anatomy in light and dark themes" width="100%" />
</p>

## Why this package

Existing npm body highlighters give you raw body polygons, but leave you maintaining your own muscle alias tables, workout heatmap math, and exercise catalog joins. `@movekit-dev/muscle-map` ships:

- **Original MIT-licensed vector anatomy:** symmetrical front and back silhouettes covering all <!-- movekit:muscles -->16<!-- /movekit:muscles --> canonical MoveKit muscles (`Chest`, `Back`, `Lower Back`, `Trapezius`, `Shoulders`, `Biceps`, `Triceps`, `Forearms`, `Core`, `Glutes`, `Quadriceps`, `Hamstrings`, `Adductors`, `Calves`, `Tibialis`, `Neck`).
- **One package for Web, React Native, and headless code:** React web component (`@movekit-dev/muscle-map`), `react-native-svg` Expo/Fabric component (`@movekit-dev/muscle-map/native`), and zero-dependency core paths & taxonomy (`@movekit-dev/muscle-map/core`).
- **Built-in shadcn/ui CLI support:** install directly into Tailwind/Next.js projects with a single `npx shadcn@latest add` command.
- **Native MoveKit catalog helpers:** `filterExercisesByMuscle`, `getMuscleIntensityMap`, `getExerciseHighlights`, and `normalizeMuscle` work directly against `https://movekit.com/catalog.json` and the [`movekit`](https://github.com/movekit-dev/movekit) SDK with zero glue code.
- **Accessible by default:** keyboard navigation (`Tab`, `Enter`, `Space`), `role="button"`, `aria-pressed`, `aria-label`, and native SVG `<title>` tooltips.

---

## Install

### React (Web / Next.js / Vite)

```bash
npm install @movekit-dev/muscle-map
```

### React Native / Expo

Pure TypeScript + `react-native-svg`. Works in Expo Go (`expoGo: true`) and React Native New Architecture / Fabric (`newArchitecture: true`) with no custom native code.

```bash
npm install @movekit-dev/muscle-map react-native-svg
# or with Expo:
npx expo install @movekit-dev/muscle-map react-native-svg
```

### shadcn/ui CLI

Install a Tailwind-styled interactive wrapper (with Front/Back/Both toggle and clickable muscle pills) straight into `components/ui/muscle-map.tsx`:

```bash
npx shadcn@latest add https://raw.githubusercontent.com/movekit-dev/muscle-map/main/registry/muscle-map.json
```

---

## Quick Start (React)

```tsx
import { useState } from "react";
import { MuscleMap, type MuscleGroup } from "@movekit-dev/muscle-map";

export function MuscleFilter() {
  const [selected, setSelected] = useState<MuscleGroup[]>(["Chest"]);

  const toggle = (muscle: MuscleGroup) => {
    setSelected((prev) =>
      prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle],
    );
  };

  return (
    <MuscleMap
      view="both"
      theme="light"
      selected={selected}
      highlighted={{ Shoulders: "secondary", Triceps: "secondary" }}
      primaryColor="#EF4444"
      secondaryColor="#FCA5A5"
      showLabels
      onMuscleClick={toggle}
    />
  );
}
```

---

## Pairing with MoveKit 3D Exercise Animations

Every muscle click or workout log maps straight to MoveKit's <!-- movekit:count -->697<!-- /movekit:count --> 3D looping exercise animations (`primaryMuscles` and `secondaryMuscles`). Works keyless with `movekit` or `https://movekit.com/catalog.json`.

```bash
npm install @movekit-dev/muscle-map movekit
```

```tsx
import { useEffect, useState } from "react";
import { createMoveKitClient, type ExerciseSummary } from "movekit";
import {
  MuscleMap,
  filterExercisesByMuscle,
  getMuscleIntensityMap,
  type MuscleGroup,
} from "@movekit-dev/muscle-map";

const movekit = createMoveKitClient();

export function WorkoutBuilder() {
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>(["Quadriceps"]);

  useEffect(() => {
    movekit.listExercises({ access: "all", limit: 700 }).then(({ data }) => {
      setExercises(data);
    });
  }, []);

  const matching = filterExercisesByMuscle(exercises, selectedMuscles);
  const heatmap = getMuscleIntensityMap(matching.slice(0, 5));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      <MuscleMap
        view="both"
        selected={selectedMuscles}
        highlighted={heatmap}
        showLabels
        onMuscleClick={(muscle) =>
          setSelectedMuscles((prev) =>
            prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle],
          )
        }
      />

      <ul>
        {matching.slice(0, 8).map((ex) => (
          <li key={ex.slug}>
            <strong>{ex.name}</strong> ({ex.primaryMuscles.join(", ")})
          </li>
        ))}
      </ul>
    </div>
  );
}
```

Need clean, watermark-free H.264 3D MP4 animations and first-frame posters for all <!-- movekit:muscles -->16<!-- /movekit:muscles --> muscles? Browse [MoveKit Exercise Packs](https://movekit.com/packs?utm_source=github&utm_medium=readme&utm_campaign=muscle-map).

---

## React Native / Expo

Import from `@movekit-dev/muscle-map/native`. Props mirror the web component, with `onMusclePress` supported as an alias for `onMuscleClick`:

```tsx
import { useState } from "react";
import { SafeAreaView } from "react-native";
import { MuscleMap, type MuscleGroup } from "@movekit-dev/muscle-map/native";

export default function AnatomyScreen() {
  const [selected, setSelected] = useState<MuscleGroup[]>(["Back"]);

  return (
    <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <MuscleMap
        view="both"
        theme="dark"
        width={155}
        selected={selected}
        highlighted={{ Biceps: "secondary", Forearms: "secondary" }}
        showLabels
        onMusclePress={(muscle) =>
          setSelected((prev) =>
            prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle],
          )
        }
      />
    </SafeAreaView>
  );
}
```

---

## Zero-Dependency Core Exports

Use `@movekit-dev/muscle-map/core`, `/muscles`, `/paths`, or `/movekit` in Node, Svelte, Vue, Solid, Flutter codegen, or React Server Components with zero React import:

```ts
import {
  MUSCLES,
  MUSCLE_PATHS,
  BODY_SILHOUETTES,
  MUSCLE_MAP_VIEWBOX,
  normalizeMuscle,
  filterExercisesByMuscle,
  getMuscleIntensityMap,
  getExerciseHighlights,
} from "@movekit-dev/muscle-map/core";

normalizeMuscle("quads"); // "Quadriceps"
normalizeMuscle("lower-back"); // "Lower Back"
normalizeMuscle("lats"); // "Back"
```

---

## Component Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `view` | `"front" \| "back" \| "both"` | `"both"` | Render front figure, back figure, or both side by side |
| `selected` | `MuscleGroup \| string \| readonly string[]` | `undefined` | Selected muscles (accepts canonical names, slugs, or aliases) |
| `highlighted` | `string[] \| Record<MuscleGroup, "primary" \| "secondary" \| number \| string \| MuscleIntensityEntry>` | `undefined` | Primary/secondary levels, `0..1` heatmap intensity, hex colors, or `getMuscleIntensityMap()` output |
| `disabled` | `readonly string[]` | `undefined` | Muscles shown dimmed and non-interactive |
| `theme` | `"light" \| "dark"` | `"light"` | Built-in color preset (overridable per color prop) |
| `primaryColor` | `string` | `"#EF4444"` | Fill color for primary highlights |
| `secondaryColor` | `string` | `"#FCA5A5"` / `"#F97316"` | Fill color for secondary highlights |
| `selectedColor` | `string` | `primaryColor` | Fill color for selected muscles |
| `defaultMuscleColor` | `string` | `"#CBD5E1"` / `"#243044"` | Fill color for idle muscles |
| `bodyColor` | `string` | `"#E2E8F0"` / `"#151D2C"` | Fill color for base body silhouette |
| `outlineColor` | `string` | `"#94A3B8"` / `"#334155"` | Stroke color for silhouette contour |
| `showLabels` | `boolean` | `false` | Display Front/Back headers and active muscle readout |
| `showTooltips` | `boolean` | `true` | Render SVG `<title>` tooltips (web) |
| `onMuscleClick` | `(muscle: MuscleGroup, meta: MuscleMeta) => void` | `undefined` | Fired on click/tap or keyboard Enter/Space |
| `onMuscleHover` | `(muscle: MuscleGroup \| null, meta: MuscleMeta \| null) => void` | `undefined` | Fired on mouse hover or keyboard focus (web) |

---

## Canonical <!-- movekit:muscles -->16<!-- /movekit:muscles --> MoveKit Muscles

| Muscle (`MuscleGroup`) | Slug (`MuscleSlug`) | View | Region |
| --- | --- | --- | --- |
| `Chest` | `chest` | `front` | `upper` |
| `Back` | `back` | `back` | `upper` |
| `Lower Back` | `lower-back` | `back` | `core` |
| `Trapezius` | `trapezius` | `both` | `upper` |
| `Shoulders` | `shoulders` | `both` | `upper` |
| `Biceps` | `biceps` | `front` | `upper` |
| `Triceps` | `triceps` | `back` | `upper` |
| `Forearms` | `forearms` | `both` | `upper` |
| `Core` | `core` | `front` | `core` |
| `Glutes` | `glutes` | `back` | `lower` |
| `Quadriceps` | `quadriceps` | `front` | `lower` |
| `Hamstrings` | `hamstrings` | `back` | `lower` |
| `Adductors` | `adductors` | `front` | `lower` |
| `Calves` | `calves` | `both` | `lower` |
| `Tibialis` | `tibialis` | `front` | `lower` |
| `Neck` | `neck` | `both` | `upper` |

---

## Static Demo

Open [`docs/index.html`](./docs/index.html) directly in any browser (zero build step) to click through all <!-- movekit:muscles -->16<!-- /movekit:muscles --> muscles, toggle light/dark mode, preview workout presets, and filter live MoveKit exercises.

---

## License

MIT. Original vector anatomy paths and code Copyright (c) 2026 MoveKit.
For commercial 3D exercise animations paired with this taxonomy, visit [MoveKit Packs](https://movekit.com/packs?utm_source=github&utm_medium=readme&utm_campaign=muscle-map).
