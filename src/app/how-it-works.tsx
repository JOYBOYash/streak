import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon, type IconName } from '@/components/Icon';
import { squircle } from '@/theme/depth';
import { useTheme } from '@/theme';

const ROWS: { icon: IconName; title: string; detail: string }[] = [
  {
    icon: 'target',
    title: 'Name one thing',
    detail: 'Not a list. The next physical step, small enough to start.',
  },
  {
    icon: 'timer',
    title: 'Take a quiet session',
    detail:
      '15, 25, or 50 minutes. When time is up, add 5 or 15 minutes, or mark it done.',
  },
  {
    icon: 'flame',
    title: 'Meet the daily goal',
    detail: 'Focused minutes keep the day. Kept days build the streak.',
  },
  {
    icon: 'chain',
    title: 'Follow the chain',
    detail: 'A chain holds a few steps in order, each with its own timer. Only the next step shows.',
  },
  {
    icon: 'bell',
    title: 'Take the nudge',
    detail: 'One morning note. One evening save, only if the day is still open.',
  },
  {
    icon: 'layout',
    title: 'Keep it on the home screen',
    detail: 'The widget shows the open chain, the first step, and the days kept.',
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
        <AppText variant="base" tone="muted">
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
          <AppText variant="eyebrow" tone="accent">
            A SMALL PRACTICE
          </AppText>
          <AppText variant="heroSmall" style={styles.title}>
            One thing at a time.
          </AppText>
          <AppText variant="body" tone="muted" style={styles.copy}>
            Streak keeps a single next step in view, times a quiet session, and turns the days
            you meet your goal into a chain you can see.
          </AppText>

          <Card style={styles.card} padded={false}>
            {ROWS.map((row, index) => (
              <View
                key={row.title}
                style={[
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.iconBubble, { backgroundColor: colors.accentSoft }]}>
                  <Icon name={row.icon} size={18} color={colors.accent} />
                </View>
                <View style={styles.rowText}>
                  <AppText variant="bodyStrong">{row.title}</AppText>
                  <AppText variant="base" tone="muted" style={styles.rowDetail}>
                    {row.detail}
                  </AppText>
                </View>
                <AppText variant="base" tone="faint">
                  {String(index + 1).padStart(2, '0')}
                </AppText>
              </View>
            ))}
          </Card>

          <Card
            style={styles.noteCard}
            depth="raised"
            decor={<HeroMotif muted />}
          >
            <View style={styles.noteTop}>
              <Icon name="sparkles" size={16} color={colors.accent} />
              <AppText variant="eyebrow" tone="accent">
                THE SHORT VERSION
              </AppText>
            </View>
            <AppText variant="taskTitleSmall" style={styles.noteTitle}>
              Open Today. The card already knows what is next.
            </AppText>
            <AppText variant="base" tone="muted" style={styles.noteCopy}>
              Begin there. When the timer reaches zero it waits for you: add a little
              time, or mark the step done. The chain moves forward and the day gets
              closer to kept.
            </AppText>
          </Card>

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
    width: 44,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingTop: 20,
  },
  title: {
    marginTop: 10,
    maxWidth: 340,
  },
  copy: {
    marginTop: 14,
    maxWidth: 420,
  },
  card: {
    marginTop: 28,
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 17,
  },
  iconBubble: {
    width: 42,
    height: 42,
    ...squircle(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowDetail: {
    marginTop: 2,
  },
  noteCard: {
    marginTop: 16,
    padding: 22,
  },
  noteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noteTitle: {
    marginTop: 12,
    maxWidth: 340,
  },
  noteCopy: {
    marginTop: 8,
  },
  button: {
    marginTop: 24,
  },
});
