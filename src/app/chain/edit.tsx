import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button, IconButton, TextButton } from '@/components/Button';
import { DeadlinePicker } from '@/components/DeadlinePicker';
import { Icon } from '@/components/Icon';
import { LineInput } from '@/components/LineInput';
import { PressableScale } from '@/components/PressableScale';
import { formatDeadlineQuiet } from '@/lib/deadline';
import { useHaptics } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { SESSION_CAPTIONS, SESSION_LENGTHS } from '@/lib/practice';
import { useStore } from '@/store';
import type { SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { fonts, radii } from '@/theme/tokens';

type DraftStep = {
  key: string;
  id: string | null;
  title: string;
  deadline: number | null;
  minutes: SessionLength | null;
  done: boolean;
  completedAt: number | null;
};

export default function ChainEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const haptics = useHaptics();

  const chain = id ? state.chains.find((item) => item.id === id) ?? null : null;
  const isNew = !id;

  const [title, setTitle] = useState(chain?.title ?? '');
  const [chainDeadline, setChainDeadline] = useState<number | null>(chain?.deadline ?? null);
  const [steps, setSteps] = useState<DraftStep[]>(() =>
    (chain?.tasks ?? []).map((task) => ({
      key: task.id,
      id: task.id,
      title: task.title,
      deadline: task.deadline,
      minutes: task.minutes,
      done: task.done,
      completedAt: task.completedAt,
    })),
  );
  const [draft, setDraft] = useState('');
  const [deadlineTarget, setDeadlineTarget] = useState<'chain' | string | null>(null);
  const [timerTarget, setTimerTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filledSteps = steps.filter((step) => step.title.trim().length > 0);
  const stepCount = filledSteps.length + (draft.trim().length > 0 ? 1 : 0);
  const canSave = title.trim().length > 0 && stepCount > 0 && !submitting;

  if (id && !chain) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
        </View>
        <View style={styles.missing}>
          <AppText variant="pageTitle">This chain is gone.</AppText>
          <TextButton label="Close" onPress={() => router.back()} style={styles.missingLink} />
        </View>
      </SafeAreaView>
    );
  }

  function addStep() {
    const text = draft.trim();
    if (!text) return;
    setSteps((current) => [
      ...current,
      {
        key: newId('draft'),
        id: null,
        title: text,
        deadline: null,
        minutes: null,
        done: false,
        completedAt: null,
      },
    ]);
    setDraft('');
    haptics.light();
  }

  function updateStep(key: string, patch: Partial<DraftStep>) {
    setSteps((current) =>
      current.map((step) => (step.key === key ? { ...step, ...patch } : step)),
    );
  }

  function removeStep(key: string) {
    setSteps((current) => current.filter((step) => step.key !== key));
    haptics.light();
  }

  function moveStep(key: string, delta: number) {
    setSteps((current) => {
      const index = current.findIndex((step) => step.key === key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      const holder = next[index];
      next[index] = next[target];
      next[target] = holder;
      return next;
    });
    haptics.select();
  }

  function changeDeadline(value: number | null) {
    if (deadlineTarget === 'chain') {
      setChainDeadline(value);
      return;
    }
    if (deadlineTarget) {
      updateStep(deadlineTarget, { deadline: value });
    }
  }

  function changeTimer(value: SessionLength | null) {
    if (!timerTarget) return;
    updateStep(timerTarget, { minutes: value });
    haptics.select();
  }

  function save() {
    if (!canSave) return;
    setSubmitting(true);
    haptics.soft();

    const withDraft = draft.trim()
      ? [
          ...steps,
          {
            key: 'draft',
            id: null,
            title: draft.trim(),
            deadline: null,
            minutes: null,
            done: false,
            completedAt: null,
          },
        ]
      : steps;

    const tasks = withDraft
      .filter((step) => step.title.trim().length > 0)
      .map((step) => ({
        id: step.id ?? undefined,
        title: step.title.trim(),
        deadline: step.deadline,
        minutes: step.minutes,
        done: step.done,
        completedAt: step.completedAt,
      }));

    const input = {
      title: title.trim(),
      deadline: chainDeadline,
      tasks,
    };

    if (chain) {
      actions.saveChain(chain.id, input);
    } else {
      actions.addChain(input);
    }

    router.back();
  }

  const editingStep =
    deadlineTarget && deadlineTarget !== 'chain'
      ? steps.find((step) => step.key === deadlineTarget) ?? null
      : null;
  const editingValue = deadlineTarget === 'chain' ? chainDeadline : editingStep?.deadline ?? null;
  const timerStep = timerTarget
    ? steps.find((step) => step.key === timerTarget) ?? null
    : null;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
          <AppText variant="base" tone="muted">
            {isNew ? 'New chain' : 'Edit chain'}
          </AppText>
          <TextButton label="Save" onPress={save} disabled={!canSave} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <LineInput
              variant="title"
              value={title}
              onChangeText={(value) => setTitle(value.replace(/\n/g, ' '))}
              placeholder="Name the chain"
              autoFocus={isNew}
              maxLength={80}
              accessibilityLabel="Chain title"
              style={styles.titleInput}
            />

            <PressableScale
              onPress={() => {
                haptics.select();
                setDeadlineTarget('chain');
              }}
              accessibilityRole="button"
              accessibilityLabel="Chain deadline"
              style={[
                styles.deadlineRow,
                squircle(radii.card),
                depthStyle(scheme, 'card'),
                { backgroundColor: colors.node, borderColor: colors.border },
              ]}
              pressedStyle={styles.pressed}
            >
              <Icon name="calendar" size={18} color={colors.faint} />
              <View style={styles.deadlineText}>
                <AppText variant="cardTitle">Chain deadline</AppText>
                <AppText variant="base" tone="faint" style={styles.deadlineValue}>
                  {chainDeadline ? formatDeadlineQuiet(chainDeadline) : 'No deadline'}
                </AppText>
              </View>
              <Icon name="chevronRight" size={16} color={colors.faint} />
            </PressableScale>

            <View style={styles.stepsHead}>
              <AppText variant="section">Steps</AppText>
              {stepCount > 0 ? (
                <AppText variant="base" tone="faint">
                  {stepCount}
                </AppText>
              ) : null}
            </View>
            <AppText variant="base" tone="muted" style={styles.stepsCopy}>
              In order. One step shows at a time. Give a step its own timer if it needs
              longer or shorter.
            </AppText>

            {steps.map((step, index) => (
              <View
                key={step.key}
                style={[
                  styles.stepCard,
                  squircle(radii.card),
                  { backgroundColor: colors.node, borderColor: colors.border },
                ]}
              >
                <View style={styles.stepTop}>
                  <View
                    style={[
                      styles.stepIndex,
                      {
                        borderColor: step.done ? colors.accent : colors.borderStrong,
                        backgroundColor: step.done ? colors.accentSoft : 'transparent',
                      },
                    ]}
                  >
                    {step.done ? (
                      <Icon name="check" size={11} color={colors.accent} strokeWidth={2} />
                    ) : (
                      <AppText variant="base" tone="faint">
                        {index + 1}
                      </AppText>
                    )}
                  </View>
                  <TextInput
                    value={step.title}
                    onChangeText={(value) =>
                      updateStep(step.key, { title: value.replace(/\n/g, ' ') })
                    }
                    placeholder="The step"
                    placeholderTextColor={colors.faint}
                    selectionColor={colors.accent}
                    cursorColor={colors.accent}
                    multiline
                    maxLength={120}
                    accessibilityLabel={`Step ${index + 1}`}
                    style={[styles.stepInput, { color: step.done ? colors.dim : colors.strong }]}
                  />
                  <PressableScale
                    onPress={() => removeStep(step.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${step.title || `step ${index + 1}`}`}
                    style={styles.remove}
                    pressedStyle={styles.pressed}
                    scaleTo={0.88}
                  >
                    <Icon name="close" size={14} color={colors.faint} />
                  </PressableScale>
                </View>

                <View style={[styles.stepBottom, { borderTopColor: colors.border }]}>
                  <View style={styles.stepMeta}>
                    <PressableScale
                      onPress={() => {
                        haptics.select();
                        setTimerTarget(null);
                        setDeadlineTarget(step.key);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Deadline for ${step.title || `step ${index + 1}`}`}
                      style={styles.stepDeadline}
                      pressedStyle={styles.pressed}
                      scaleTo={0.96}
                    >
                      <Icon name="clock" size={14} color={colors.faint} />
                      <AppText variant="base" tone="faint" numberOfLines={1}>
                        {step.deadline ? formatDeadlineQuiet(step.deadline) : 'Add deadline'}
                      </AppText>
                    </PressableScale>

                    <PressableScale
                      onPress={() => {
                        haptics.select();
                        setDeadlineTarget(null);
                        setTimerTarget(step.key);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Timer for ${step.title || `step ${index + 1}`}`}
                      style={[
                        styles.stepTimer,
                        step.minutes
                          ? { backgroundColor: colors.accentSoft, borderColor: colors.accentSoft }
                          : { borderColor: colors.border },
                      ]}
                      pressedStyle={styles.pressed}
                      scaleTo={0.96}
                    >
                      <Icon
                        name="timer"
                        size={13}
                        color={step.minutes ? colors.accent : colors.faint}
                      />
                      <AppText variant="baseStrong" tone={step.minutes ? 'accent' : 'faint'}>
                        {step.minutes ? `${step.minutes} min` : 'Timer'}
                      </AppText>
                    </PressableScale>
                  </View>

                  <View style={styles.moveRow}>
                    {index > 0 ? (
                      <IconButton
                        name="arrowUp"
                        onPress={() => moveStep(step.key, -1)}
                        label="Move up"
                        size={40}
                        iconSize={14}
                        bordered={false}
                      />
                    ) : (
                      <View style={styles.moveSpacer} />
                    )}
                    {index < steps.length - 1 ? (
                      <IconButton
                        name="arrowDown"
                        onPress={() => moveStep(step.key, 1)}
                        label="Move down"
                        size={40}
                        iconSize={14}
                        bordered={false}
                      />
                    ) : (
                      <View style={styles.moveSpacer} />
                    )}
                  </View>
                </View>
              </View>
            ))}

            <View style={[styles.addCard, { borderColor: colors.borderStrong }]}>
              <View style={[styles.addCircle, { borderColor: colors.borderStrong }]}>
                <Icon name="plus" size={12} color={colors.muted} />
              </View>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Add a step"
                placeholderTextColor={colors.faint}
                selectionColor={colors.accent}
                cursorColor={colors.accent}
                returnKeyType="done"
                onSubmitEditing={addStep}
                maxLength={120}
                style={[styles.addInput, { color: colors.strong }]}
                accessibilityLabel="New step"
              />
              {draft.trim().length > 0 ? (
                <TextButton label="Add" onPress={addStep} />
              ) : null}
            </View>

            <Button
              label={isNew ? 'Create chain' : 'Save chain'}
              onPress={save}
              disabled={!canSave}
              style={styles.save}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet
        visible={deadlineTarget !== null}
        onClose={() => setDeadlineTarget(null)}
        title={deadlineTarget === 'chain' ? 'Chain deadline' : 'Step deadline'}
      >
        <DeadlinePicker value={editingValue} onChange={changeDeadline} />
        <Button
          label="Done"
          onPress={() => setDeadlineTarget(null)}
          style={styles.deadlineDone}
        />
      </BottomSheet>

      <BottomSheet
        visible={timerTarget !== null}
        onClose={() => setTimerTarget(null)}
        title="Step timer"
        description={timerStep?.title}
        scroll
      >
        <View style={styles.timerOptions}>
          <TimerOption
            title="Use session default"
            caption={`Follows your last-used length (${state.settings.lastDuration} min).`}
            selected={!timerStep?.minutes}
            onPress={() => changeTimer(null)}
          />
          {SESSION_LENGTHS.map((value) => (
            <TimerOption
              key={value}
              title={`${value} min`}
              caption={SESSION_CAPTIONS[value]}
              selected={timerStep?.minutes === value}
              onPress={() => changeTimer(value)}
            />
          ))}
        </View>
        <Button label="Done" onPress={() => setTimerTarget(null)} style={styles.deadlineDone} />
      </BottomSheet>
    </SafeAreaView>
  );
}

function TimerOption({
  title,
  caption,
  selected,
  onPress,
}: {
  title: string;
  caption: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, scheme } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${title}. ${caption}`}
      style={[
        styles.timerOption,
        squircle(radii.card),
        depthStyle(scheme, selected ? 'raised' : 'card'),
        {
          backgroundColor: selected ? colors.accentSoft : colors.panel,
          borderColor: selected ? colors.accent : colors.border,
        },
      ]}
      pressedStyle={styles.pressed}
      scaleTo={0.98}
    >
      <View style={styles.timerOptionText}>
        <AppText variant="bodyStrong" tone={selected ? 'accent' : 'strong'}>
          {title}
        </AppText>
        <AppText variant="base" tone="faint">
          {caption}
        </AppText>
      </View>
      {selected ? (
        <View style={[styles.timerCheck, { backgroundColor: colors.accent }]}>
          <Icon name="check" size={12} color={colors.onAccent} strokeWidth={2.2} />
        </View>
      ) : null}
    </PressableScale>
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
    paddingHorizontal: 22,
    paddingBottom: 48,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  titleInput: {
    marginTop: 24,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 62,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
    marginTop: 18,
  },
  deadlineText: {
    flex: 1,
    gap: 1,
  },
  deadlineValue: {
    marginTop: 1,
  },
  stepsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 34,
    minHeight: 28,
  },
  stepsCopy: {
    marginTop: 3,
  },
  stepCard: {
    borderWidth: 1,
    padding: 12,
    marginTop: 10,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInput: {
    flex: 1,
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 22,
    minHeight: 40,
    paddingTop: 9,
    paddingBottom: 5,
    paddingHorizontal: 0,
    textAlignVertical: 'top',
    includeFontPadding: false,
  },
  remove: {
    width: 40,
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  stepBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stepMeta: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  stepDeadline: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingRight: 4,
  },
  stepTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    ...squircle(999),
  },
  timerOptions: {
    gap: 8,
    marginTop: 14,
  },
  timerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  timerOptionText: {
    flex: 1,
    gap: 2,
  },
  timerCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moveSpacer: {
    width: 40,
    height: 40,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    marginTop: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.card,
    paddingHorizontal: 12,
  },
  addCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addInput: {
    flex: 1,
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 22,
    paddingVertical: 12,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  save: {
    marginTop: 30,
  },
  deadlineDone: {
    marginTop: 20,
    marginBottom: 4,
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
    opacity: 0.55,
  },
});
