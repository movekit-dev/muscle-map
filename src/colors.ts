import { normalizeMuscle, type MuscleGroup } from "./muscles.js";
import type { MuscleHighlightLevel, MuscleIntensityEntry } from "./movekit.js";

export type MuscleMapTheme = "light" | "dark";

export type MuscleHighlightValue =
  | MuscleHighlightLevel
  | number
  | string
  | MuscleIntensityEntry;

export type MuscleHighlightInput =
  | readonly (MuscleGroup | string)[]
  | Partial<Record<MuscleGroup, MuscleHighlightValue>>
  | Record<string, MuscleHighlightValue | undefined>;

export interface MuscleMapPalette {
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly selectedColor: string;
  readonly hoverColor: string;
  readonly defaultMuscleColor: string;
  readonly bodyColor: string;
  readonly outlineColor: string;
  readonly muscleStrokeColor: string;
  readonly muscleStrokeOpacity: number;
  readonly labelColor: string;
}

export const LIGHT_PALETTE: MuscleMapPalette = Object.freeze({
  primaryColor: "#EF4444",
  secondaryColor: "#FCA5A5",
  selectedColor: "#DC2626",
  hoverColor: "#94A3B8",
  defaultMuscleColor: "#CBD5E1",
  bodyColor: "#E2E8F0",
  outlineColor: "#94A3B8",
  muscleStrokeColor: "#0F172A",
  muscleStrokeOpacity: 0.18,
  labelColor: "#475569",
});

export const DARK_PALETTE: MuscleMapPalette = Object.freeze({
  primaryColor: "#EF4444",
  secondaryColor: "#F97316",
  selectedColor: "#F87171",
  hoverColor: "#3B4A63",
  defaultMuscleColor: "#243044",
  bodyColor: "#151D2C",
  outlineColor: "#334155",
  muscleStrokeColor: "#020617",
  muscleStrokeOpacity: 0.5,
  labelColor: "#94A3B8",
});

export interface PaletteOverrides {
  readonly theme?: MuscleMapTheme;
  readonly primaryColor?: string;
  readonly secondaryColor?: string;
  readonly selectedColor?: string;
  readonly hoverColor?: string;
  readonly defaultMuscleColor?: string;
  readonly bodyColor?: string;
  readonly outlineColor?: string;
  readonly muscleStrokeColor?: string;
  readonly muscleStrokeOpacity?: number;
  readonly labelColor?: string;
}

export function resolvePalette(overrides: PaletteOverrides = {}): MuscleMapPalette {
  const base = overrides.theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  const primaryColor = overrides.primaryColor ?? base.primaryColor;
  return {
    primaryColor,
    secondaryColor: overrides.secondaryColor ?? base.secondaryColor,
    selectedColor: overrides.selectedColor ?? overrides.primaryColor ?? base.selectedColor,
    hoverColor: overrides.hoverColor ?? base.hoverColor,
    defaultMuscleColor: overrides.defaultMuscleColor ?? base.defaultMuscleColor,
    bodyColor: overrides.bodyColor ?? base.bodyColor,
    outlineColor: overrides.outlineColor ?? base.outlineColor,
    muscleStrokeColor: overrides.muscleStrokeColor ?? base.muscleStrokeColor,
    muscleStrokeOpacity: overrides.muscleStrokeOpacity ?? base.muscleStrokeOpacity,
    labelColor: overrides.labelColor ?? base.labelColor,
  };
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

/** Linearly blend two hex colors with `t` in `[0, 1]`. Falls back cleanly for non-hex CSS colors. */
export function blendHexColor(fromHex: string, toHexColor: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseHexRgb(fromHex);
  const b = parseHexRgb(toHexColor);
  if (!a || !b) {
    return clamped >= 0.5 ? toHexColor : fromHex;
  }
  return toHex(
    a[0] + (b[0] - a[0]) * clamped,
    a[1] + (b[1] - a[1]) * clamped,
    a[2] + (b[2] - a[2]) * clamped,
  );
}

export function normalizeMuscleSet(
  input?: readonly (MuscleGroup | string)[] | MuscleGroup | string,
): Set<MuscleGroup> {
  const set = new Set<MuscleGroup>();
  if (!input) return set;
  const list = typeof input === "string" ? [input] : input;
  for (const item of list) {
    const m = normalizeMuscle(item);
    if (m) set.add(m);
  }
  return set;
}

export function normalizeHighlightMap(
  input?: MuscleHighlightInput,
): Partial<Record<MuscleGroup, MuscleHighlightValue>> {
  const out: Partial<Record<MuscleGroup, MuscleHighlightValue>> = {};
  if (!input) return out;
  if (Array.isArray(input)) {
    for (const item of input) {
      const m = normalizeMuscle(item);
      if (m) out[m] = "primary";
    }
    return out;
  }
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    const m = normalizeMuscle(key);
    if (m) out[m] = value;
  }
  return out;
}

