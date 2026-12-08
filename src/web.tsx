"use client";

import { useCallback, useMemo, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  MUSCLE_BY_NAME,
  type BodySide,
  type MuscleGroup,
  type MuscleMeta,
  type MuscleView,
} from "./muscles.js";
import {
  BODY_SILHOUETTES,
  MUSCLE_MAP_HEIGHT,
  MUSCLE_MAP_VIEWBOX,
  MUSCLE_MAP_WIDTH,
  MUSCLE_PATHS,
  getMusclesForSide,
} from "./paths.js";
import {
  normalizeHighlightMap,
  normalizeMuscleSet,
  resolveMuscleVisual,
  resolvePalette,
  type MuscleHighlightInput,
  type MuscleMapTheme,
} from "./colors.js";

export interface MuscleMapProps {
  /** Which anatomical side(s) to render. Defaults to `"both"`. */
  readonly view?: MuscleView;
  /** Currently selected muscle(s). Accepts canonical names, slugs, or common aliases. */
  readonly selected?: readonly (MuscleGroup | string)[] | MuscleGroup | string;
  /**
   * Highlighted muscle(s) or intensity map.
   * Accepts an array of muscle names, a map of `"primary" | "secondary" | 0..1 | "#hex"`,
   * or the direct output of `getMuscleIntensityMap()`.
   */
  readonly highlighted?: MuscleHighlightInput;
  /** Muscles rendered dimmed and non-interactive. */
  readonly disabled?: readonly (MuscleGroup | string)[];
  /** Color preset. Explicit color props override preset values. Defaults to `"light"`. */
  readonly theme?: MuscleMapTheme;
  /** Fill color for primary highlights. */
  readonly primaryColor?: string;
  /** Fill color for secondary highlights. */
  readonly secondaryColor?: string;
  /** Fill color for selected muscles. Defaults to `primaryColor` when provided. */
  readonly selectedColor?: string;
  /** Fill color on hover for idle muscles. */
  readonly hoverColor?: string;
  /** Fill color for unhighlighted muscles. */
  readonly defaultMuscleColor?: string;
  /** Fill color for the base body silhouette (head, hands, joints, feet). */
  readonly bodyColor?: string;
  /** Stroke color for the body outline and subtle anatomical lines. */
  readonly outlineColor?: string;
  /** Stroke color around individual muscle regions. */
  readonly muscleStrokeColor?: string;
  /** Width of each figure SVG (number in px or CSS length). Defaults to `"100%"`. */
  readonly width?: number | string;
  /** Height of each figure SVG (number in px or CSS length). */
  readonly height?: number | string;
  /** Gap between front and back figures when `view="both"`. Defaults to `24`. */
  readonly gap?: number | string;
  /** Enable click/keyboard/hover interaction. Defaults to `true` when a handler is attached. */
  readonly interactive?: boolean;
  /** Show "Front" / "Back" labels and active muscle pill readout. Defaults to `false`. */
  readonly showLabels?: boolean;
  /** Render native SVG `<title>` tooltips on each muscle group. Defaults to `true`. */
  readonly showTooltips?: boolean;
  /** Custom label above the front figure when `showLabels` is true. */
  readonly frontLabel?: string;
  /** Custom label above the back figure when `showLabels` is true. */
  readonly backLabel?: string;
  /** Accessible label for the outer muscle map region. */
  readonly ariaLabel?: string;
  /** Optional class name for the outer container. */
  readonly className?: string;
  /** Optional inline styles for the outer container. */
  readonly style?: CSSProperties;
  /** Optional class name applied to each figure `<svg>`. */
  readonly svgClassName?: string;
  /** Fired when a user clicks or activates a muscle with Enter/Space. */
  readonly onMuscleClick?: (muscle: MuscleGroup, meta: MuscleMeta) => void;
  /** Fired when hover or keyboard focus enters or leaves a muscle. */
  readonly onMuscleHover?: (muscle: MuscleGroup | null, meta: MuscleMeta | null) => void;
}

const DEFAULT_TRANSITION = "fill 160ms ease, opacity 160ms ease, stroke 160ms ease";

