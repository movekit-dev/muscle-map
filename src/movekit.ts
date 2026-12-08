import {
  MUSCLE_GROUPS,
  normalizeMuscle,
  type MuscleGroup,
} from "./muscles.js";

/** Public CC BY 4.0 MoveKit exercise catalog URL (697 exercises, no API key required). */
export const MOVEKIT_CATALOG_URL = "https://movekit.com/catalog.json" as const;

/** Minimal exercise shape compatible with MoveKit's catalog, SDK, and exercise-database JSON. */
export interface MoveKitExerciseLike {
  readonly id?: string;
  readonly slug?: string;
  readonly name?: string;
  readonly primaryMuscles?: readonly string[];
  readonly secondaryMuscles?: readonly string[];
  readonly sets?: number;
}

export type MuscleRoleFilter = "primary" | "secondary" | "any";
export type MuscleMatchMode = "any" | "all";
export type MuscleHighlightLevel = "primary" | "secondary";

export interface FilterExercisesOptions {
  /** Which exercise muscle arrays to inspect. Defaults to `"primary"`. */
  readonly role?: MuscleRoleFilter;
  /** Whether an exercise must match `"any"` or `"all"` selected muscles. Defaults to `"any"`. */
  readonly match?: MuscleMatchMode;
}

export interface MuscleIntensityEntry {
  readonly muscle: MuscleGroup;
  /** Weighted raw score summed across workout exercises. */
  readonly score: number;
  /** Normalized intensity in `[0, 1]` relative to the highest-scoring muscle in the workout. */
  readonly intensity: number;
  /** Number of exercises hitting this muscle as a primary target. */
  readonly primaryCount: number;
  /** Number of exercises hitting this muscle as a secondary target. */
  readonly secondaryCount: number;
  /** Dominant role (`"primary"` if any primary hit, otherwise `"secondary"`). */
  readonly level: MuscleHighlightLevel;
}

export interface MuscleIntensityOptions {
  /** Weight per primary muscle hit. Defaults to `1`. */
  readonly primaryWeight?: number;
  /** Weight per secondary muscle hit. Defaults to `0.45`. */
  readonly secondaryWeight?: number;
  /** When true, multiplies each exercise's contribution by `exercise.sets` (default 1). */
  readonly weightBySets?: boolean;
  /** Custom multiplier per exercise (overrides `weightBySets` when provided). */
  readonly exerciseWeight?: (exercise: MoveKitExerciseLike) => number;
}

function collectExerciseMuscles(
  exercise: MoveKitExerciseLike,
  role: MuscleRoleFilter,
): Set<MuscleGroup> {
  const found = new Set<MuscleGroup>();
  if (role === "primary" || role === "any") {
    for (const raw of exercise.primaryMuscles ?? []) {
      const m = normalizeMuscle(raw);
      if (m) found.add(m);
    }
  }
  if (role === "secondary" || role === "any") {
    for (const raw of exercise.secondaryMuscles ?? []) {
      const m = normalizeMuscle(raw);
      if (m) found.add(m);
    }
  }
  return found;
}

/**
 * Filter a MoveKit exercise list by one or more selected muscles.
 * Accepts canonical names ("Lower Back"), slugs ("lower-back"), or common aliases ("quads").
 * Returns all exercises when `selectedMuscles` is empty.
 */
export function filterExercisesByMuscle<T extends MoveKitExerciseLike>(
  exercises: readonly T[],
  selectedMuscles: readonly (MuscleGroup | string)[],
  options: FilterExercisesOptions = {},
): T[] {
  const normalized = selectedMuscles
    .map((m) => normalizeMuscle(m))
    .filter((m): m is MuscleGroup => m !== null);

  if (normalized.length === 0) {
    return [...exercises];
  }

  const role = options.role ?? "primary";
  const match = options.match ?? "any";

  return exercises.filter((exercise) => {
    const targets = collectExerciseMuscles(exercise, role);
    if (match === "all") {
      return normalized.every((m) => targets.has(m));
    }
    return normalized.some((m) => targets.has(m));
  });
}

