import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { SegmentedProgress } from '@/components/ProgressLine';
import { TimerTag } from '@/components/TimerTag';
import { plannedChainMinutes } from '@/lib/chainTemplates';
import { formatShortDate } from '@/lib/date';
import { plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { chainTasksDone } from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';

export default function ChainScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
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
  const minutes = next?.minutes ?? state.settings.lastDuration;
  const totalPlanned = plannedChainMinutes(chain.tasks);
  const runCount = chain.completedCount ?? (completed ? 1 : 0);
  const activeOther =
    !active && !completed
      ? state.chains.find(
          (item) => item.id === state.activeChainId && item.completedAt === null,
        ) ?? null
      : null;

  function start() {
    if (!chain || !next) return;
    haptics.soft();
    actions.setActiveChain(chain.id);
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
  }

  function runAgain() {
    if (!chain) return;
    haptics.success();
    actions.repeatChain(chain.id, true);
  }

  function toggleStep(taskId: string, wasDone: boolean) {
    if (!chain) return;
    actions.toggleChainStep(chain.id, taskId);
    if (wasDone) {
      haptics.light();
    } else {
      haptics.success();
    }
  }

  const status = completed ? 'DONE' : active ? 'ACTIVE' : 'WAITING';

  return (
    <>
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.topBar}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" />
          <AppText variant="body" tone="muted">
            Chain
          </AppText>
          <IconButton
            name="edit"
            onPress={() => {
              haptics.select();
              router.push(`/chain/edit?id=${chain.id}`);
            }}
            label="Edit chain"
            tone="text"
            size={40}
            iconSize={17}
          />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <Card style={styles.hero} depth="hero">
              <View style={styles.heroTop}>
                <AppText variant="eyebrow" tone={active ? 'strong' : 'faint'}>
                  {status}
                </AppText>
                <DeadlineLabel deadline={chain.deadline} />
              </View>

              <AppText variant="taskTitle" style={styles.title}>
                {chain.title}
              </AppText>

              <View style={styles.progress}>
                <SegmentedProgress
                  total={chain.tasks.length}
                  done={done}
                  current={
                    next ? chain.tasks.findIndex((task) => task.id === next.id) : null
                  }
                  height={4}
                />
              </View>
              <View style={styles.progressRow}>
                <AppText variant="base" tone="faint">
                  {done}/{chain.tasks.length} steps
                  {totalPlanned > 0 ? ` · ${totalPlanned} min` : ''}
                </AppText>
                {completed && chain.completedAt ? (
                  <AppText variant="base" tone="faint">
                    {runCount > 1 ? `${runCount}× · ` : ''}
                    {formatShortDate(chain.completedAt)}
                  </AppText>
                ) : null}
              </View>

              {activeOther && !active ? (
                <AppText variant="base" tone="faint" style={styles.note}>
                  Starting this pauses {activeOther.title}.
                </AppText>
              ) : null}

              {completed ? (
                <View style={styles.primaryWrap}>
                  <Button
                    label="Run again"
                    onPress={runAgain}
                    icon={<Icon name="repeat" size={16} color={colors.onInk} />}
                  />
                </View>
              ) : next ? (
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

                  <View style={styles.primaryWrap}>
                    <Button label="Start" onPress={start} right={`${minutes} min`} />
                  </View>
                </>
              ) : null}
            </Card>

            <View style={styles.sectionHead}>
              <AppText variant="eyebrow" tone="faint">
                STEPS
              </AppText>
              <AppText variant="base" tone="faint">
                {chain.tasks.length} {plural(chain.tasks.length, 'step')}
              </AppText>
            </View>

            <Card padded={false} style={styles.flowCard}>
              {chain.tasks.map((task, index) => {
                const isNext = !completed && next?.id === task.id;
                return (
                  <View
                    key={task.id}
                    style={[
                      styles.stepRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                  >
                    <PressableScale
                      onPress={() => toggleStep(task.id, task.done)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: task.done }}
                      accessibilityLabel={
                        task.done ? `Undo ${task.title}` : `Mark ${task.title} done`
                      }
                      hitSlop={8}
                      scaleTo={0.9}
                      style={styles.checkTarget}
                    >
                      <View
                        style={[
                          styles.stepMark,
                          squircle(7),
                          {
                            borderColor:
                              task.done || isNext ? colors.strong : colors.borderStrong,
                            backgroundColor: task.done ? colors.strong : 'transparent',
                          },
                        ]}
                      >
                        {task.done ? (
                          <Icon
                            name="check"
                            size={13}
                            color={colors.bg}
                            strokeWidth={2.4}
                          />
                        ) : (
                          <AppText
                            variant="baseStrong"
                            tone={isNext ? 'strong' : 'faint'}
                          >
                            {index + 1}
                          </AppText>
                        )}
                      </View>
                    </PressableScale>

                    <View style={styles.stepText}>
                      <AppText
                        variant={isNext ? 'bodyStrong' : 'body'}
                        tone={task.done ? 'faint' : 'strong'}
                        numberOfLines={3}
                        style={task.done ? styles.stepDone : undefined}
                      >
                        {task.title}
                      </AppText>
                      {task.deadline || task.minutes ? (
                        <View style={styles.stepMeta}>
                          <DeadlineLabel deadline={task.deadline} />
                          <TimerTag
                            minutes={task.minutes}
                            tone={isNext ? 'assigned' : 'quiet'}
                          />
                        </View>
                      ) : null}
                    </View>

                    {isNext ? (
                      <AppText variant="eyebrow" tone="faint">
                        NEXT
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </Card>

            <View style={styles.actions}>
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
              {!completed && done > 0 ? (
                <TextButton
                  label="Reset steps"
                  tone="muted"
                  onPress={() => {
                    actions.repeatChain(chain.id, active);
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
        visible={deleteOpen}
        title="Delete this chain?"
        message="Its steps go too. Your streak stays."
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
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 44,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  hero: {
    marginTop: 12,
    padding: 22,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 24,
  },
  title: {
    marginTop: 12,
  },
  progress: {
    marginTop: 20,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  note: {
    marginTop: 10,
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
    minHeight: 24,
  },
  nextTitle: {
    marginTop: 6,
  },
  nextDeadline: {
    marginTop: 6,
  },
  primaryWrap: {
    marginTop: 20,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 26,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  flowCard: {
    overflow: 'hidden',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  checkTarget: {
    paddingVertical: 6,
  },
  stepMark: {
    width: 28,
    height: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    gap: 3,
  },
  stepDone: {
    textDecorationLine: 'line-through',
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
    justifyContent: 'center',
    gap: 18,
    marginTop: 18,
  },
  delete: {
    alignSelf: 'center',
    marginTop: 30,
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
