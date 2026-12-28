import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton } from '@/components/Button';
import { type IconName } from '@/components/Icon';
import { Illustration } from '@/components/Illustration';
import { ListGroup, ListRow } from '@/components/List';
import { useTheme } from '@/theme';

const ROWS: { icon: IconName; title: string; detail: string }[] = [
  {
    icon: 'target',
    title: 'Pick one thing',
    detail: 'One task on Today.',
  },
  {
    icon: 'timer',
    title: 'Start the timer',
    detail: 'Set the minutes and begin.',
  },
  {
    icon: 'check',
    title: 'Mark it done',
    detail: 'Add time or finish.',
  },
  {
    icon: 'chain',
    title: 'Build a chain',
    detail: 'Connected steps, in order.',
  },
  {
    icon: 'flame',
    title: 'Keep the streak',
    detail: 'Reach your daily goal.',
  },
];

export default function HowItWorksScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <View style={styles.topBar}>
        <IconButton name="close" onPress={() => router.back()} label="Close" />
        <AppText variant="body" tone="muted">
          How it works
        </AppText>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <AppText variant="displaySmall" style={styles.title}>
            One thing{'\n'}at a time.
          </AppText>

          <View style={styles.artWrap}>
            <Illustration name="focus-momentum" size={168} />
          </View>

          <ListGroup style={styles.card}>
            {ROWS.map((row, index) => (
              <ListRow
                key={row.title}
                icon={row.icon}
                label={row.title}
                detail={row.detail}
                last={index === ROWS.length - 1}
              />
            ))}
          </ListGroup>

          <Button
            label="Got it"
            onPress={() => router.back()}
            style={styles.button}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 4,
    minHeight: 48,
  },
  topSpacer: {
    width: 40,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingTop: 14,
  },
  title: {
    marginBottom: 14,
  },
  artWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  card: {
    marginTop: 0,
  },
  button: {
    marginTop: 24,
  },
});
