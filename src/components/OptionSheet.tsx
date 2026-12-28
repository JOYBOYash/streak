import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import { useHaptics } from '@/lib/haptics';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { fonts, radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';

export type DropdownOption<T extends string | number> = {
  value: T;
  label: string;
  detail?: string;
};

const NO_OUTLINE = (
  Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : null
) as unknown as TextStyle | null;

/**
 * Clean monochrome dropdown picker sheet used for every variable inside
 * conditional rule blocks, with optional custom numeric minutes input.
 */
export function OptionSheet<T extends string | number>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  customMinutes,
}: {
  visible: boolean;
  title: string;
  options: DropdownOption<T>[];
  value: T;
  onSelect: (value: T) => void;
  onClose: () => void;
  customMinutes?: {
    min?: number;
    max?: number;
    onApply: (minutes: number) => void;
  };
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [customText, setCustomText] = useState(
    typeof value === 'number' ? String(value) : '',
  );
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible && typeof value === 'number') {
      setCustomText(String(value));
    }
  }

  function applyCustom() {
    if (!customMinutes) return;
    const min = customMinutes.min ?? 1;
    const max = customMinutes.max ?? 120;
    const parsed = Math.round(Number(customText));
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) return;
    haptics.select();
    customMinutes.onApply(parsed);
    onClose();
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} scroll>
      <View style={styles.list}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <PressableScale
              key={String(opt.value)}
              onPress={() => {
                haptics.select();
                onSelect(opt.value);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={opt.label}
              scaleTo={0.98}
              style={[
                styles.row,
                squircle(radii.row),
                {
                  backgroundColor: selected ? colors.ink : colors.panel,
                  borderColor: selected ? colors.ink : colors.border,
                },
              ]}
            >
              <View style={styles.copy}>
                <AppText
                  variant="cardTitle"
                  tone={selected ? 'onInk' : 'strong'}
                >
                  {opt.label}
                </AppText>
                {opt.detail ? (
                  <AppText
                    variant="base"
                    tone={selected ? 'onInk' : 'muted'}
                    style={selected ? styles.dimOnInk : undefined}
                  >
                    {opt.detail}
                  </AppText>
                ) : null}
              </View>
              {selected ? (
                <Icon name="check" size={16} color={colors.onInk} strokeWidth={2.5} />
              ) : null}
            </PressableScale>
          );
        })}

        {customMinutes ? (
          <View
            style={[
              styles.customBox,
              squircle(radii.row),
              { backgroundColor: colors.panel, borderColor: colors.borderStrong },
            ]}
          >
            <AppText variant="baseStrong" tone="strong" style={styles.customLabel}>
              Custom minutes
            </AppText>
            <TextInput
              value={customText}
              onChangeText={(raw) => setCustomText(raw.replace(/[^0-9]/g, '').slice(0, 3))}
              keyboardType="number-pad"
              maxLength={3}
              returnKeyType="done"
              onSubmitEditing={applyCustom}
              placeholder={`${customMinutes.min ?? 1}–${customMinutes.max ?? 120}`}
              placeholderTextColor={colors.faint}
              selectionColor={colors.strong}
              accessibilityLabel="Custom minutes"
              style={[
                styles.customInput,
                NO_OUTLINE,
                { backgroundColor: colors.tile, color: colors.strong },
              ]}
            />
            <PressableScale
              onPress={applyCustom}
              accessibilityRole="button"
              accessibilityLabel="Apply custom minutes"
              scaleTo={0.94}
              style={[
                styles.applyPill,
                squircle(radii.pill),
                { backgroundColor: colors.ink },
              ]}
            >
              <AppText variant="label" tone="onInk">
                Set
              </AppText>
            </PressableScale>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  customBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
  },
  customLabel: {
    flex: 1,
  },
  customInput: {
    width: 68,
    height: 38,
    borderRadius: 10,
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 19,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    paddingHorizontal: 6,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  applyPill: {
    paddingHorizontal: 14,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
