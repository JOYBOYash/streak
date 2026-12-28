import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Illustration } from './Illustration';

/**
 * Reusable offline / network error state using the theme-aware `offline`
 * illustration so both light and dark modes stay cohesive.
 */
export function OfflineState({
  title = 'No connection',
  description = 'Check your internet and try again.',
  retryLabel = 'Try again',
  onRetry,
}: {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <Card style={styles.card}>
      <Illustration name="offline" size={140} />
      <AppText variant="cardTitle" style={styles.title}>
        {title}
      </AppText>
      <AppText variant="base" tone="muted" style={styles.desc}>
        {description}
      </AppText>
      {onRetry ? (
        <View style={styles.action}>
          <Button label={retryLabel} variant="secondary" onPress={onRetry} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    marginTop: 6,
    textAlign: 'center',
  },
  desc: {
    textAlign: 'center',
    maxWidth: 260,
  },
  action: {
    marginTop: 12,
    width: '100%',
    maxWidth: 200,
  },
});
