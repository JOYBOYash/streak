import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChainBlock } from '@/components/ChainBlock';
import { useConfirm } from '@/components/ConfirmProvider';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { SegmentedProgress } from '@/components/ProgressLine';
import { RingProgress } from '@/components/RingProgress';
import { plannedChainMinutes } from '@/lib/chainTemplates';
import { formatShortDate } from '@/lib/date';
import { plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { chainProgress, chainTasksDone } from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { useResponsive } from '@/theme/layout';

export default function ChainScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const { gutter, maxContentWidth } = useResponsive();
  const haptics = useHaptics();
  const confirm = useConfirm();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const chain = state.chains.find((item) => item.id === id) ?? null;

  if (!chain) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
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
  const progress = chainProgress(chain);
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

  const status = completed ? 'DONE' : active ? 'ON TODAY' : 'PAUSED';

  return (
    <>
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" />
          <AppText variant="baseStrong" tone="muted">
            Chain
          </AppText>
          <IconButton
            name="edit"
            onPress={() => {
              haptics.select();
              router.push(`/chain/edit?id=${chain.id}`);
            }}
            label="Edit chain"
            size={42}
            iconSize={17}
          />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scroll, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, { maxWidth: Math.min(maxContentWidth, 600) }]}>
            <Card style={styles.hero} depth="hero" inverted>
              <View style={styles.heroTop}>
                <View style={styles.heroLeftMeta}>
                  <View style={styles.heroBadge}>
                    <AppText variant="eyebrow" tone="onInk">
                      {status}
                    </AppText>
                  </View>
                  <DeadlineLabel inverted deadline={chain.deadline} />
                </View>
                <RingProgress progress={progress} size={46} strokeWidth={4} inverted>
                  <AppText variant="baseStrong" tone="onInk">
                    {done}
                  </AppText>
                </RingProgress>
              </View>

              <AppText variant="taskTitle" tone="onInk" style={styles.title}>
                {chain.title}
              </AppText>

              <View style={styles.progress}>
                <SegmentedProgress
                  inverted
                  total={chain.tasks.length}
                  done={done}
                  current={
                    next ? chain.tasks.findIndex((task) => task.id === next.id) : null
                  }
                  height={5}
                />
              </View>
              <View style={styles.progressRow}>
                <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
                  {done}/{chain.tasks.length} steps
                  {totalPlanned > 0 ? ` · ${totalPlanned} min` : ''}
                </AppText>
                {completed && chain.completedAt ? (
                  <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
                    {runCount > 1 ? `${runCount}× · ` : ''}
                    {formatShortDate(chain.completedAt)}
                  </AppText>
                ) : null}
              </View>

              {activeOther && !active ? (
                <AppText variant="base" tone="onInk" style={styles.note}>
                  Starting this pauses {activeOther.title}.
                </AppText>
              ) : null}

              {completed ? (
                <View style={styles.primaryWrap}>
                  <Button
                    variant="inverted"
                    label="Run again"
                    onPress={runAgain}
                    icon={<Icon name="repeat" size={16} color={colors.strong} strokeWidth={2.2} />}
                  />
                </View>
              ) : next ? (
                <>
                  <View style={styles.nextBlock}>
                    <View style={styles.nextTop}>
                      <AppText variant="eyebrow" tone="onInk" style={styles.dimOnInk}>
                        NEXT STEP
                      </AppText>
                      <AppText variant="label" tone="onInk">
                        {minutes}m
                      </AppText>
                    </View>
                    <AppText variant="taskTitleSmall" tone="onInk" style={styles.nextTitle}>
                      {next.title}
                    </AppText>
                  </View>

                  <View style={styles.primaryWrap}>
                    <Button
                      variant="inverted"
                      label="Start now"
                      icon={<Icon name="play" size={16} color={colors.strong} strokeWidth={2.3} />}
                      onPress={start}
                      right={`${minutes}m`}
                    />
                  </View>
                </>
              ) : null}
            </Card>

            <View style={styles.sectionHead}>
              <AppText variant="section">Flow</AppText>
              <AppText variant="label" tone="faint">
                Tap circle to check / undo
              </AppText>
            </View>

            <View style={styles.flow}>
              {chain.tasks.map((task, index) => {
                const isNext = !completed && next?.id === task.id;
                const isLast = index === chain.tasks.length - 1;
                return (
                  <ChainBlock
                    key={task.id}
                    hasTopSocket={index > 0}
                    hasBottomStud={!isLast}
                    inverted={isNext}
                    done={task.done}
                    variant={task.kind ?? 'task'}
                  >
                    <View style={styles.stepRowInner}>
                      <PressableScale
                        onPress={() => toggleStep(task.id, task.done)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: task.done }}
                        accessibilityLabel={
                          task.done ? `Undo ${task.title}` : `Mark ${task.title} done`
                        }
                        hitSlop={8}
                        scaleTo={0.88}
                        style={styles.checkTarget}
                      >
                        <View
                          style={[
                            styles.stepMark,
                            {
                              borderColor: isNext
                                ? colors.onInk
                                : task.done
                                  ? colors.strong
                                  : colors.borderStrong,
                              backgroundColor: isNext
                                ? 'transparent'
                                : task.done
                                  ? colors.strong
                                  : colors.tile,
                            },
                          ]}
                        >
                          {task.done ? (
                            <Icon
                              name="check"
                              size={14}
                              color={colors.bg}
                              strokeWidth={2.5}
                            />
                          ) : task.kind === 'condition' ? (
                            <AppText
                              variant="label"
                              tone={isNext ? 'onInk' : 'strong'}
                              style={{ fontSize: 10 }}
                            >
                              IF
                            </AppText>
                          ) : task.kind === 'break' ? (
                            <Icon
                              name="clock"
                              size={13}
                              color={isNext ? colors.onInk : colors.strong}
                              strokeWidth={2.2}
                            />
                          ) : (
                            <AppText
                              variant="baseStrong"
                              tone={isNext ? 'onInk' : 'strong'}
                            >
                              {index + 1}
                            </AppText>
                          )}
                        </View>
                      </PressableScale>

                      <View style={styles.stepText}>
                        <AppText
                          variant={isNext ? 'cardTitle' : 'body'}
                          tone={isNext ? 'onInk' : task.done ? 'faint' : 'strong'}
                          numberOfLines={3}
                          style={task.done ? styles.stepDone : undefined}
                        >
                          {task.title}
                        </AppText>
                        {task.deadline || task.minutes ? (
                          <View style={styles.stepMeta}>
                            <DeadlineLabel inverted={isNext} deadline={task.deadline} />
                            {task.minutes ? (
                              <AppText
                                variant="label"
                                tone={isNext ? 'onInk' : 'faint'}
                                style={isNext ? styles.dimOnInk : undefined}
                              >
                                {task.minutes}m
                              </AppText>
                            ) : null}
                          </View>
                        ) : null}
                      </View>

                      {isNext ? (
                        <View style={styles.nextBadge}>
                          <AppText variant="eyebrow" tone="onInk">
                            NEXT
                          </AppText>
                        </View>
                      ) : task.done ? (
                        <AppText variant="label" tone="faint">
                          Undo
                        </AppText>
                      ) : null}
                    </View>
                  </ChainBlock>
                );
              })}
            </View>

            <View style={styles.actions}>
              {!completed ? (
                <TextButton
                  label={active ? 'Pause on Today' : 'Show on Today'}
                  tone={active ? 'muted' : 'strong'}
                  onPress={async () => {
                    haptics.select();
                    if (active) {
                      const ok = await confirm({
                        title: 'Pause this chain?',
                        message:
                          'It stops showing as your main focus on Today. All steps stay saved.',
                        primaryLabel: 'Pause',
                        secondaryLabel: 'Keep active',
                      });
                      if (!ok) return;
                      actions.setActiveChain(null);
                    } else {
                      actions.setActiveChain(chain.id);
                    }
                  }}
                />
              ) : null}
              {!completed && done > 0 ? (
                <TextButton
                  label="Reset steps"
                  tone="muted"
                  onPress={async () => {
                    haptics.select();
                    const ok = await confirm({
                      title: 'Reset all steps?',
                      message: 'Every step in this chain will be marked undone.',
                      primaryLabel: 'Reset',
                      secondaryLabel: 'Cancel',
                    });
                    if (!ok) return;
                    actions.repeatChain(chain.id, active);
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
        message={`${chain.tasks.length} ${plural(chain.tasks.length, 'step')} removed. Your streak stays.`}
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
    paddingTop: 6,
    minHeight: 54,
  },
  scroll: {
    paddingBottom: 44,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    marginTop: 12,
    padding: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLeftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  heroBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
  },
  dimOnInk: {
    opacity: 0.72,
  },
  title: {
    marginTop: 14,
  },
  progress: {
    marginTop: 18,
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
    opacity: 0.72,
  },
  nextBlock: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128, 128, 128, 0.28)',
  },
  nextTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nextTitle: {
    marginTop: 4,
  },
  primaryWrap: {
    marginTop: 18,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 26,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  flow: {
    paddingBottom: 4,
  },
  stepRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nextBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.28)',
  },
  checkTarget: {
    paddingVertical: 2,
  },
  stepMark: {
    width: 30,
    height: 30,
    borderRadius: 15,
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
    marginTop: 20,
  },
  delete: {
    alignSelf: 'center',
    marginTop: 28,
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
