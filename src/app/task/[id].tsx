import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { useConfirm } from '@/components/ConfirmProvider';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { LineInput } from '@/components/LineInput';
import { PressableScale } from '@/components/PressableScale';
import { SliderField } from '@/components/SliderField';
import { formatShortDate, startOfDay } from '@/lib/date';
import { plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { SESSION_MAX, SESSION_MIN, SESSION_STEP } from '@/lib/practice';
import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { useStore } from '@/store';
import type { SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii } from '@/theme/tokens';

const SPARK_IDEAS = [
  'Finish homework',
  'Clean my desk',
  'Read a chapter',
  'Reply to messages',
  'Deep work sprint',
];

export default function TaskEditorScreen() {
  const { id, scheduleDate: scheduleDateParam } = useLocalSearchParams<{
    id: string;
    scheduleDate?: string;
  }>();
  const [now] = useState(() => Date.now());
  const rawScheduleDate =
    scheduleDateParam && Number.isFinite(Number(scheduleDateParam))
      ? Number(scheduleDateParam)
      : null;
  const parsedScheduleDate =
    rawScheduleDate !== null && startOfDay(rawScheduleDate) >= startOfDay(now)
      ? startOfDay(rawScheduleDate)
      : null;
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const { gutter, maxContentWidth } = useResponsive();
  const haptics = useHaptics();
  const confirm = useConfirm();
  const keyboardHeight = useKeyboardHeight();

  const isNew = id === 'new';
  const task = isNew ? null : state.tasks.find((item) => item.id === id) ?? null;

  const [title, setTitle] = useState(task?.title ?? '');
  const [minutes, setMinutes] = useState<SessionLength>(state.settings.lastDuration);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canSave = title.trim().length > 0 && !submitting;
  const legacyStepCount = task?.steps.length ?? 0;

  const hasUnsaved = isNew
    ? title.trim().length > 0
    : title.trim() !== (task?.title ?? '');

  async function handleClose() {
    if (hasUnsaved) {
      haptics.select();
      const ok = await confirm({
        title: isNew ? 'Discard this task?' : 'Discard changes?',
        message: 'Your edits will not be saved.',
        primaryLabel: 'Discard',
        secondaryLabel: 'Keep editing',
        primaryStyle: 'danger',
      });
      if (!ok) return;
    }
    router.back();
  }

  async function save(startNow = false) {
    const text = title.trim();
    if (!text || submitting) return;

    if (!startNow) {
      haptics.select();
      const ok = await confirm({
        title: isNew ? 'Save this task?' : 'Save changes?',
        message:
          isNew && parsedScheduleDate !== null
            ? `Scheduled for ${formatShortDate(parsedScheduleDate)} · ${minutes}m.`
            : undefined,
        primaryLabel: isNew ? 'Save' : 'Save changes',
        secondaryLabel: 'Keep editing',
      });
      if (!ok) return;
    }

    setSubmitting(true);

    if (isNew) {
      if (!startNow && parsedScheduleDate === null) {
        // Take the user straight to the Activity Calendar to pick the day.
        haptics.select();
        router.replace({
          pathname: '/streak',
          params: {
            scheduleTitle: text,
            scheduleMinutes: String(minutes),
          },
        });
        return;
      }

      const created = actions.addTask({
        title: text,
        steps: [],
        scheduledDate: startNow ? null : parsedScheduleDate,
        plannedMinutes: minutes,
      });
      if (startNow) {
        actions.setFocusTask(created.id);
        actions.setActiveChain(null);
        actions.updateSettings({ lastDuration: minutes });
        haptics.success();
        router.replace({ pathname: '/focus', params: { minutes: String(minutes) } });
        return;
      }
    } else if (task) {
      actions.updateTask(task.id, { title: text });
    }

    haptics.soft();
    router.back();
  }

  function turnIntoChain() {
    haptics.soft();
    if (isNew) {
      const trimmed = title.trim();
      router.replace({
        pathname: '/chain/edit',
        params: trimmed ? { title: trimmed } : {},
      });
      return;
    }

    if (!task) return;
    const trimmed = title.trim();
    const created = actions.convertTaskToChain(task.id, false, trimmed || undefined);
    if (created) {
      router.replace({
        pathname: '/chain/edit',
        params: { id: created.id },
      });
    }
  }

  if (!isNew && !task) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="close" onPress={() => void handleClose()} label="Close" />
        </View>
        <View style={styles.missing}>
          <AppText variant="pageTitle">This task is gone.</AppText>
          <TextButton label="Close" onPress={() => router.back()} style={styles.missingLink} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="close" onPress={() => void handleClose()} label="Close" />
          <AppText variant="baseStrong" tone="muted">
            {isNew ? 'New task' : 'Edit task'}
          </AppText>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingHorizontal: gutter,
              paddingBottom: Platform.OS === 'android' && keyboardHeight > 0 ? keyboardHeight + 36 : 48,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, { maxWidth: Math.min(maxContentWidth, 580) }]}>
            <AppText variant="displaySmall" style={styles.headline}>
              {isNew ? 'Make it happen.' : 'Tune your task.'}
            </AppText>

            <Card style={styles.inputCard} depth="raised">
              <AppText variant="eyebrow" tone="faint" style={styles.inputLabel}>
                ONE THING
              </AppText>
              <LineInput
                variant="title"
                value={title}
                onChangeText={(text) => setTitle(text.replace(/\n/g, ' '))}
                placeholder="What are you finishing?"
                autoFocus={isNew}
                multiline
                maxLength={140}
                accessibilityLabel="Task title"
                style={styles.titleInput}
              />

              {isNew ? (
                <View style={styles.sliderWrap}>
                  <SliderField
                    label="Start timer"
                    value={minutes}
                    min={SESSION_MIN}
                    max={SESSION_MAX}
                    step={SESSION_STEP}
                    formatValue={(value) => `${value} min`}
                    accessibilityLabel="Start timer length"
                    onChange={(value) => {
                      haptics.select();
                      setMinutes(value);
                    }}
                  />
                </View>
              ) : null}
            </Card>

            {isNew ? (
              <View style={styles.sparksWrap}>
                <AppText variant="eyebrow" tone="faint" style={styles.sparksLabel}>
                  QUICK SPARK
                </AppText>
                <View style={styles.sparkRow}>
                  {SPARK_IDEAS.map((idea) => {
                    const picked = title === idea;
                    return (
                      <PressableScale
                        key={idea}
                        onPress={() => {
                          haptics.select();
                          setTitle(idea);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={idea}
                        style={[
                          styles.sparkChip,
                          squircle(radii.pill),
                          {
                            backgroundColor: picked ? colors.ink : colors.node,
                            borderColor: picked ? colors.ink : colors.border,
                          },
                        ]}
                        pressedStyle={styles.pressed}
                        scaleTo={0.95}
                      >
                        <AppText
                          variant="baseStrong"
                          tone={picked ? 'onInk' : 'muted'}
                        >
                          {idea}
                        </AppText>
                      </PressableScale>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.ctaStack}>
              {isNew ? (
                parsedScheduleDate !== null ? (
                  <>
                    <Button
                      label={`Schedule for ${formatShortDate(parsedScheduleDate)}`}
                      right={`${minutes}m`}
                      onPress={() => save(false)}
                      disabled={!canSave}
                    />
                    <Button
                      label="Start now instead"
                      variant="secondary"
                      onPress={() => save(true)}
                      disabled={!canSave}
                    />
                  </>
                ) : (
                  <>
                    <Button
                      label="Add & start now"
                      icon={
                        <Icon
                          name="play"
                          size={16}
                          color={canSave ? colors.onInk : colors.faint}
                          strokeWidth={2.3}
                        />
                      }
                      right={`${minutes}m`}
                      onPress={() => save(true)}
                      disabled={!canSave}
                    />
                    <Button
                      label="Save for later"
                      variant="secondary"
                      icon={
                        <Icon
                          name="calendar"
                          size={16}
                          color={canSave ? colors.strong : colors.faint}
                          strokeWidth={2}
                        />
                      }
                      onPress={() => save(false)}
                      disabled={!canSave}
                    />
                  </>
                )
              ) : (
                <Button
                  label="Save changes"
                  onPress={() => save(false)}
                  disabled={!canSave}
                />
              )}
            </View>

            <PressableScale
              onPress={turnIntoChain}
              accessibilityRole="button"
              accessibilityLabel="Turn into chain"
              pressedStyle={styles.pressed}
              scaleTo={0.98}
              style={styles.convertWrap}
            >
              <Card style={styles.convertCard}>
                <View style={[styles.convertIcon, { backgroundColor: colors.tile }]}>
                  <Icon name="chain" size={18} color={colors.strong} strokeWidth={2} />
                </View>
                <View style={styles.convertText}>
                  <AppText variant="cardTitle">Turn into a chain</AppText>
                  <AppText variant="base" tone="faint">
                    {legacyStepCount > 0
                      ? `Moves ${legacyStepCount} ${plural(legacyStepCount, 'step')} into linked steps`
                      : 'Break it into connected steps'}
                  </AppText>
                </View>
                <Icon name="chevronRight" size={16} color={colors.faint} />
              </Card>
            </PressableScale>

            {!isNew && task ? (
              <TextButton
                label="Delete task"
                tone="danger"
                onPress={() => {
                  haptics.select();
                  setDeleteOpen(true);
                }}
                style={styles.delete}
              />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={deleteOpen}
        title="Delete this task?"
        message="Your streak stays safe."
        primaryLabel="Delete task"
        primaryStyle="danger"
        secondaryLabel="Keep task"
        onPrimary={() => {
          if (task) {
            actions.deleteTask(task.id);
          }
          setDeleteOpen(false);
          router.back();
        }}
        onSecondary={() => setDeleteOpen(false)}
        onClose={() => setDeleteOpen(false)}
      />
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
    paddingTop: 6,
    minHeight: 54,
  },
  topSpacer: {
    width: 42,
  },
  scroll: {
    paddingBottom: 48,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 12,
  },
  headline: {
    marginBottom: 18,
  },
  inputCard: {
    padding: 20,
  },
  inputLabel: {
    marginBottom: 8,
  },
  titleInput: {
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 4,
    minHeight: 74,
    backgroundColor: 'transparent',
  },
  sliderWrap: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128, 128, 128, 0.25)',
  },
  sparksWrap: {
    marginTop: 20,
  },
  sparksLabel: {
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sparkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sparkChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
  },
  ctaStack: {
    marginTop: 24,
    gap: 10,
  },
  convertWrap: {
    marginTop: 20,
  },
  convertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  convertIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  convertText: {
    flex: 1,
    gap: 1,
  },
  delete: {
    alignSelf: 'center',
    marginTop: 24,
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
  pressed: {
    opacity: 0.65,
  },
});
