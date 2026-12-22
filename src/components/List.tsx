import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

/** iOS-style inset grouped list. */
export function ListGroup({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.group, title ? styles.titled : null, style]}>
      {title ? (
        <AppText variant="eyebrow" tone="faint" style={styles.groupTitle}>
          {title.toUpperCase()}
        </AppText>
      ) : null}
      <View
        style={[
          styles.card,
          squircle(radii.card),
          { backgroundColor: colors.node, borderColor: colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export function ListRow({
  icon,
  label,
  detail,
  value,
  right,
  onPress,
  last = false,
  showChevron = false,
  accessibilityLabel,
  disabled = false,
}: {
  icon?: IconName;
  label: string;
  detail?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  showChevron?: boolean;
  accessibilityLabel?: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();

  const content = (
    <>
      {icon ? (
        <View style={styles.icon}>
          <Icon name={icon} size={18} color={colors.muted} strokeWidth={1.8} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText
          variant="body"
          tone={disabled ? 'faint' : 'strong'}
          numberOfLines={detail ? 1 : 2}
        >
          {label}
        </AppText>
        {detail ? (
          <AppText variant="base" tone="faint" numberOfLines={2}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="body" tone="faint" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {right}
      {showChevron && onPress ? (
        <Icon name="chevronRight" size={16} color={colors.faint} strokeWidth={2} />
      ) : null}
    </>
  );

  const rowStyle = [
    styles.row,
    !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  ];

  if (!onPress) {
    return (
      <View style={[rowStyle, disabled && styles.disabled]}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[rowStyle, disabled && styles.disabled]}
      pressedStyle={{ backgroundColor: colors.tile }}
      scaleTo={0.995}
    >
      {content}
    </PressableScale>
  );
}

export function ListSeparator({ inset = 16 }: { inset?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginLeft: inset,
      }}
    />
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 7,
  },
  titled: {
    marginTop: 24,
  },
  groupTitle: {
    paddingHorizontal: 16,
    letterSpacing: 0.8,
    fontSize: 11,
  },
  card: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  disabled: {
    opacity: 0.45,
  },
  icon: {
    width: 22,
    alignItems: 'center',
  },
  text: {
    flex: 1,
    gap: 1,
  },
  value: {
    maxWidth: 120,
  },
});
