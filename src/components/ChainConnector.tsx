import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

/** A quiet hairline connector between chain steps. No nodes, no decoration. */
export function ChainConnector({
  active = false,
  dashed = false,
  height = 22,
  showArrow = false,
}: {
  active?: boolean;
  dashed?: boolean;
  height?: number;
  showArrow?: boolean;
}) {
  const { colors } = useTheme();
  const lineColor = active ? colors.strong : colors.borderStrong;

  return (
    <View style={[styles.wrap, { height }]} pointerEvents="none">
      <View
        style={[
          styles.line,
          showArrow && styles.arrowed,
          {
            borderLeftColor: lineColor,
            borderStyle: dashed ? 'dashed' : 'solid',
            opacity: active ? 0.9 : 0.75,
          },
        ]}
      />
    </View>
  );
}

export function ChainSpacer({ height = 22 }: { height?: number }) {
  return <View style={{ height }} />;
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    top: 0,
    bottom: 0,
    borderLeftWidth: 1.5,
  },
  arrowed: {
    marginLeft: -8,
  },
});
