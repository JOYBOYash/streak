import type { ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type GestureResponderHandlers,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { Icon } from './Icon';

/**
 * Interlocking monochrome Lego / puzzle block.
 * Blocks snap vertically: top socket receives the previous block's bottom stud.
 */
export function ChainBlock({
  children,
  hasTopSocket = false,
  hasBottomStud = true,
  inverted = false,
  done = false,
  dragging = false,
  selected = false,
  dashed = false,
  variant = 'task',
  dragHandlers,
  style,
}: {
  children: ReactNode;
  hasTopSocket?: boolean;
  hasBottomStud?: boolean;
  inverted?: boolean;
  done?: boolean;
  dragging?: boolean;
  selected?: boolean;
  dashed?: boolean;
  variant?: 'task' | 'condition' | 'break';
  dragHandlers?: GestureResponderHandlers;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, scheme } = useTheme();

  const surface = dashed
    ? colors.panel
    : inverted
      ? colors.ink
      : done
        ? colors.panel
        : variant === 'condition'
          ? colors.panel
          : variant === 'break'
            ? colors.tile
            : colors.node;

  const border = dashed
    ? colors.borderStrong
    : inverted
      ? colors.ink
      : dragging || selected
        ? colors.strong
        : done
          ? colors.border
          : variant === 'condition'
            ? colors.strong
            : colors.borderStrong;

  const emphasisBorder = dragging || selected;
  const strokeWidth = emphasisBorder ? 2.5 : 1.5;

  const studFill = inverted
    ? colors.ink
    : done
      ? colors.tile
      : variant === 'break'
        ? colors.tile
        : variant === 'condition'
          ? colors.panel
          : colors.node;
  const studBorder = inverted
    ? colors.ink
    : emphasisBorder || variant === 'condition'
      ? colors.strong
      : colors.borderStrong;
  const socketFill = colors.bg;
  const socketBorder = inverted
    ? colors.ink
    : done
      ? colors.border
      : emphasisBorder || variant === 'condition'
        ? colors.strong
        : colors.borderStrong;

  return (
    <View
      style={[
        styles.outer,
        dragging && styles.draggingOuter,
        hasBottomStud && styles.withStud,
        style,
      ]}
    >
      {/* Top Lego/puzzle twin socket notches */}
      {hasTopSocket ? (
        <View pointerEvents="none" style={styles.socketRow}>
          <View
            style={[
              styles.socket,
              {
                backgroundColor: socketFill,
                borderColor: socketBorder,
                borderLeftWidth: strokeWidth,
                borderRightWidth: strokeWidth,
                borderBottomWidth: strokeWidth,
              },
            ]}
          />
          <View
            style={[
              styles.socket,
              {
                backgroundColor: socketFill,
                borderColor: socketBorder,
                borderLeftWidth: strokeWidth,
                borderRightWidth: strokeWidth,
                borderBottomWidth: strokeWidth,
              },
            ]}
          />
        </View>
      ) : null}

      {/* Block body */}
      <View
        style={[
          styles.body,
          squircle(radii.card - 4),
          dashed ? styles.dashed : depthStyle(scheme, dragging ? 'float' : inverted ? 'hero' : 'card'),
          {
            backgroundColor: surface,
            borderColor: border,
            borderWidth: strokeWidth,
          },
        ]}
      >
        {dragHandlers ? (
          <View
            {...dragHandlers}
            accessibilityLabel="Drag block to reorder"
            style={[
              styles.dragHandle,
              Platform.OS === 'web'
                ? ({ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none' } as unknown as ViewStyle)
                : null,
            ]}
          >
            <Icon
              name="grip"
              size={18}
              color={inverted ? colors.onInk : colors.faint}
              strokeWidth={2}
            />
          </View>
        ) : null}

        <View style={styles.content}>{children}</View>
      </View>

      {/* Bottom interlocking twin Lego/puzzle studs */}
      {hasBottomStud ? (
        <View pointerEvents="none" style={styles.studRow}>
          <View
            style={[
              styles.stud,
              {
                backgroundColor: studFill,
                borderColor: studBorder,
                borderLeftWidth: strokeWidth,
                borderRightWidth: strokeWidth,
                borderBottomWidth: strokeWidth,
              },
            ]}
          />
          <View
            style={[
              styles.stud,
              {
                backgroundColor: studFill,
                borderColor: studBorder,
                borderLeftWidth: strokeWidth,
                borderRightWidth: strokeWidth,
                borderBottomWidth: strokeWidth,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

const STUD_WIDTH = 28;
const STUD_HEIGHT = 10;

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  withStud: {
    marginBottom: STUD_HEIGHT - 1,
  },
  draggingOuter: {
    zIndex: 50,
    elevation: 16,
  },
  socketRow: {
    position: 'absolute',
    top: -1,
    left: 34,
    flexDirection: 'row',
    gap: 20,
    zIndex: 4,
  },
  socket: {
    width: STUD_WIDTH + 2,
    height: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderTopWidth: 0,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 68,
    overflow: 'hidden',
  },
  dashed: {
    borderStyle: 'dashed',
  },
  dragHandle: {
    width: 36,
    minHeight: 48,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginRight: 4,
  },
  content: {
    flex: 1,
  },
  studRow: {
    position: 'absolute',
    bottom: -(STUD_HEIGHT - 1),
    left: 35,
    flexDirection: 'row',
    gap: 22,
    zIndex: 5,
  },
  stud: {
    width: STUD_WIDTH,
    height: STUD_HEIGHT,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderTopWidth: 0,
  },
});
