import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon } from '@/components/Icon';
import { ProgressLine } from '@/components/ProgressLine';
import { TimerTag } from '@/components/TimerTag';
import { formatShortDate } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { chainProgress, chainTasksDone } from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';

export default function ChainScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [manualOpen, setManualOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const chain = state.chains.find((item) => item.id === id) ?? null;

  if (!chain) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.topBar}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" />
        </View>
        <View style={styles.missing}>
          <AppText variant="pageTitle">This chain is gone.</AppText>
          <TextButton label="Close" onPress={() => router.back()} style={styles.missingLink} />
        </View>
      </SafeAreaView>
    );
  }

  const active = state.activeChainId === chain.id && chain.completedAt === null;
  const completed = chain.completedAt !== null;
  const next = chain.tasks.find((task) => !task.done) ?? null;
  const done = chainTasksDone(chain);
  const anotherActive =
    !active &&
    !completed &&
    state.chains.some((item) => item.id === state.activeChainId && item.completedAt === null);

  function start() {
    if (!chain || !next) return;
    haptics.soft();
    actions.setActiveChain(chain.id);
    router.push('/focus');
  }

  const status = completed ? 'Completed' : active ? 'Active chain' : 'Waiting';
  const statusTone = completed ? 'success' : active ? 'accent' : 'faint';
  const note = completed
    ? 'All steps cleared. Pick the next chain when you are ready.'
    : active
      ? 'One step shows at a time. Begin when you are ready.'
      : anotherActive
        ? 'Another chain is active. This one waits its turn.'
        : 'Ready when you are. Starting it makes this the active chain.';

  return (
    <>
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.topBar}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" />
          <AppText variant="base" tone="muted">
            Chain
          </AppText>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <Card
              style={[styles.hero, active && { borderColor: colors.accent }]}
              depth="hero"
              decor={<HeroMotif />}
            >
              <View style={styles.heroTop}>
                <View style={styles.statusRow}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: completed
                          ? colors.success
                          : active
                            ? colors.accent
                            : colors.borderStrong,
                      },
                    ]}
                  />
                  <AppText variant="eyebrow" tone={statusTone}>
                    {status.toUpperCase()}
                  </AppText>
                </View>
                <DeadlineLabel deadline={chain.deadline} />
              </View>

              <AppText variant="taskTitle" style={styles.title}>
                {chain.title}
              </AppText>

              <View style={styles.progress}>
                <ProgressLine
                  progress={chainProgress(chain)}
                  height={4}
                  tone={completed ? 'success' : 'accent'}
                />
              </View>
              <View style={styles.progressRow}>
                <AppText variant="base" tone="faint">
                  {done} of {chain.tasks.length} steps done
                </AppText>
                {completed && chain.completedAt ? (
                  <AppText variant="base" tone="faint">
                    {formatShortDate(chain.completedAt)}
                  </AppText>
                ) : (
                  <AppText variant="baseStrong" tone={active ? 'accent' : 'faint'}>
                    {active ? 'In progress' : 'Ready'}
                  </AppText>
                )}
              </View>

              <AppText variant="body" tone="muted" style={styles.note}>
                {note}
              </AppText>

              {!completed && next ? (
                <>
                  <View style={[styles.nextBlock, { borderTopColor: colors.border }]}>
                    <View style={styles.nextTop}>
                      <AppText variant="eyebrow" tone="faint">
                        NEXT STEP
                      </AppText>
                      <TimerTag minutes={next.minutes} tone="assigned" />
                    </View>
                    <AppText variant="taskTitleSmall" style={styles.nextTitle}>
                      {next.title}
                    </AppText>
                    <DeadlineLabel deadline={next.deadline} style={styles.nextDeadline} />
                  </View>

                  <Button
                    label={active ? 'Focus next step' : 'Start chain'}
                    onPress={start}
                    right={`${next.minutes ?? state.settings.lastDuration} min`}
                    style={styles.primary}
                  />
                </>
              ) : null}
            </Card>

            <View style={styles.sectionHead}>
              <AppText variant="section">Steps</AppText>
              <AppText variant="base" tone="faint">
                {chain.tasks.length}
              </AppText>
            </View>

            <Card padded={false}>
              {chain.tasks.map((task, index) => {
                const isNext = !completed && next?.id === task.id;
                return (
                  <View
                    key={task.id}
                    style={[
                      styles.step,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                      isNext && { backgroundColor: colors.selected },
                    ]}
                  >
                    <View
                      style={[
                        styles.stepMark,
                        {
                          borderColor: task.done
                            ? colors.accent
                            : isNext
                              ? colors.accent
                              : colors.borderStrong,
                          backgroundColor: task.done ? colors.accent : 'transparent',
                        },
                      ]}
                    >
                      {task.done ? (
                        <Icon name="check" size={11} color={colors.onAccent} strokeWidth={2} />
                      ) : (
                        <AppText variant="base" tone={isNext ? 'accent' : 'faint'}>
                          {index + 1}
                        </AppText>
                      )}
                    </View>

                    <View style={styles.stepText}>
                      <AppText
                        variant={isNext ? 'bodyStrong' : 'base'}
                        tone={task.done ? 'faint' : isNext ? 'strong' : 'text'}
                        numberOfLines={3}
                      >
                        {task.title}
                      </AppText>
                      {task.deadline || task.minutes ? (
                        <View style={styles.stepMeta}>
                          <DeadlineLabel deadline={task.deadline} />
                          <TimerTag minutes={task.minutes} tone={isNext ? 'assigned' : 'quiet'} />
                        </View>
                      ) : null}
                    </View>

                    {isNext ? (
                      <AppText variant="eyebrow" tone="accent">
                        NEXT
                      </AppText>
                    ) : task.done ? (
                      <AppText variant="base" tone="faint">
                        Done
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </Card>

            <View style={styles.actions}>
              {!completed && next ? (
                <TextButton
                  label="Mark step done"
                  tone="muted"
                  onPress={() => {
                    haptics.select();
                    setManualOpen(true);
                  }}
                />
              ) : null}
              <TextButton
                label="Edit chain"
                onPress={() => router.push(`/chain/edit?id=${chain.id}`)}
              />
              {active ? (
                <TextButton
                  label="Pause chain"
                  tone="muted"
                  onPress={() => {
                    actions.setActiveChain(null);
                    haptics.select();
                  }}
                />
              ) : null}
            </View>

            <TextButton
              label="Delete chain"
              tone="danger"
              onPress={() => {
                haptics.select();
                setDeleteOpen(true);
              }}
              style={styles.delete}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <ConfirmSheet
        visible={manualOpen}
        title="Mark this step done?"
        message="No focus minutes are added. The streak only moves on focused time."
        primaryLabel="Mark step done"
        secondaryLabel="Keep it open"
        onPrimary={() => {
          if (next) {
            actions.completeChainStep(chain.id, next.id);
            haptics.success();
          }
          setManualOpen(false);
        }}
        onSecondary={() => setManualOpen(false)}
        onClose={() => setManualOpen(false)}
      />

      <ConfirmSheet
        visible={deleteOpen}
        title="Delete this chain?"
        message="Its steps will go too. Sessions already kept stay in your streak."
        primaryLabel="Delete chain"
        primaryStyle="danger"
        secondaryLabel="Keep chain"
        onPrimary={() => {
          actions.deleteChain(chain.id);
          setDeleteOpen(false);
          router.back();
        }}
        onSecondary={() => setDeleteOpen(false)}
        onClose={() => setDeleteOpen(false)}
      />
    </>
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
  },
  hero: {
    marginTop: 16,
    padding: 22,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  title: {
    marginTop: 14,
  },
  progress: {
    marginTop: 22,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  note: {
    marginTop: 12,
    maxWidth: 400,
  },
  nextBlock: {
    marginTop: 20,
    paddingTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  nextTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 26,
  },
  nextTitle: {
    marginTop: 6,
  },
  nextDeadline: {
    marginTop: 6,
  },
  primary: {
    marginTop: 20,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 30,
    marginBottom: 10,
    minHeight: 32,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 62,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  stepMark: {
    width: 26,
    height: 26,
    ...squircle(13),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    gap: 3,
  },
  stepMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 18,
    marginTop: 18,
    paddingHorizontal: 2,
  },
  delete: {
    alignSelf: 'center',
    marginTop: 44,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingBottom: 80,
  },
  missingLink: {
    marginTop: 4,
  },
});