/**
 * Compute per-muscle volume scores and normalized `[0, 1]` intensities
 * for a workout made of MoveKit exercises.
 */
export function getMuscleIntensityMap(
  workoutExercises: readonly MoveKitExerciseLike[],
  options: MuscleIntensityOptions = {},
): Partial<Record<MuscleGroup, MuscleIntensityEntry>> {
  const primaryWeight = options.primaryWeight ?? 1;
  const secondaryWeight = options.secondaryWeight ?? 0.45;

  const totals = new Map<
    MuscleGroup,
    { score: number; primaryCount: number; secondaryCount: number }
  >();

  for (const exercise of workoutExercises) {
    const mult = options.exerciseWeight
      ? Math.max(0, options.exerciseWeight(exercise))
      : options.weightBySets && typeof exercise.sets === "number" && exercise.sets > 0
        ? exercise.sets
        : 1;

    if (mult === 0) continue;

    const seenPrimary = new Set<MuscleGroup>();
    for (const raw of exercise.primaryMuscles ?? []) {
      const m = normalizeMuscle(raw);
      if (!m || seenPrimary.has(m)) continue;
      seenPrimary.add(m);
      const cur = totals.get(m) ?? { score: 0, primaryCount: 0, secondaryCount: 0 };
      cur.score += primaryWeight * mult;
      cur.primaryCount += 1;
      totals.set(m, cur);
    }

    const seenSecondary = new Set<MuscleGroup>();
    for (const raw of exercise.secondaryMuscles ?? []) {
      const m = normalizeMuscle(raw);
      if (!m || seenPrimary.has(m) || seenSecondary.has(m)) continue;
      seenSecondary.add(m);
      const cur = totals.get(m) ?? { score: 0, primaryCount: 0, secondaryCount: 0 };
      cur.score += secondaryWeight * mult;
      cur.secondaryCount += 1;
      totals.set(m, cur);
    }
  }

  let maxScore = 0;
  for (const entry of totals.values()) {
    if (entry.score > maxScore) maxScore = entry.score;
  }

  const result: Partial<Record<MuscleGroup, MuscleIntensityEntry>> = {};
  for (const [muscle, entry] of totals.entries()) {
    const roundedScore = Math.round(entry.score * 1000) / 1000;
    const intensity =
      maxScore > 0 ? Math.round((entry.score / maxScore) * 1000) / 1000 : 0;
    result[muscle] = {
      muscle,
      score: roundedScore,
      intensity,
      primaryCount: entry.primaryCount,
      secondaryCount: entry.secondaryCount,
      level: entry.primaryCount > 0 ? "primary" : "secondary",
    };
  }
  return result;
}

/**
 * Convert a single MoveKit exercise into a highlight map ready for `<MuscleMap highlighted={...} />`.
 */
export function getExerciseHighlights(
  exercise: MoveKitExerciseLike,
): Partial<Record<MuscleGroup, MuscleHighlightLevel>> {
  const map: Partial<Record<MuscleGroup, MuscleHighlightLevel>> = {};
  for (const raw of exercise.secondaryMuscles ?? []) {
    const m = normalizeMuscle(raw);
    if (m) map[m] = "secondary";
  }
  for (const raw of exercise.primaryMuscles ?? []) {
    const m = normalizeMuscle(raw);
    if (m) map[m] = "primary";
  }
  return map;
}

/**
 * Group a list of MoveKit exercises into buckets keyed by all 16 canonical muscles.
 */
export function groupExercisesByMuscle<T extends MoveKitExerciseLike>(
  exercises: readonly T[],
  options: { readonly role?: MuscleRoleFilter } = {},
): Record<MuscleGroup, T[]> {
  const role = options.role ?? "primary";
  const buckets = Object.fromEntries(
    MUSCLE_GROUPS.map((m) => [m, [] as T[]]),
  ) as Record<MuscleGroup, T[]>;

  for (const exercise of exercises) {
    const targets = collectExerciseMuscles(exercise, role);
    for (const m of targets) {
      buckets[m].push(exercise);
    }
  }
  return buckets;
}
