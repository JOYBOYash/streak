import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button, TextButton } from './Button';

export function ConfirmSheet({
  visible,
  title,
  message,
  primaryLabel,
  onPrimary,
  primaryStyle = 'primary',
  secondaryLabel,
  onSecondary,
  onClose,
}: {
  visible: boolean;
  title: string;
  message?: string;
  primaryLabel: string;
  onPrimary: () => void;
  primaryStyle?: 'primary' | 'danger';
  secondaryLabel: string;
  onSecondary: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {message ? (
        <AppText variant="base" tone="muted" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      <Button
        label={primaryLabel}
        onPress={onPrimary}
        variant={primaryStyle === 'danger' ? 'danger' : 'primary'}
        style={styles.primary}
      />
      <View style={[styles.rule, { backgroundColor: colors.border }]} />
      <TextButton label={secondaryLabel} onPress={onSecondary} tone="muted" />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    marginTop: -4,
    marginBottom: 20,
  },
  primary: {
    marginTop: 4,
  },
  rule: {
    height: 1,
    marginTop: 14,
  },
});
