/**
 * Canonical 16-muscle taxonomy aligned 1:1 with MoveKit's exercise catalog
 * (https://movekit.com/catalog.json).
 */

export const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Lower Back",
  "Trapezius",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Core",
  "Glutes",
  "Quadriceps",
  "Hamstrings",
  "Adductors",
  "Calves",
  "Tibialis",
  "Neck",
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const MUSCLE_SLUGS = [
  "chest",
  "back",
  "lower-back",
  "trapezius",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "core",
  "glutes",
  "quadriceps",
  "hamstrings",
  "adductors",
  "calves",
  "tibialis",
  "neck",
] as const;

export type MuscleSlug = (typeof MUSCLE_SLUGS)[number];

export type BodySide = "front" | "back";
export type MuscleView = BodySide | "both";
export type MuscleRegion = "upper" | "core" | "lower";

export interface MuscleMeta {
  readonly name: MuscleGroup;
  readonly slug: MuscleSlug;
  readonly label: string;
  readonly views: MuscleView;
  readonly region: MuscleRegion;
}

export const MUSCLES: readonly MuscleMeta[] = [
  { name: "Chest", slug: "chest", label: "Chest", views: "front", region: "upper" },
  { name: "Back", slug: "back", label: "Back", views: "back", region: "upper" },
  { name: "Lower Back", slug: "lower-back", label: "Lower Back", views: "back", region: "core" },
  { name: "Trapezius", slug: "trapezius", label: "Trapezius", views: "both", region: "upper" },
  { name: "Shoulders", slug: "shoulders", label: "Shoulders", views: "both", region: "upper" },
  { name: "Biceps", slug: "biceps", label: "Biceps", views: "front", region: "upper" },
  { name: "Triceps", slug: "triceps", label: "Triceps", views: "back", region: "upper" },
  { name: "Forearms", slug: "forearms", label: "Forearms", views: "both", region: "upper" },
  { name: "Core", slug: "core", label: "Core", views: "front", region: "core" },
  { name: "Glutes", slug: "glutes", label: "Glutes", views: "back", region: "lower" },
  { name: "Quadriceps", slug: "quadriceps", label: "Quadriceps", views: "front", region: "lower" },
  { name: "Hamstrings", slug: "hamstrings", label: "Hamstrings", views: "back", region: "lower" },
  { name: "Adductors", slug: "adductors", label: "Adductors", views: "front", region: "lower" },
  { name: "Calves", slug: "calves", label: "Calves", views: "both", region: "lower" },
  { name: "Tibialis", slug: "tibialis", label: "Tibialis", views: "front", region: "lower" },
  { name: "Neck", slug: "neck", label: "Neck", views: "both", region: "upper" },
] as const;

export const MUSCLE_BY_NAME: Readonly<Record<MuscleGroup, MuscleMeta>> = Object.freeze(
  Object.fromEntries(MUSCLES.map((m) => [m.name, m])) as Record<MuscleGroup, MuscleMeta>,
);

export const MUSCLE_BY_SLUG: Readonly<Record<MuscleSlug, MuscleMeta>> = Object.freeze(
  Object.fromEntries(MUSCLES.map((m) => [m.slug, m])) as Record<MuscleSlug, MuscleMeta>,
);

const ALIAS_LOOKUP: Readonly<Record<string, MuscleGroup>> = Object.freeze({
  chest: "Chest",
  pec: "Chest",
  pecs: "Chest",
  pectorals: "Chest",
  pectoralis: "Chest",

  back: "Back",
  lat: "Back",
  lats: "Back",
  latissimus: "Back",
  "upper back": "Back",
  "mid back": "Back",
  rhomboids: "Back",

  "lower back": "Lower Back",
  lowerback: "Lower Back",
  lumbar: "Lower Back",
  erectors: "Lower Back",
  "erector spinae": "Lower Back",

  trapezius: "Trapezius",
  trap: "Trapezius",
  traps: "Trapezius",

  shoulders: "Shoulders",
  shoulder: "Shoulders",
  delt: "Shoulders",
  delts: "Shoulders",
  deltoid: "Shoulders",
  deltoids: "Shoulders",

  biceps: "Biceps",
  bicep: "Biceps",
  "biceps brachii": "Biceps",

  triceps: "Triceps",
  tricep: "Triceps",
  "triceps brachii": "Triceps",

  forearms: "Forearms",
  forearm: "Forearms",
  brachioradialis: "Forearms",
  wrists: "Forearms",

  core: "Core",
  abs: "Core",
  abdominals: "Core",
  abdomen: "Core",
  obliques: "Core",
  "rectus abdominis": "Core",

  glutes: "Glutes",
  glute: "Glutes",
  gluteus: "Glutes",
  "gluteus maximus": "Glutes",
  hips: "Glutes",

  quadriceps: "Quadriceps",
  quad: "Quadriceps",
  quads: "Quadriceps",

  hamstrings: "Hamstrings",
  hamstring: "Hamstrings",
  hams: "Hamstrings",

  adductors: "Adductors",
  adductor: "Adductors",
  "inner thigh": "Adductors",
  "inner thighs": "Adductors",
  groin: "Adductors",

  calves: "Calves",
  calf: "Calves",
  gastrocnemius: "Calves",
  soleus: "Calves",

  tibialis: "Tibialis",
  "tibialis anterior": "Tibialis",
  shin: "Tibialis",
  shins: "Tibialis",

  neck: "Neck",
  cervical: "Neck",
});

/** Type guard for canonical MoveKit muscle group names. */
export function isMuscleGroup(value: string): value is MuscleGroup {
  return Object.prototype.hasOwnProperty.call(MUSCLE_BY_NAME, value);
}

/**
 * Normalize a canonical muscle name, slug, or common fitness alias
 * (such as "quads", "abs", "lats", "lower-back") to a canonical MoveKit `MuscleGroup`.
 */
export function normalizeMuscle(input: string): MuscleGroup | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (isMuscleGroup(trimmed)) return trimmed;
  const key = trimmed.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  return ALIAS_LOOKUP[key] ?? null;
}

/** Return true when the given muscle is rendered on `side` ("front" or "back"). */
export function isMuscleVisibleOnSide(muscle: MuscleGroup, side: BodySide): boolean {
  const views = MUSCLE_BY_NAME[muscle].views;
  return views === "both" || views === side;
}