export type ResolvedMuscleState =
  | "selected"
  | "primary"
  | "secondary"
  | "custom"
  | "hover"
  | "disabled"
  | "idle";

export interface ResolvedMuscleVisual {
  readonly fill: string;
  readonly opacity: number;
  readonly state: ResolvedMuscleState;
}

export function resolveMuscleVisual(params: {
  readonly muscle: MuscleGroup;
  readonly selectedSet: ReadonlySet<MuscleGroup>;
  readonly disabledSet: ReadonlySet<MuscleGroup>;
  readonly highlightMap: Readonly<Partial<Record<MuscleGroup, MuscleHighlightValue>>>;
  readonly hoveredMuscle: MuscleGroup | null;
  readonly palette: MuscleMapPalette;
}): ResolvedMuscleVisual {
  const { muscle, selectedSet, disabledSet, highlightMap, hoveredMuscle, palette } = params;

  if (disabledSet.has(muscle)) {
    return { fill: palette.defaultMuscleColor, opacity: 0.42, state: "disabled" };
  }

  const isSelected = selectedSet.has(muscle);
  const isHovered = hoveredMuscle === muscle;
  const highlight = highlightMap[muscle];

  if (isSelected) {
    return {
      fill: palette.selectedColor,
      opacity: 1,
      state: "selected",
    };
  }

  if (highlight !== undefined) {
    if (highlight === "primary") {
      return { fill: palette.primaryColor, opacity: isHovered ? 0.92 : 1, state: "primary" };
    }
    if (highlight === "secondary") {
      return { fill: palette.secondaryColor, opacity: isHovered ? 0.92 : 1, state: "secondary" };
    }
    if (typeof highlight === "number") {
      const clamped = Math.max(0, Math.min(1, highlight));
      if (clamped <= 0) {
        return {
          fill: isHovered ? palette.hoverColor : palette.defaultMuscleColor,
          opacity: 1,
          state: isHovered ? "hover" : "idle",
        };
      }
      const fill = blendHexColor(palette.secondaryColor, palette.primaryColor, clamped);
      return {
        fill,
        opacity: isHovered ? 0.92 : 1,
        state: clamped >= 0.65 ? "primary" : "secondary",
      };
    }
    if (typeof highlight === "string") {
      return { fill: highlight, opacity: isHovered ? 0.92 : 1, state: "custom" };
    }
    if (typeof highlight === "object" && highlight !== null && "intensity" in highlight) {
      const clamped = Math.max(0, Math.min(1, highlight.intensity));
      const fill =
        highlight.level === "primary"
          ? blendHexColor(palette.secondaryColor, palette.primaryColor, Math.max(0.55, clamped))
          : blendHexColor(palette.defaultMuscleColor, palette.secondaryColor, Math.max(0.55, clamped));
      return {
        fill,
        opacity: isHovered ? 0.92 : 1,
        state: highlight.level,
      };
    }
  }

  if (isHovered) {
    return { fill: palette.hoverColor, opacity: 1, state: "hover" };
  }

  return { fill: palette.defaultMuscleColor, opacity: 1, state: "idle" };
}