export function MuscleMap({
  view = "both",
  selected,
  highlighted,
  disabled,
  theme = "light",
  primaryColor,
  secondaryColor,
  selectedColor,
  hoverColor,
  defaultMuscleColor,
  bodyColor,
  outlineColor,
  muscleStrokeColor,
  width,
  height,
  gap = 24,
  interactive,
  showLabels = false,
  showTooltips = true,
  frontLabel = "Front",
  backLabel = "Back",
  ariaLabel = "Interactive anatomical muscle map",
  className,
  style,
  svgClassName,
  onMuscleClick,
  onMuscleHover,
}: MuscleMapProps) {
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);
  const [focusedMuscle, setFocusedMuscle] = useState<MuscleGroup | null>(null);

  const isInteractive = interactive ?? Boolean(onMuscleClick || onMuscleHover);

  const palette = useMemo(
    () =>
      resolvePalette({
        theme,
        primaryColor,
        secondaryColor,
        selectedColor,
        hoverColor,
        defaultMuscleColor,
        bodyColor,
        outlineColor,
        muscleStrokeColor,
      }),
    [
      theme,
      primaryColor,
      secondaryColor,
      selectedColor,
      hoverColor,
      defaultMuscleColor,
      bodyColor,
      outlineColor,
      muscleStrokeColor,
    ],
  );

  const selectedSet = useMemo(() => normalizeMuscleSet(selected), [selected]);
  const disabledSet = useMemo(() => normalizeMuscleSet(disabled), [disabled]);
  const highlightMap = useMemo(() => normalizeHighlightMap(highlighted), [highlighted]);

  const sides: readonly BodySide[] = view === "both" ? ["front", "back"] : [view];

  const handleEnter = useCallback(
    (muscle: MuscleGroup) => {
      if (!isInteractive || disabledSet.has(muscle)) return;
      setHoveredMuscle(muscle);
      onMuscleHover?.(muscle, MUSCLE_BY_NAME[muscle]);
    },
    [isInteractive, disabledSet, onMuscleHover],
  );

  const handleLeave = useCallback(
    (muscle: MuscleGroup) => {
      if (!isInteractive) return;
      setHoveredMuscle((prev) => (prev === muscle ? null : prev));
      onMuscleHover?.(null, null);
    },
    [isInteractive, onMuscleHover],
  );

  const handleActivate = useCallback(
    (muscle: MuscleGroup) => {
      if (!isInteractive || disabledSet.has(muscle)) return;
      onMuscleClick?.(muscle, MUSCLE_BY_NAME[muscle]);
    },
    [isInteractive, disabledSet, onMuscleClick],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>, muscle: MuscleGroup) => {
      if (!isInteractive || disabledSet.has(muscle)) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onMuscleClick?.(muscle, MUSCLE_BY_NAME[muscle]);
      }
    },
    [isInteractive, disabledSet, onMuscleClick],
  );

  const activeMuscle = hoveredMuscle ?? focusedMuscle;

  const containerStyle: CSSProperties = {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    gap: showLabels ? 10 : 0,
    width: width !== undefined && view !== "both" ? width : undefined,
    ...style,
  };

  const figuresRowStyle: CSSProperties = {
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap,
    width: "100%",
  };

  const svgBaseStyle: CSSProperties = {
    display: "block",
    width: width ?? (view === "both" ? "100%" : "100%"),
    height: height ?? "auto",
    maxWidth: width === undefined ? MUSCLE_MAP_WIDTH : undefined,
    aspectRatio: `${MUSCLE_MAP_WIDTH} / ${MUSCLE_MAP_HEIGHT}`,
    userSelect: "none",
    overflow: "visible",
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-movekit-muscle-map=""
      data-theme={theme}
      data-view={view}
      className={className}
      style={containerStyle}
    >
      <div style={figuresRowStyle}>
        {sides.map((side) => {
          const silhouette = BODY_SILHOUETTES[side];
          const muscles = getMusclesForSide(side);
          const sideTitle = side === "front" ? frontLabel : backLabel;

          return (
            <div
              key={side}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                flex: view === "both" ? "1 1 0" : undefined,
                minWidth: 0,
              }}
            >
              {showLabels ? (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: palette.labelColor,
                    marginBottom: 6,
                  }}
                >
                  {sideTitle}
                </span>
              ) : null}

              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox={MUSCLE_MAP_VIEWBOX}
                role="img"
                aria-label={`${sideTitle} anatomy view`}
                className={svgClassName}
                style={svgBaseStyle}
              >
                <g data-layer="silhouette" pointerEvents="none">
                  <path
                    d={silhouette.body}
                    fill={palette.bodyColor}
                    stroke={palette.outlineColor}
                    strokeWidth={1.4}
                    strokeLinejoin="round"
                  />
                  {silhouette.ears.map((d, i) => (
                    <path
                      key={`ear-${i}`}
                      d={d}
                      fill={palette.bodyColor}
                      stroke={palette.outlineColor}
                      strokeWidth={1.2}
                    />
                  ))}
                  <path
                    d={silhouette.head}
                    fill={palette.bodyColor}
                    stroke={palette.outlineColor}
                    strokeWidth={1.4}
                  />
                  {silhouette.accents.map((d, i) => (
                    <path
                      key={`accent-${i}`}
                      d={d}
                      fill="none"
                      stroke={palette.outlineColor}
                      strokeWidth={1.1}
                      strokeLinecap="round"
                      opacity={0.6}
                    />
                  ))}
                </g>

                <g data-layer="muscles">
                  {muscles.map((muscle) => {
                    const meta = MUSCLE_BY_NAME[muscle];
                    const paths = MUSCLE_PATHS[side][muscle] ?? [];
                    const isDisabled = disabledSet.has(muscle);
                    const isSelected = selectedSet.has(muscle);
                    const isFocused = focusedMuscle === muscle;
                    const visual = resolveMuscleVisual({
                      muscle,
                      selectedSet,
                      disabledSet,
                      highlightMap,
                      hoveredMuscle: activeMuscle,
                      palette,
                    });

                    return (
                      <g
                        key={muscle}
                        data-muscle={muscle}
                        data-slug={meta.slug}
                        data-state={visual.state}
                        role={isInteractive ? "button" : undefined}
                        tabIndex={isInteractive && !isDisabled ? 0 : undefined}
                        aria-label={muscle}
                        aria-pressed={isInteractive ? isSelected : undefined}
                        aria-disabled={isDisabled || undefined}
                        style={{
                          cursor: isInteractive && !isDisabled ? "pointer" : "default",
                          outline: "none",
                        }}
                        onClick={isInteractive ? () => handleActivate(muscle) : undefined}
                        onKeyDown={
                          isInteractive ? (e) => handleKeyDown(e, muscle) : undefined
                        }
                        onMouseEnter={isInteractive ? () => handleEnter(muscle) : undefined}
                        onMouseLeave={isInteractive ? () => handleLeave(muscle) : undefined}
                        onFocus={
                          isInteractive && !isDisabled
                            ? () => {
                                setFocusedMuscle(muscle);
                                onMuscleHover?.(muscle, meta);
                              }
                            : undefined
                        }
                        onBlur={
                          isInteractive
                            ? () => {
                                setFocusedMuscle((prev) => (prev === muscle ? null : prev));
                                onMuscleHover?.(null, null);
                              }
                            : undefined
                        }
                      >
                        {showTooltips ? <title>{meta.label}</title> : null}
                        {paths.map((d, idx) => (
                          <path
                            key={idx}
                            d={d}
                            fill={visual.fill}
                            fillOpacity={visual.opacity}
                            stroke={isFocused ? palette.primaryColor : palette.muscleStrokeColor}
                            strokeOpacity={isFocused ? 0.95 : palette.muscleStrokeOpacity}
                            strokeWidth={isFocused ? 1.6 : 0.85}
                            strokeLinejoin="round"
                            style={{ transition: DEFAULT_TRANSITION }}
                          />
                        ))}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          );
        })}
      </div>

      {showLabels && isInteractive ? (
        <div
          aria-live="polite"
          style={{
            minHeight: 22,
            fontSize: 12,
            fontWeight: 500,
            color: palette.labelColor,
          }}
        >
          {activeMuscle ? activeMuscle : "Select a muscle"}
        </div>
      ) : null}
    </div>
  );
}

export default MuscleMap;
