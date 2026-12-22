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
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { SliderField } from '@/components/SliderField';
import {
  CHAIN_TEMPLATES,
  plannedChainMinutes,
  type ChainTemplate,
} from '@/lib/chainTemplates';
import { formatDeadlineQuiet } from '@/lib/deadline';
import { plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { newId } from '@/lib/ids';
import { SESSION_MAX, SESSION_MIN, SESSION_STEP } from '@/lib/practice';
import { useStore } from '@/store';
import type { SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { fonts } from '@/theme/tokens';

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
  const { id, title: initialTitleParam } = useLocalSearchParams<{
    id?: string;
    title?: string;
  }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const chain = id ? state.chains.find((item) => item.id === id) ?? null : null;
  const isNew = !id;

  const [title, setTitle] = useState(
    chain?.title ?? (typeof initialTitleParam === 'string' ? initialTitleParam : ''),
  );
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
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [deadlineTarget, setDeadlineTarget] = useState<'chain' | string | null>(null);
  const [timerTarget, setTimerTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filledSteps = steps.filter((step) => step.title.trim().length > 0);
  const stepCount = filledSteps.length + (draft.trim().length > 0 ? 1 : 0);
  const totalMinutes = plannedChainMinutes(filledSteps);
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

  function applyTemplate(template: ChainTemplate) {
    haptics.soft();
    setActiveTemplateId(template.id);
    setTitle(template.title);
    setSteps(
      template.steps.map((item) => ({
        key: newId('draft'),
        id: null,
        title: item.title,
        deadline: null,
        minutes: item.minutes,
        done: false,
        completedAt: null,
      })),
    );
    setDraft('');
  }

  function addStep() {
    const text = draft.trim();
    if (!text) return;
    setActiveTemplateId(null);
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
    if (timerTarget === key) setTimerTarget(null);
    if (deadlineTarget === key) setDeadlineTarget(null);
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
  const editingTimerStep = timerTarget
    ? steps.find((step) => step.key === timerTarget) ?? null
    : null;
  const timerValue = editingTimerStep
    ? editingTimerStep.minutes ?? state.settings.lastDuration
    : state.settings.lastDuration;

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
          <AppText variant="body" tone="muted">
            {isNew ? 'New chain' : 'Edit chain'}
          </AppText>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            {isNew ? (
              <ListGroup title="Start from" style={styles.firstGroup}>
                {CHAIN_TEMPLATES.map((template, index) => {
                  const selected = activeTemplateId === template.id;
                  const minutes = plannedChainMinutes(template.steps);
                  const meta = `${template.steps.length} ${plural(template.steps.length, 'step')}${
                    minutes > 0 ? ` · ${minutes} min` : ''
                  }`;
                  return (
                    <ListRow
                      key={template.id}
                      icon={template.icon}
                      label={template.title}
                      value={meta}
                      right={
                        selected ? (
                          <Icon name="check" size={18} color={colors.strong} strokeWidth={2} />
                        ) : undefined
                      }
                      onPress={() => applyTemplate(template)}
                      last={index === CHAIN_TEMPLATES.length - 1}
                    />
                  );
                })}
              </ListGroup>
            ) : null}

            <ListGroup title="Chain" style={isNew ? styles.group : styles.firstGroup}>
              <View
                style={[
                  styles.titleRow,
                  { borderBottomColor: colors.border },
                ]}
              >
                <TextInput
                  value={title}
                  onChangeText={(value) => {
                    setActiveTemplateId(null);
                    setTitle(value.replace(/\n/g, ' '));
                  }}
                  placeholder="Name your chain"
                  placeholderTextColor={colors.faint}
                  selectionColor={colors.accent}
                  cursorColor={colors.accent}
                  maxLength={80}
                  autoFocus={isNew && !initialTitleParam}
                  accessibilityLabel="Chain title"
                  style={[styles.titleInput, { color: colors.strong }]}
                />
              </View>
              <ListRow
                icon="calendar"
                label="Due"
                value={chainDeadline ? formatDeadlineQuiet(chainDeadline) : 'None'}
                onPress={() => {
                  haptics.select();
                  setDeadlineTarget('chain');
                }}
                showChevron
                last
              />
            </ListGroup>

            <View style={styles.sectionHead}>
              <AppText variant="eyebrow" tone="faint">
                STEPS
              </AppText>
              {stepCount > 0 ? (
                <AppText variant="base" tone="faint">
                  {stepCount} {plural(stepCount, 'step')}
                  {totalMinutes > 0 ? ` · ${totalMinutes} min` : ''}
                </AppText>
              ) : null}
            </View>

            {steps.length > 0 ? (
              <ListGroup>
                {steps.map((step, index) => (
                  <View
                    key={step.key}
                    style={[
                      styles.stepRow,
                      index < steps.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.stepTop}>
                      <View
                        style={[
                          styles.stepNumber,
                          squircle(8),
                          {
                            borderColor: step.done ? colors.strong : colors.borderStrong,
                            backgroundColor: step.done ? colors.strong : 'transparent',
                          },
                        ]}
                      >
                        {step.done ? (
                          <Icon name="check" size={12} color={colors.bg} strokeWidth={2.4} />
                        ) : (
                          <AppText variant="baseStrong" tone="faint">
                            {index + 1}
                          </AppText>
                        )}
                      </View>

                      <TextInput
                        value={step.title}
                        onChangeText={(value) =>
                          updateStep(step.key, { title: value.replace(/\n/g, ' ') })
                        }
                        placeholder={`Step ${index + 1}`}
                        placeholderTextColor={colors.faint}
                        selectionColor={colors.accent}
                        cursorColor={colors.accent}
                        multiline
                        maxLength={120}
                        accessibilityLabel={`Step ${index + 1}`}
                        style={[
                          styles.stepInput,
                          { color: step.done ? colors.dim : colors.strong },
                        ]}
                      />

                      <PressableScale
                        onPress={() => removeStep(step.key)}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${step.title || `step ${index + 1}`}`}
                        style={styles.remove}
                        pressedStyle={styles.pressed}
                        scaleTo={0.9}
                      >
                        <Icon name="close" size={15} color={colors.faint} />
                      </PressableScale>
                    </View>

                    <View style={styles.stepMeta}>
                      <PressableScale
                        onPress={() => {
                          haptics.select();
                          setTimerTarget(step.key);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Timer for ${step.title || `step ${index + 1}`}: ${
                          step.minutes
                            ? `${step.minutes} minutes`
                            : `default ${state.settings.lastDuration} minutes`
                        }`}
                        style={styles.metaButton}
                        pressedStyle={styles.pressed}
                        scaleTo={0.97}
                      >
                        <Icon
                          name="clock"
                          size={13}
                          color={step.minutes ? colors.strong : colors.faint}
                          strokeWidth={1.8}
                        />
                        <AppText variant="base" tone={step.minutes ? 'strong' : 'faint'}>
                          {step.minutes
                            ? `${step.minutes} min`
                            : `${state.settings.lastDuration} min default`}
                        </AppText>
                      </PressableScale>

                      <PressableScale
                        onPress={() => {
                          haptics.select();
                          setDeadlineTarget(step.key);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Due date for ${step.title || `step ${index + 1}`}`}
                        style={styles.metaButton}
                        pressedStyle={styles.pressed}
                        scaleTo={0.97}
                      >
                        <Icon
                          name="calendar"
                          size={13}
                          color={step.deadline ? colors.strong : colors.faint}
                          strokeWidth={1.8}
                        />
                        <AppText variant="base" tone={step.deadline ? 'strong' : 'faint'}>
                          {step.deadline ? formatDeadlineQuiet(step.deadline) : 'Due'}
                        </AppText>
                      </PressableScale>

                      <View style={styles.metaSpacer} />

                      {steps.length > 1 ? (
                        <View style={styles.moveRow}>
                          {index > 0 ? (
                            <IconButton
                              name="arrowUp"
                              onPress={() => moveStep(step.key, -1)}
                              label="Move step up"
                              size={28}
                              iconSize={13}
                            />
                          ) : null}
                          {index < steps.length - 1 ? (
                            <IconButton
                              name="arrowDown"
                              onPress={() => moveStep(step.key, 1)}
                              label="Move step down"
                              size={28}
                              iconSize={13}
                            />
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  </View>
                ))}
              </ListGroup>
            ) : null}

            <ListGroup style={styles.addGroup}>
              <View style={styles.addRow}>
                <Icon name="plus" size={16} color={colors.faint} strokeWidth={1.8} />
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={steps.length === 0 ? 'Add first step' : 'Add step'}
                  placeholderTextColor={colors.faint}
                  selectionColor={colors.accent}
                  cursorColor={colors.accent}
                  returnKeyType="done"
                  onSubmitEditing={addStep}
                  maxLength={120}
                  accessibilityLabel="New step"
                  style={[styles.addInput, { color: colors.strong }]}
                />
                {draft.trim().length > 0 ? (
                  <TextButton label="Add" onPress={addStep} />
                ) : null}
              </View>
            </ListGroup>

            <Button
              label={isNew ? 'Create chain' : 'Save changes'}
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
        title="Due date"
      >
        <DeadlinePicker value={editingValue} onChange={changeDeadline} />
        <Button
          label="Done"
          onPress={() => setDeadlineTarget(null)}
          style={styles.sheetDone}
        />
      </BottomSheet>

      <BottomSheet
        visible={timerTarget !== null}
        onClose={() => setTimerTarget(null)}
        title="Step timer"
      >
        {editingTimerStep ? (
          <>
            <SliderField
              label="Focus time"
              value={timerValue}
              min={SESSION_MIN}
              max={SESSION_MAX}
              step={SESSION_STEP}
              formatValue={(value) => `${value} min`}
              minLabel={`${SESSION_MIN} min`}
              maxLabel={`${SESSION_MAX} min`}
              accessibilityLabel="Step timer length"
              onChange={(value) => updateStep(editingTimerStep.key, { minutes: value })}
            />
            <View style={styles.timerFoot}>
              <TextButton
                label={`Use default (${state.settings.lastDuration} min)`}
                tone="muted"
                onPress={() => {
                  haptics.select();
                  updateStep(editingTimerStep.key, { minutes: null });
                }}
              />
            </View>
            <Button
              label="Done"
              onPress={() => setTimerTarget(null)}
              style={styles.sheetDone}
            />
          </>
        ) : null}
      </BottomSheet>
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
    paddingBottom: 48,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  firstGroup: {
    marginTop: 12,
  },
  group: {
    marginTop: 22,
  },
  titleRow: {
    minHeight: 56,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleInput: {
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontFamily: fonts.serif,
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.3,
    paddingVertical: 12,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 24,
    marginBottom: 8,
    paddingHorizontal: 4,
    minHeight: 22,
  },
  stepRow: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNumber: {
    width: 26,
    height: 26,
    marginTop: 3,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInput: {
    flex: 1,
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontFamily: fonts.medium,
    fontSize: 15.5,
    lineHeight: 22,
    minHeight: 32,
    paddingTop: 5,
    paddingBottom: 3,
    paddingHorizontal: 0,
    textAlignVertical: 'top',
    includeFontPadding: false,
  },
  remove: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    marginLeft: 36,
    minHeight: 30,
  },
  metaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 30,
    paddingRight: 8,
  },
  metaSpacer: {
    flex: 1,
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addGroup: {
    marginTop: 10,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  addInput: {
    flex: 1,
    outlineStyle: 'solid',
    outlineWidth: 0,
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 22,
    paddingVertical: 14,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  save: {
    marginTop: 28,
  },
  sheetDone: {
    marginTop: 20,
    marginBottom: 4,
  },
  timerFoot: {
    alignItems: 'center',
    marginTop: 10,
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
    opacity: 0.6,
  },
});
