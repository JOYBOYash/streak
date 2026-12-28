import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

export type IllustrationName =
  | 'empty-day'
  | 'empty-chain'
  | 'all-done'
  | 'offline'
  | 'empty-tasks'
  | 'focus-momentum'
  | 'first-step'
  | 'goal-flame'
  | 'reminders-bell';

/**
 * Minimal thin-line vector illustrations styled dynamically from the active
 * monochrome theme tokens so they look native in both light and dark modes.
 *
 * 100% offline and original vector paths — swap any case with a licensed SVG
 * (e.g. from pixels.market) whenever desired.
 */
export function Illustration({
  name,
  size = 132,
  inverted = false,
}: {
  name: IllustrationName;
  size?: number;
  inverted?: boolean;
}) {
  const { colors, scheme } = useTheme();

  // Dynamic theme-aware palette (strictly monochrome).
  const ink = inverted ? colors.onInk : colors.strong;
  const muted = inverted ? colors.onInk : colors.muted;
  const subtle = inverted
    ? 'rgba(128, 128, 128, 0.34)'
    : scheme === 'dark'
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(0, 0, 0, 0.1)';
  const surface = inverted
    ? scheme === 'dark'
      ? '#f0f0f0'
      : '#1c1c1c'
    : colors.node;
  const softFill = inverted
    ? 'rgba(128, 128, 128, 0.2)'
    : colors.tile;

  return (
    <View style={[styles.wrap, { width: size, height: size * 0.78 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 180 140">
        {name === 'empty-day' ? (
          <>
            {/* Ground shadow */}
            <Path
              d="M 28 118 H 152"
              stroke={subtle}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Floating background dots */}
            <Circle cx="34" cy="40" r="3" fill={subtle} />
            <Circle cx="146" cy="34" r="4" fill={softFill} stroke={subtle} strokeWidth="1.2" />
            <Path
              d="M 142 62 L 146 58 L 150 62 L 146 66 Z"
              fill={subtle}
            />
            {/* Desk calendar back card */}
            <Rect
              x="46"
              y="28"
              width="94"
              height="82"
              rx="14"
              fill={softFill}
              stroke={subtle}
              strokeWidth="1.5"
              transform="rotate(-4 93 69)"
            />
            {/* Main calendar body */}
            <Rect
              x="44"
              y="32"
              width="92"
              height="80"
              rx="14"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
            />
            {/* Top header bar */}
            <Path
              d="M 44 46 A 14 14 0 0 1 58 32 H 122 A 14 14 0 0 1 136 46 V 54 H 44 Z"
              fill={ink}
            />
            {/* Binding rings */}
            <Rect x="64" y="23" width="6" height="16" rx="3" fill={surface} stroke={ink} strokeWidth="2" />
            <Rect x="110" y="23" width="6" height="16" rx="3" fill={surface} stroke={ink} strokeWidth="2" />
            {/* Empty calm grid lines inside */}
            <Rect x="58" y="68" width="16" height="12" rx="3" fill={softFill} />
            <Rect x="82" y="68" width="16" height="12" rx="3" fill={softFill} />
            <Rect x="106" y="68" width="16" height="12" rx="3" fill={softFill} />
            <Rect x="58" y="88" width="16" height="12" rx="3" fill={softFill} />
            <Rect
              x="82"
              y="88"
              width="16"
              height="12"
              rx="3"
              fill="none"
              stroke={muted}
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <Rect x="106" y="88" width="16" height="12" rx="3" fill={softFill} />
            {/* Subtle sparkle near empty corner */}
            <Path
              d="M 32 76 V 84 M 28 80 H 36"
              stroke={muted}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity={0.7}
            />
          </>
        ) : null}

        {name === 'empty-chain' ? (
          <>
            <Path d="M 24 118 H 156" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="148" cy="36" r="3.5" fill={softFill} stroke={subtle} strokeWidth="1.2" />
            <Circle cx="30" cy="48" r="2.5" fill={subtle} />
            {/* Left solid interlocking puzzle block */}
            <Path
              d="M 26 48 H 72 A 8 8 0 0 1 80 56 V 62 A 7 7 0 1 1 80 76 V 82 A 8 8 0 0 1 72 90 H 26 A 8 8 0 0 1 18 82 V 56 A 8 8 0 0 1 26 48 Z"
              fill={ink}
            />
            <Rect x="30" y="62" width="28" height="5" rx="2.5" fill={surface} />
            <Rect x="30" y="72" width="18" height="4" rx="2" fill={surface} opacity={0.45} />
            {/* Dashed bridge arrow */}
            <Path
              d="M 94 69 H 104"
              stroke={muted}
              strokeWidth="2"
              strokeDasharray="3 4"
              strokeLinecap="round"
            />
            {/* Right empty dashed socket block */}
            <Path
              d="M 116 48 H 154 A 8 8 0 0 1 162 56 V 82 A 8 8 0 0 1 154 90 H 116 A 8 8 0 0 1 108 82 V 76 A 7 7 0 1 0 108 62 V 56 A 8 8 0 0 1 116 48 Z"
              fill={softFill}
              stroke={ink}
              strokeWidth="1.8"
              strokeDasharray="5 4"
            />
            <Path
              d="M 136 62 V 76 M 129 69 H 143"
              stroke={ink}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {name === 'all-done' ? (
          <>
            <Path d="M 32 118 H 148" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            {/* Radiating subtle lines */}
            <Path
              d="M 90 14 V 22 M 46 30 L 52 36 M 134 30 L 128 36 M 28 70 H 36 M 144 70 H 152"
              stroke={muted}
              strokeWidth="2"
              strokeLinecap="round"
              opacity={0.55}
            />
            {/* Main sheet */}
            <Rect
              x="50"
              y="32"
              width="80"
              height="80"
              rx="16"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
            />
            {/* Check circle */}
            <Circle cx="90" cy="64" r="18" fill={ink} />
            <Path
              d="M 81 64 L 87 70 L 99 57"
              stroke={surface}
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Rect x="68" y="92" width="44" height="5" rx="2.5" fill={softFill} />
            <Rect x="76" y="101" width="28" height="4" rx="2" fill={subtle} />
          </>
        ) : null}

        {name === 'offline' ? (
          <>
            <Path d="M 28 118 H 152" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="36" cy="40" r="3" fill={subtle} />
            <Circle cx="146" cy="46" r="4" fill={softFill} stroke={subtle} strokeWidth="1.2" />
            {/* Cloud outline */}
            <Path
              d="M 56 96 H 124 A 20 20 0 0 0 128 56.5 A 28 28 0 0 0 74 44 A 22 22 0 0 0 56 96 Z"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Small inner disconnected wave dots */}
            <Path
              d="M 76 74 A 18 18 0 0 1 104 74"
              stroke={softFill}
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
            <Circle cx="90" cy="84" r="3" fill={muted} />
            {/* Crisp diagonal slash */}
            <Line
              x1="56"
              y1="38"
              x2="124"
              y2="104"
              stroke={surface}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <Line
              x1="56"
              y1="38"
              x2="124"
              y2="104"
              stroke={ink}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {name === 'empty-tasks' ? (
          <>
            <Path d="M 28 118 H 152" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="142" cy="34" r="3.5" fill={softFill} stroke={subtle} strokeWidth="1.2" />
            {/* Open tray */}
            <Path
              d="M 38 66 L 52 38 H 128 L 142 66 V 100 A 10 10 0 0 1 132 110 H 48 A 10 10 0 0 1 38 100 Z"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Path
              d="M 38 68 H 68 A 22 22 0 0 0 112 68 H 142"
              fill={softFill}
              stroke={ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Rect x="74" y="92" width="32" height="5" rx="2.5" fill={subtle} />
            {/* Gentle floating spark */}
            <Path
              d="M 90 20 V 28 M 86 24 H 94"
              stroke={muted}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {name === 'focus-momentum' ? (
          <>
            {/* Quiet horizon ground line */}
            <Path d="M 32 120 H 148" stroke={subtle} strokeWidth="2" strokeLinecap="round" />

            {/* Soft calm backdrop halo behind the hourglass */}
            <Circle cx="90" cy="68" r="44" fill={softFill} />

            {/* Subtle minimal floating accents */}
            <Circle cx="42" cy="40" r="2.8" fill={subtle} />
            <Circle cx="138" cy="36" r="3.4" fill={surface} stroke={subtle} strokeWidth="1.4" />
            <Path d="M 140 86 V 94 M 136 90 H 144" stroke={muted} strokeWidth="1.8" strokeLinecap="round" opacity={0.55} />

            {/* Glass hourglass body */}
            <Path
              d="M 64 32 H 116 C 116 50, 102 60, 94 68 C 102 76, 116 86, 116 104 H 64 C 64 86, 78 76, 86 68 C 78 60, 64 50, 64 32 Z"
              fill={surface}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Top remaining sand (subtle calm pool) */}
            <Path
              d="M 73 46 H 107 C 105 55, 97 61, 90 66 C 83 61, 75 55, 73 46 Z"
              fill={softFill}
            />

            {/* Crisp center falling sand line */}
            <Line
              x1="90"
              y1="67"
              x2="90"
              y2="88"
              stroke={ink}
              strokeWidth="2"
              strokeDasharray="2 3"
              strokeLinecap="round"
            />

            {/* Bottom settled sand mound (solid bold ink) */}
            <Path
              d="M 70 103 C 74 91, 82 86, 90 86 C 98 86, 106 91, 110 103 Z"
              fill={ink}
            />

            {/* Sleek top and bottom caps */}
            <Rect x="56" y="25" width="68" height="8" rx="4" fill={ink} />
            <Rect x="56" y="103" width="68" height="8" rx="4" fill={ink} />
          </>
        ) : null}

        {name === 'first-step' ? (
          <>
            <Path d="M 28 118 H 152" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="36" cy="38" r="3" fill={subtle} />
            {/* Back offset card */}
            <Rect
              x="54"
              y="26"
              width="76"
              height="86"
              rx="14"
              fill={softFill}
              stroke={subtle}
              strokeWidth="1.4"
              transform="rotate(5 92 69)"
            />
            {/* Main clean note card */}
            <Rect
              x="46"
              y="28"
              width="78"
              height="86"
              rx="14"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
            />
            {/* Highlighted single first task row */}
            <Rect x="58" y="44" width="54" height="18" rx="6" fill={ink} />
            <Circle cx="67" cy="53" r="4" fill={surface} />
            <Rect x="76" y="51" width="28" height="4" rx="2" fill={surface} />
            {/* Quiet muted lower lines */}
            <Circle cx="67" cy="77" r="4" fill="none" stroke={subtle} strokeWidth="1.8" />
            <Rect x="76" y="75" width="30" height="4" rx="2" fill={softFill} />
            <Circle cx="67" cy="95" r="4" fill="none" stroke={subtle} strokeWidth="1.8" />
            <Rect x="76" y="93" width="22" height="4" rx="2" fill={softFill} />
            {/* Minimal pencil resting on the right */}
            <Path
              d="M 134 90 L 146 38 L 154 40 L 142 92 L 136 100 Z"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Path d="M 144 46 L 152 48" stroke={ink} strokeWidth="1.8" />
          </>
        ) : null}

        {name === 'goal-flame' ? (
          <>
            <Path d="M 32 118 H 148" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            {/* Soft halo rings */}
            <Circle cx="90" cy="64" r="42" fill={softFill} stroke={subtle} strokeWidth="1.2" />
            <Circle
              cx="90"
              cy="64"
              r="30"
              fill="none"
              stroke={subtle}
              strokeWidth="1.4"
              strokeDasharray="3 5"
            />
            {/* Minimal solid flame silhouette */}
            <Path
              d="M 90 26 C 95 40, 114 48, 114 70 C 114 85, 103 96, 90 96 C 77 96, 66 85, 66 70 C 66 59, 72 52, 77 48 C 76 55, 79 60, 82 60 C 81 47, 84 35, 90 26 Z"
              fill={ink}
            />
            <Path
              d="M 90 58 C 94 64, 99 68, 99 77 C 99 83, 95 88, 90 88 C 85 88, 81 83, 81 77 C 81 71, 85 65, 90 58 Z"
              fill={surface}
            />
            {/* Plinth base */}
            <Rect x="62" y="106" width="56" height="8" rx="4" fill={ink} opacity={0.18} />
            <Circle cx="42" cy="40" r="2.5" fill={muted} opacity={0.55} />
            <Circle cx="138" cy="36" r="3" fill={softFill} stroke={subtle} strokeWidth="1.2" />
          </>
        ) : null}

        {name === 'reminders-bell' ? (
          <>
            <Path d="M 30 118 H 150" stroke={subtle} strokeWidth="2" strokeLinecap="round" />
            {/* Soft chime arcs */}
            <Path
              d="M 46 52 A 28 28 0 0 0 46 86"
              fill="none"
              stroke={subtle}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Path
              d="M 36 44 A 40 40 0 0 0 36 94"
              fill="none"
              stroke={subtle}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={0.65}
            />
            <Path
              d="M 134 52 A 28 28 0 0 1 134 86"
              fill="none"
              stroke={subtle}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Path
              d="M 144 44 A 40 40 0 0 1 144 94"
              fill="none"
              stroke={subtle}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={0.65}
            />
            {/* Top ring */}
            <Circle cx="90" cy="30" r="5" fill="none" stroke={ink} strokeWidth="2" />
            {/* Bell dome */}
            <Path
              d="M 60 88 L 65 58 A 25 25 0 0 1 115 58 L 120 88 Z"
              fill={surface}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <Rect x="54" y="88" width="72" height="9" rx="4.5" fill={ink} />
            {/* Clapper */}
            <Path
              d="M 81 97 A 9 9 0 0 0 99 97"
              fill={surface}
              stroke={ink}
              strokeWidth="2"
            />
            {/* Notification dot */}
            <Circle cx="114" cy="42" r="8" fill={ink} stroke={surface} strokeWidth="2.5" />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
