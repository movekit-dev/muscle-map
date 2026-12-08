"use client";

import * as React from "react";
import {
  MuscleMap as BaseMuscleMap,
  MUSCLES,
  normalizeMuscle,
  type MuscleGroup,
  type MuscleMapProps as BaseMuscleMapProps,
  type MuscleMeta,
  type MuscleView,
} from "@movekit-dev/muscle-map";

function joinClasses(...parts: Array<string | undefined | false | null>): string {
  return parts.filter(Boolean).join(" ");
}

export interface ShadcnMuscleMapProps
  extends Omit<BaseMuscleMapProps, "view" | "selected" | "onMuscleClick"> {
  /** Initial or controlled view mode ("front" | "back" | "both"). Defaults to "both". */
  view?: MuscleView;
  /** Controlled selected muscles. */
  selected?: readonly MuscleGroup[];
  /** Uncontrolled initial selected muscles. */
  defaultSelected?: readonly MuscleGroup[];
  /** Allow toggling multiple muscles at once. Defaults to true. */
  multiple?: boolean;
  /** Show Front / Back / Both switcher buttons. Defaults to true. */
  showViewToggle?: boolean;
  /** Show interactive muscle selection badges below the diagram. Defaults to true. */
  showMuscleList?: boolean;
  /** Fired whenever the selected muscles array changes. */
  onSelectionChange?: (selected: MuscleGroup[]) => void;
  /** Fired whenever an individual muscle is clicked. */
  onMuscleClick?: (muscle: MuscleGroup, meta: MuscleMeta) => void;
}

const VIEW_OPTIONS: readonly { readonly value: MuscleView; readonly label: string }[] = [
  { value: "both", label: "Both" },
  { value: "front", label: "Front" },
  { value: "back", label: "Back" },
];

export function MuscleMap({
  view: controlledView,
  selected: controlledSelected,
  defaultSelected = [],
  multiple = true,
  showViewToggle = true,
  showMuscleList = true,
  showLabels = true,
  className,
  onSelectionChange,
  onMuscleClick,
  ...props
}: ShadcnMuscleMapProps) {
  const [internalView, setInternalView] = React.useState<MuscleView>(controlledView ?? "both");
  const [internalSelected, setInternalSelected] = React.useState<MuscleGroup[]>(() =>
    defaultSelected
      .map((m) => normalizeMuscle(m))
      .filter((m): m is MuscleGroup => m !== null),
  );
  const [hovered, setHovered] = React.useState<MuscleGroup | null>(null);

  const activeView = controlledView ?? internalView;
  const activeSelected = controlledSelected ?? internalSelected;

  const toggleMuscle = React.useCallback(
    (muscle: MuscleGroup, meta: MuscleMeta) => {
      onMuscleClick?.(muscle, meta);
      const exists = activeSelected.includes(muscle);
      let next: MuscleGroup[];
      if (exists) {
        next = activeSelected.filter((item) => item !== muscle);
      } else if (multiple) {
        next = [...activeSelected, muscle];
      } else {
        next = [muscle];
      }
      if (controlledSelected === undefined) {
        setInternalSelected(next);
      }
      onSelectionChange?.(next);
    },
    [activeSelected, controlledSelected, multiple, onMuscleClick, onSelectionChange],
  );

  const handleClear = React.useCallback(() => {
    if (controlledSelected === undefined) {
      setInternalSelected([]);
    }
    onSelectionChange?.([]);
  }, [controlledSelected, onSelectionChange]);

  return (
    <div
      className={joinClasses(
        "flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-sm",
        className,
      )}
    >
      {showViewToggle ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border bg-muted/50 p-0.5">
            {VIEW_OPTIONS.map((option) => {
              const isActive = activeView === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setInternalView(option.value)}
                  className={joinClasses(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{hovered ?? (activeSelected.length > 0 ? `${activeSelected.length} selected` : "Click a muscle")}</span>
            {activeSelected.length > 0 ? (
              <button
                type="button"
                onClick={handleClear}
                className="rounded px-1.5 py-0.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex justify-center py-1">
        <BaseMuscleMap
          {...props}
          view={activeView}
          selected={activeSelected}
          showLabels={showLabels}
          onMuscleClick={toggleMuscle}
          onMuscleHover={(muscle, meta) => {
            setHovered(muscle);
            props.onMuscleHover?.(muscle, meta);
          }}
        />
      </div>

      {showMuscleList ? (
        <div className="flex flex-wrap gap-1.5 border-t pt-3">
          {MUSCLES.map((meta) => {
            const isSelected = activeSelected.includes(meta.name);
            return (
              <button
                key={meta.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleMuscle(meta.name, meta)}
                className={joinClasses(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-destructive bg-destructive text-destructive-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                )}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default MuscleMap;
