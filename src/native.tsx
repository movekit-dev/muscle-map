import { useCallback, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Svg, G, Path } from "react-native-svg";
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

export * from "./core.js";

export interface NativeMuscleMapProps {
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
  /** Fill color while pressing an idle muscle. */
  readonly hoverColor?: string;
  /** Fill color for unhighlighted muscles. */
  readonly defaultMuscleColor?: string;
  /** Fill color for the base body silhouette (head, hands, joints, feet). */
  readonly bodyColor?: string;
  /** Stroke color for the body outline and subtle anatomical lines. */
  readonly outlineColor?: string;
  /** Stroke color around individual muscle regions. */
  readonly muscleStrokeColor?: string;
  /** Width in dp of each body figure. Defaults to `160` when `view="both"`, `200` otherwise. */
  readonly width?: number;
  /** Height in dp of each body figure. Derived from width preserving 240:520 ratio when omitted. */
  readonly height?: number;
  /** Horizontal gap in dp between front and back figures when `view="both"`. Defaults to `16`. */
  readonly gap?: number;
  /** Enable tap interaction. Defaults to `true` when `onMuscleClick` or `onMusclePress` is provided. */
  readonly interactive?: boolean;
  /** Show "Front" / "Back" labels above each figure. Defaults to `false`. */
  readonly showLabels?: boolean;
  /** Custom front label when `showLabels` is true. */
  readonly frontLabel?: string;
  /** Custom back label when `showLabels` is true. */
  readonly backLabel?: string;
  /** Optional container style. */
  readonly style?: StyleProp<ViewStyle>;
  /** Optional style for the Front/Back text labels. */
  readonly labelStyle?: StyleProp<TextStyle>;
  /** Fired when a user taps a muscle (mirrors web `onMuscleClick` prop name). */
  readonly onMuscleClick?: (muscle: MuscleGroup, meta: MuscleMeta) => void;
  /** React Native alias for `onMuscleClick`. */
  readonly onMusclePress?: (muscle: MuscleGroup, meta: MuscleMeta) => void;
}

const ASPECT_RATIO = MUSCLE_MAP_HEIGHT / MUSCLE_MAP_WIDTH;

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
  gap = 16,
  interactive,
  showLabels = false,
  frontLabel = "Front",
  backLabel = "Back",
  style,
  labelStyle,
  onMuscleClick,
  onMusclePress,
}: NativeMuscleMapProps) {
  const [pressedMuscle, setPressedMuscle] = useState<MuscleGroup | null>(null);

  const pressHandler = onMusclePress ?? onMuscleClick;
  const isInteractive = interactive ?? Boolean(pressHandler);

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

  const figureWidth =
    width ?? (height !== undefined ? Math.round(height / ASPECT_RATIO) : view === "both" ? 160 : 200);
  const figureHeight = height ?? Math.round(figureWidth * ASPECT_RATIO);

  const sides: readonly BodySide[] = view === "both" ? ["front", "back"] : [view];

  const handlePress = useCallback(
    (muscle: MuscleGroup) => {
      if (!isInteractive || disabledSet.has(muscle)) return;
      pressHandler?.(muscle, MUSCLE_BY_NAME[muscle]);
    },
    [isInteractive, disabledSet, pressHandler],
  );

  return (
    <View style={[styles.row, { gap }, style]}>
      {sides.map((side) => {
        const silhouette = BODY_SILHOUETTES[side];
        const muscles = getMusclesForSide(side);
        const sideTitle = side === "front" ? frontLabel : backLabel;

        return (
          <View key={side} style={styles.figureColumn}>
            {showLabels ? (
              <Text style={[styles.label, { color: palette.labelColor }, labelStyle]}>
                {sideTitle}
              </Text>
            ) : null}

            <Svg
              width={figureWidth}
              height={figureHeight}
              viewBox={MUSCLE_MAP_VIEWBOX}
              accessible
              accessibilityLabel={`${sideTitle} anatomy muscle map`}
            >
              <G>
                <Path
                  d={silhouette.body}
                  fill={palette.bodyColor}
                  stroke={palette.outlineColor}
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
                {silhouette.ears.map((d, i) => (
                  <Path
                    key={`ear-${i}`}
                    d={d}
                    fill={palette.bodyColor}
                    stroke={palette.outlineColor}
                    strokeWidth={1.2}
                  />
                ))}
                <Path
                  d={silhouette.head}
                  fill={palette.bodyColor}
                  stroke={palette.outlineColor}
                  strokeWidth={1.4}
                />
                {silhouette.accents.map((d, i) => (
                  <Path
                    key={`accent-${i}`}
                    d={d}
                    fill="none"
                    stroke={palette.outlineColor}
                    strokeWidth={1.1}
                    strokeLinecap="round"
                    opacity={0.6}
                  />
                ))}
              </G>

              <G>
                {muscles.map((muscle) => {
                  const paths = MUSCLE_PATHS[side][muscle] ?? [];
                  const isDisabled = disabledSet.has(muscle);
                  const isSelected = selectedSet.has(muscle);
                  const visual = resolveMuscleVisual({
                    muscle,
                    selectedSet,
                    disabledSet,
                    highlightMap,
                    hoveredMuscle: pressedMuscle,
                    palette,
                  });

                  return (
                    <G
                      key={muscle}
                      accessible={isInteractive}
                      accessibilityRole={isInteractive ? "button" : undefined}
                      accessibilityLabel={muscle}
                      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                    >
                      {paths.map((d, idx) => (
                        <Path
                          key={idx}
                          d={d}
                          fill={visual.fill}
                          fillOpacity={visual.opacity}
                          stroke={palette.muscleStrokeColor}
                          strokeOpacity={palette.muscleStrokeOpacity}
                          strokeWidth={0.85}
                          strokeLinejoin="round"
                          onPress={
                            isInteractive && !isDisabled ? () => handlePress(muscle) : undefined
                          }
                          onPressIn={
                            isInteractive && !isDisabled
                              ? () => setPressedMuscle(muscle)
                              : undefined
                          }
                          onPressOut={
                            isInteractive
                              ? () => setPressedMuscle((prev) => (prev === muscle ? null : prev))
                              : undefined
                          }
                        />
                      ))}
                    </G>
                  );
                })}
              </G>
            </Svg>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
  },
  figureColumn: {
    alignItems: "center",
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
});

export default MuscleMap;
