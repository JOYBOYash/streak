import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { Icon } from '@/components/Icon';
import { ProgressLine } from '@/components/ProgressLine';
import { formatShortDate } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { chainProgress, chainTasksDone } from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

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
            <AppText variant="base" tone={statusTone}>
              {status}
            </AppText>
            <AppText variant="pageTitle" style={styles.title}>
              {chain.title}
            </AppText>
            <DeadlineLabel deadline={chain.deadline} prefix="Due" style={styles.deadline} />

            <View style={styles.progress}>
              <ProgressLine progress={chainProgress(chain)} height={3} />
            </View>
            <View style={styles.progressRow}>
              <AppText variant="base" tone="faint">
                {done} of {chain.tasks.length} steps done
              </AppText>
              {completed && chain.completedAt ? (
                <AppText variant="base" tone="faint">
                  {formatShortDate(chain.completedAt)}
                </AppText>
              ) : null}
            </View>

            <AppText variant="base" tone="muted" style={styles.note}>
              {completed
                ? 'All steps cleared. Pick the next chain when you are ready.'
                : active
                  ? 'One step shows at a time.'
                  : anotherActive
                    ? 'Another chain is active. This one waits.'
                    : 'Ready when you are.'}
            </AppText>

            <View style={[styles.stepList, { borderColor: colors.border }]}>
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
                      <DeadlineLabel deadline={task.deadline} style={styles.stepDeadline} />
                    </View>

                    {isNext ? (
                      <AppText variant="base" tone="accent">
                        Next
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </View>

            {!completed && next ? (
              <Button
                label={active ? 'Focus next step' : 'Start chain'}
                onPress={start}
                right={`${state.settings.lastDuration} min`}
                style={styles.primary}
              />
            ) : null}

            {!completed && next ? (
              <View style={styles.actions}>
                <TextButton
                  label="Mark step done"
                  tone="muted"
                  onPress={() => {
                    haptics.select();
                    setManualOpen(true);
                  }}
                />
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
            ) : null}

            {completed ? (
              <TextButton
                label="Edit chain"
                onPress={() => router.push(`/chain/edit?id=${chain.id}`)}
                style={styles.completedEdit}
              />
            ) : null}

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
    paddingHorizontal: 22,
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  title: {
    marginTop: 8,
  },
  deadline: {
    marginTop: 10,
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
    marginTop: 18,
  },
  stepList: {
    marginTop: 20,
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  stepMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    gap: 2,
  },
  stepDeadline: {
    marginTop: 2,
  },
  primary: {
    marginTop: 22,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    marginTop: 10,
  },
  completedEdit: {
    alignSelf: 'flex-start',
    marginTop: 10,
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
