import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type GestureResponderHandlers,
  type LayoutChangeEvent,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChainBlock } from '@/components/ChainBlock';
import { ChainGuideSheet } from '@/components/ChainGuideSheet';
import { useConfirm } from '@/components/ConfirmProvider';
import { DeadlinePicker } from '@/components/DeadlinePicker';
import { Icon } from '@/components/Icon';
import { OptionSheet } from '@/components/OptionSheet';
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
import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { useStore } from '@/store';
import type { ChainBlockKind, ChainCondition, SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { fonts, radii } from '@/theme/tokens';

type DraftStep = {
  key: string;
  id: string | null;
  title: string;
  deadline: number | null;
  minutes: SessionLength | null;
  done: boolean;
  completedAt: number | null;
  kind: ChainBlockKind;
  condition: ChainCondition | null;
};

const THRESHOLD_OPTIONS = [5, 10, 15, 20, 25, 30, 45, 60, 90] as const;
const ELSE_TIME_OPTIONS = [5, 10, 15, 20, 25, 30, 45] as const;
const BREAK_OPTIONS = [5, 10, 15, 20] as const;

type RulePickerState = {
  key: string;
  field: 'threshold' | 'then' | 'elseAction' | 'elseMinutes' | 'retryTarget';
} | null;

const NO_WEB_OUTLINE = (
  Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : null
) as unknown as TextStyle | null;

function defaultCondition(): ChainCondition {
  return {
    thresholdMinutes: 30,
    thenAction: 'next',
    elseAction: 'add_time',
    elseMinutes: 15,
    retryTarget: 'current',
  };
}

function summarizeCondition(cond: ChainCondition): string {
  const thenText = cond.thenAction === 'finish' ? 'Finish' : 'Next block';
  const elseText =
    cond.elseAction === 'break'
      ? `Break ${cond.elseMinutes}m`
      : cond.elseAction === 'retry'
        ? cond.retryTarget === 'previous'
          ? 'Retry previous'
          : 'Retry current'
        : `Add ${cond.elseMinutes}m`;
  return `If ≥ ${cond.thresholdMinutes}m → ${thenText}, else ${elseText}`;
}

export default function ChainEditorScreen() {
  const { id, title: initialTitleParam } = useLocalSearchParams<{
    id?: string;
    title?: string;
  }>();
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const { gutter, maxContentWidth, width } = useResponsive();
  const sideRailOutside = width >= 680;
  const haptics = useHaptics();
  const confirm = useConfirm();
  const keyboardHeight = useKeyboardHeight();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const blockYMap = useRef<Record<string, number>>({});
  const flowYRef = useRef(0);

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
      kind: task.kind ?? 'task',
      condition: task.condition ?? null,
    })),
  );
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [deadlineTarget, setDeadlineTarget] = useState<'chain' | string | null>(null);
  const [timerTarget, setTimerTarget] = useState<string | null>(null);
  const [rulePicker, setRulePicker] = useState<RulePickerState>(null);
  const [insertAfterIndex, setInsertAfterIndex] = useState<number | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  // Guide popup appears every time the user opens the Chain builder.
  const [guideOpen, setGuideOpen] = useState(true);

  const [initialFingerprint] = useState(() =>
    JSON.stringify({
      title: chain?.title ?? (typeof initialTitleParam === 'string' ? initialTitleParam : ''),
      deadline: chain?.deadline ?? null,
      tasks: (chain?.tasks ?? []).map((t) => ({
        title: t.title,
        deadline: t.deadline,
        minutes: t.minutes,
        kind: t.kind ?? 'task',
        condition: t.condition ?? null,
      })),
    }),
  );

  const currentFingerprint = JSON.stringify({
    title,
    deadline: chainDeadline,
    tasks: steps.map((t) => ({
      title: t.title,
      deadline: t.deadline,
      minutes: t.minutes,
      kind: t.kind,
      condition: t.condition,
    })),
  });

  const hasUnsaved =
    currentFingerprint !== initialFingerprint || draft.trim().length > 0;

  const filledSteps = steps.filter(
    (step) => step.kind === 'condition' || step.title.trim().length > 0,
  );
  const stepCount = filledSteps.length + (draft.trim().length > 0 ? 1 : 0);
  const totalMinutes = plannedChainMinutes(
    filledSteps.filter((step) => step.kind !== 'condition'),
  );
  const canSave = title.trim().length > 0 && stepCount > 0 && !submitting;

  function scrollBlockIntoView(blockKey: string) {
    const localY = blockYMap.current[blockKey];
    if (localY === undefined) return;
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, flowYRef.current + localY - 90),
        animated: true,
      });
    }, 120);
  }

  function scrollBottomIntoView() {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 160);
  }

  async function handleClose() {
    if (hasUnsaved) {
      haptics.select();
      const ok = await confirm({
        title: isNew ? 'Discard this chain?' : 'Discard changes?',
        message: 'Your unsaved blocks and edits will be lost.',
        primaryLabel: 'Discard',
        secondaryLabel: 'Keep editing',
        primaryStyle: 'danger',
      });
      if (!ok) return;
    }
    router.back();
  }

  if (id && !chain) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
        </View>
        <View style={styles.missing}>
          <AppText variant="pageTitle">This chain is gone.</AppText>
          <TextButton label="Close" onPress={() => router.back()} style={styles.missingLink} />
        </View>
      </SafeAreaView>
    );
  }

  async function applyTemplate(template: ChainTemplate) {
    if (activeTemplateId !== template.id && (title.trim().length > 0 || steps.length > 0)) {
      haptics.select();
      const ok = await confirm({
        title: `Use "${template.title}" starter?`,
        message: 'This will replace your current title and blocks.',
        primaryLabel: 'Replace',
        secondaryLabel: 'Keep mine',
        primaryStyle: 'danger',
      });
      if (!ok) return;
    }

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
        kind: 'task',
        condition: null,
      })),
    );
    setDraft('');
  }

  function makeBlock(kind: ChainBlockKind): DraftStep {
    const key = newId('draft');
    if (kind === 'condition') {
      const cond = defaultCondition();
      return {
        key,
        id: null,
        title: summarizeCondition(cond),
        deadline: null,
        minutes: null,
        done: false,
        completedAt: null,
        kind: 'condition',
        condition: cond,
      };
    }

    if (kind === 'break') {
      return {
        key,
        id: null,
        title: 'Take a break',
        deadline: null,
        minutes: 5,
        done: false,
        completedAt: null,
        kind: 'break',
        condition: null,
      };
    }

    return {
      key,
      id: null,
      title: '',
      deadline: null,
      minutes: state.settings.lastDuration,
      done: false,
      completedAt: null,
      kind: 'task',
      condition: null,
    };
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
        kind: 'task',
        condition: null,
      },
    ]);
    setDraft('');
    haptics.light();
    scrollBottomIntoView();
  }

  function insertBlock(kind: ChainBlockKind, afterIndex: number | null) {
    haptics.soft();
    setActiveTemplateId(null);
    const created = makeBlock(kind);
    setSteps((current) => {
      if (afterIndex === null || afterIndex < 0 || afterIndex >= current.length) {
        return [...current, created];
      }
      const next = [...current];
      next.splice(afterIndex + 1, 0, created);
      return next;
    });
    setSelectedKey(created.key);
    setInsertAfterIndex(null);
    if (afterIndex === null) {
      scrollBottomIntoView();
    } else {
      scrollBlockIntoView(created.key);
    }
  }

  function updateStep(key: string, patch: Partial<DraftStep>) {
    setSteps((current) =>
      current.map((step) => (step.key === key ? { ...step, ...patch } : step)),
    );
  }

  function updateCondition(key: string, patch: Partial<ChainCondition>) {
    haptics.select();
    setSteps((current) =>
      current.map((step) => {
        if (step.key !== key) return step;
        const nextCond = { ...(step.condition ?? defaultCondition()), ...patch };
        return {
          ...step,
          condition: nextCond,
          title: summarizeCondition(nextCond),
        };
      }),
    );
  }

  async function removeStep(key: string) {
    const target = steps.find((s) => s.key === key);
    if (target && (target.title.trim().length > 0 || target.kind === 'condition')) {
      haptics.select();
      const ok = await confirm({
        title: 'Remove this block?',
        message: target.title.trim() || undefined,
        primaryLabel: 'Remove',
        secondaryLabel: 'Keep',
        primaryStyle: 'danger',
      });
      if (!ok) return;
    }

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

  async function save() {
    if (!canSave) return;
    haptics.select();
    const ok = await confirm({
      title: isNew ? 'Create this chain?' : 'Save chain changes?',
      message: `${stepCount} ${plural(stepCount, 'block')}${
        totalMinutes > 0 ? ` · ${totalMinutes} min planned` : ''
      }`,
      primaryLabel: isNew ? 'Create' : 'Save',
      secondaryLabel: 'Keep editing',
    });
    if (!ok) return;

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
            kind: 'task' as const,
            condition: null,
          },
        ]
      : steps;

    const tasks = withDraft
      .filter((step) => step.kind === 'condition' || step.title.trim().length > 0)
      .map((step) => ({
        id: step.id ?? undefined,
        title:
          step.kind === 'condition' && step.condition
            ? summarizeCondition(step.condition)
            : step.title.trim(),
        deadline: step.deadline,
        minutes: step.minutes,
        done: step.done,
        completedAt: step.completedAt,
        kind: step.kind,
        condition: step.kind === 'condition' ? step.condition : null,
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

  const extraBottom =
    Platform.OS === 'android' && keyboardHeight > 0 ? keyboardHeight + 48 : 56;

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
            {isNew ? 'Build a chain' : 'Edit chain'}
          </AppText>
          <IconButton
            name="info"
            onPress={() => {
              haptics.select();
              setGuideOpen(true);
            }}
            label="How chains work"
            tone="muted"
            bordered={false}
          />
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          scrollEnabled={draggingKey === null}
          contentContainerStyle={[
            styles.scroll,
            { paddingHorizontal: gutter, paddingBottom: extraBottom },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, { maxWidth: Math.min(maxContentWidth, 600) }]}>
            {isNew ? (
              <View style={styles.templateSection}>
                <AppText variant="eyebrow" tone="faint" style={styles.templateHead}>
                  STARTERS
                </AppText>
                <View style={styles.templateGrid}>
                  {CHAIN_TEMPLATES.map((template) => {
                    const selected = activeTemplateId === template.id;
                    const minutes = plannedChainMinutes(template.steps);
                    return (
                      <PressableScale
                        key={template.id}
                        onPress={() => void applyTemplate(template)}
                        accessibilityRole="button"
                        accessibilityLabel={`Use ${template.title} template`}
                        style={[
                          styles.templateCard,
                          squircle(radii.card),
                          depthStyle(scheme, selected ? 'raised' : 'card'),
                          {
                            backgroundColor: selected ? colors.ink : colors.node,
                            borderColor: selected ? colors.ink : colors.border,
                          },
                        ]}
                        pressedStyle={styles.pressed}
                        scaleTo={0.96}
                      >
                        <View
                          style={[
                            styles.templateIcon,
                            { backgroundColor: selected ? colors.onInk : colors.tile },
                          ]}
                        >
                          <Icon
                            name={template.icon}
                            size={16}
                            color={selected ? colors.ink : colors.strong}
                            strokeWidth={2}
                          />
                        </View>
                        <View style={styles.templateText}>
                          <AppText
                            variant="cardTitle"
                            tone={selected ? 'onInk' : 'strong'}
                          >
                            {template.title}
                          </AppText>
                          <AppText
                            variant="base"
                            tone={selected ? 'onInk' : 'faint'}
                            style={selected ? styles.dimOnInk : undefined}
                          >
                            {template.steps.length} blocks{minutes > 0 ? ` · ${minutes}m` : ''}
                          </AppText>
                        </View>
                      </PressableScale>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <Card style={styles.capCard} depth="raised">
              <View style={styles.capTop}>
                <View style={[styles.capBadge, { backgroundColor: colors.tile }]}>
                  <Icon name="chain" size={12} color={colors.strong} strokeWidth={2.2} />
                  <AppText variant="eyebrow" tone="strong">
                    CHAIN
                  </AppText>
                </View>
                <PressableScale
                  onPress={() => {
                    haptics.select();
                    setDeadlineTarget('chain');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Chain due date"
                  style={[
                    styles.capDue,
                    squircle(radii.pill),
                    {
                      backgroundColor: chainDeadline ? colors.ink : colors.tile,
                    },
                  ]}
                  pressedStyle={styles.pressed}
                  scaleTo={0.95}
                >
                  <Icon
                    name="calendar"
                    size={12}
                    color={chainDeadline ? colors.onInk : colors.muted}
                    strokeWidth={2}
                  />
                  <AppText variant="label" tone={chainDeadline ? 'onInk' : 'muted'}>
                    {chainDeadline ? formatDeadlineQuiet(chainDeadline) : 'Due'}
                  </AppText>
                </PressableScale>
              </View>

              <TextInput
                value={title}
                onChangeText={(value) => {
                  setActiveTemplateId(null);
                  setTitle(value.replace(/\n/g, ' '));
                }}
                placeholder="Name your chain"
                placeholderTextColor={colors.faint}
                selectionColor={colors.strong}
                cursorColor={colors.strong}
                maxLength={80}
                accessibilityLabel="Chain title"
                style={[styles.titleInput, NO_WEB_OUTLINE, { color: colors.strong }]}
              />

              {stepCount > 0 ? (
                <View style={styles.capFoot}>
                  <View style={[styles.summaryPill, { backgroundColor: colors.tile }]}>
                    <AppText variant="label" tone="strong">
                      {stepCount} {plural(stepCount, 'block')}
                      {totalMinutes > 0 ? ` · ${totalMinutes} min` : ''}
                    </AppText>
                  </View>
                  {steps.length > 1 ? (
                    <AppText variant="label" tone="faint">
                      Drag grip to snap
                    </AppText>
                  ) : null}
                </View>
              ) : null}
            </Card>

            <View
              style={styles.flow}
              onLayout={(event) => {
                flowYRef.current = event.nativeEvent.layout.y;
              }}
            >
              {steps.map((step, index) => (
                <DraggableChainBlock
                  key={step.key}
                  step={step}
                  index={index}
                  total={steps.length}
                  retryLabel={(() => {
                    if (step.kind !== 'condition') return undefined;
                    const cond = step.condition ?? defaultCondition();
                    const doableBefore = steps
                      .map((s, idx) => ({ s, idx }))
                      .slice(0, index)
                      .filter(({ s }) => s.kind !== 'condition');
                    if (typeof cond.retryStepIndex === 'number') {
                      const pos = doableBefore.findIndex((d) => d.idx === cond.retryStepIndex);
                      if (pos >= 0) return `Step ${pos + 1}`;
                    }
                    if (cond.retryTarget === 'previous' && doableBefore.length >= 2) {
                      return 'Previous step';
                    }
                    return 'Current step';
                  })()}
                  defaultMinutes={state.settings.lastDuration}
                  sideRailOutside={sideRailOutside}
                  selected={selectedKey === step.key}
                  onSelect={() => setSelectedKey(step.key)}
                  isDragging={draggingKey === step.key}
                  offsetY={draggingKey === step.key ? dragOffsetY : 0}
                  onLayoutBlock={(event: LayoutChangeEvent) => {
                    blockYMap.current[step.key] = event.nativeEvent.layout.y;
                  }}
                  onFocusInput={() => {
                    setSelectedKey(step.key);
                    scrollBlockIntoView(step.key);
                  }}
                  onStartDrag={() => {
                    haptics.light();
                    setDraggingKey(step.key);
                    setDragOffsetY(0);
                  }}
                  onDragMove={(dy) => setDragOffsetY(dy)}
                  onEndDrag={() => {
                    setDraggingKey(null);
                    setDragOffsetY(0);
                  }}
                  onMove={(delta) => moveStep(step.key, delta)}
                  onChangeTitle={(value) => updateStep(step.key, { title: value })}
                  onOpenRulePicker={(field) => {
                    haptics.select();
                    setRulePicker({ key: step.key, field });
                  }}
                  onCycleBreak={(mins) => {
                    haptics.select();
                    updateStep(step.key, { minutes: mins });
                  }}
                  onInsertBelow={() => {
                    haptics.select();
                    setInsertAfterIndex(index);
                  }}
                  onRemove={() => void removeStep(step.key)}
                  onOpenTimer={() => {
                    haptics.select();
                    setTimerTarget(step.key);
                  }}
                  onOpenDeadline={() => {
                    haptics.select();
                    setDeadlineTarget(step.key);
                  }}
                />
              ))}

              <ChainBlock
                hasTopSocket={steps.length > 0}
                hasBottomStud={false}
                dashed
                style={styles.addBlockOuter}
              >
                <View style={styles.addRow}>
                  <View style={[styles.addBadge, { backgroundColor: colors.tile }]}>
                    <Icon name="plus" size={15} color={colors.strong} strokeWidth={2.3} />
                  </View>
                  <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    onFocus={scrollBottomIntoView}
                    placeholder={steps.length === 0 ? 'Snap first block' : 'Snap next block'}
                    placeholderTextColor={colors.faint}
                    selectionColor={colors.strong}
                    cursorColor={colors.strong}
                    returnKeyType="done"
                    onSubmitEditing={addStep}
                    maxLength={120}
                    accessibilityLabel="New step"
                    style={[styles.addInput, NO_WEB_OUTLINE, { color: colors.strong }]}
                  />
                  {draft.trim().length > 0 ? (
                    <PressableScale
                      onPress={addStep}
                      accessibilityRole="button"
                      accessibilityLabel="Snap block"
                      style={[
                        styles.addPill,
                        squircle(radii.pill),
                        { backgroundColor: colors.ink },
                      ]}
                      pressedStyle={styles.pressed}
                      scaleTo={0.94}
                    >
                      <AppText variant="label" tone="onInk">
                        Snap
                      </AppText>
                    </PressableScale>
                  ) : null}
                </View>
              </ChainBlock>
            </View>

            {/* Uniform neutral block palette (no misleading pre-highlighted button) */}
            <View style={styles.paletteSection}>
              <AppText variant="eyebrow" tone="faint" style={styles.paletteHead}>
                ADD BLOCK
              </AppText>
              <View style={styles.paletteRow}>
                <PalettePill
                  icon="task"
                  label="Task"
                  onPress={() => insertBlock('task', null)}
                />
                <PalettePill
                  icon="branch"
                  label="If / Else"
                  onPress={() => insertBlock('condition', null)}
                />
                <PalettePill
                  icon="clock"
                  label="Break"
                  onPress={() => insertBlock('break', null)}
                />
              </View>
            </View>

            <Button
              label={isNew ? 'Create chain' : 'Save changes'}
              right={stepCount > 0 ? `${stepCount} ${plural(stepCount, 'block')}` : undefined}
              onPress={() => void save()}
              disabled={!canSave}
              style={styles.save}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ChainGuideSheet visible={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* Insert block right below any chosen block */}
      <BottomSheet
        visible={insertAfterIndex !== null}
        onClose={() => setInsertAfterIndex(null)}
        title={
          insertAfterIndex !== null
            ? `Add below block ${insertAfterIndex + 1}`
            : 'Add block'
        }
      >
        <View style={styles.insertGrid}>
          <InsertOption
            icon="task"
            title="Task block"
            subtitle="One step to finish"
            onPress={() => insertBlock('task', insertAfterIndex)}
          />
          <InsertOption
            icon="branch"
            title="If / Else rule"
            subtitle="Branch by focus time"
            onPress={() => insertBlock('condition', insertAfterIndex)}
          />
          <InsertOption
            icon="clock"
            title="Break block"
            subtitle="Quick reset timer"
            onPress={() => insertBlock('break', insertAfterIndex)}
          />
        </View>
      </BottomSheet>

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
        title={editingTimerStep?.kind === 'break' ? 'Break timer' : 'Block timer'}
      >
        {editingTimerStep ? (
          <>
            <SliderField
              label={editingTimerStep.kind === 'break' ? 'Break time' : 'Focus time'}
              value={timerValue}
              min={editingTimerStep.kind === 'break' ? 1 : SESSION_MIN}
              max={SESSION_MAX}
              step={editingTimerStep.kind === 'break' ? 1 : SESSION_STEP}
              formatValue={(value) => `${value} min`}
              minLabel={editingTimerStep.kind === 'break' ? '1 min' : `${SESSION_MIN} min`}
              maxLabel={`${SESSION_MAX} min`}
              accessibilityLabel="Step timer length"
              onChange={(value) => updateStep(editingTimerStep.key, { minutes: value })}
            />
            <View style={styles.customMinRow}>
              <AppText variant="label" tone="muted">
                Exact minutes
              </AppText>
              <TextInput
                value={String(timerValue)}
                onChangeText={(raw) => {
                  const clean = raw.replace(/[^0-9]/g, '').slice(0, 2);
                  const n = Number(clean);
                  const minAllowed = editingTimerStep.kind === 'break' ? 1 : SESSION_MIN;
                  if (Number.isFinite(n) && n >= minAllowed && n <= SESSION_MAX) {
                    updateStep(editingTimerStep.key, { minutes: n });
                  }
                }}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                selectionColor={colors.strong}
                accessibilityLabel="Custom minutes"
                style={[
                  styles.customMinInput,
                  NO_WEB_OUTLINE,
                  { backgroundColor: colors.tile, color: colors.strong },
                ]}
              />
            </View>
            {editingTimerStep.kind !== 'break' ? (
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
            ) : null}
            <Button
              label="Done"
              onPress={() => setTimerTarget(null)}
              style={styles.sheetDone}
            />
          </>
        ) : null}
      </BottomSheet>

      {/* Dropdown OptionSheet pickers for If / Else block variables */}
      {(() => {
        const ruleStep = rulePicker
          ? steps.find((s) => s.key === rulePicker.key) ?? null
          : null;
        const cond = ruleStep?.condition ?? defaultCondition();
        if (!rulePicker || !ruleStep) return null;

        if (rulePicker.field === 'threshold') {
          return (
            <OptionSheet
              visible
              title="If I focus for at least…"
              value={cond.thresholdMinutes}
              options={THRESHOLD_OPTIONS.map((m) => ({
                value: m,
                label: `${m} min`,
              }))}
              customMinutes={{
                min: 1,
                max: 120,
                onApply: (m) => updateCondition(ruleStep.key, { thresholdMinutes: m }),
              }}
              onSelect={(v) => updateCondition(ruleStep.key, { thresholdMinutes: v })}
              onClose={() => setRulePicker(null)}
            />
          );
        }

        if (rulePicker.field === 'then') {
          return (
            <OptionSheet
              visible
              title="Then do…"
              value={cond.thenAction}
              options={[
                { value: 'next', label: 'Move to next', detail: 'Jump straight to the next block' },
                { value: 'finish', label: 'Finish chain', detail: 'Mark the chain complete' },
              ]}
              onSelect={(v) => updateCondition(ruleStep.key, { thenAction: v })}
              onClose={() => setRulePicker(null)}
            />
          );
        }

        if (rulePicker.field === 'elseAction') {
          return (
            <OptionSheet
              visible
              title="Otherwise…"
              value={cond.elseAction}
              options={[
                { value: 'add_time', label: 'Add time', detail: 'Extend the current timer' },
                { value: 'break', label: 'Take break', detail: 'Pause and recharge first' },
                { value: 'retry', label: 'Retry step', detail: 'Pick any step or block to run again' },
              ]}
              onSelect={(v) => updateCondition(ruleStep.key, { elseAction: v })}
              onClose={() => setRulePicker(null)}
            />
          );
        }

        if (rulePicker.field === 'elseMinutes') {
          return (
            <OptionSheet
              visible
              title={cond.elseAction === 'break' ? 'Break duration' : 'Extra time'}
              value={cond.elseMinutes}
              options={ELSE_TIME_OPTIONS.map((m) => ({
                value: m,
                label: `${m} min`,
              }))}
              customMinutes={{
                min: 1,
                max: 120,
                onApply: (m) => updateCondition(ruleStep.key, { elseMinutes: m }),
              }}
              onSelect={(v) => updateCondition(ruleStep.key, { elseMinutes: v })}
              onClose={() => setRulePicker(null)}
            />
          );
        }

        const ruleIdx = steps.findIndex((s) => s.key === ruleStep.key);
        const doableBefore = steps
          .map((s, idx) => ({ s, idx }))
          .slice(0, ruleIdx)
          .filter(({ s }) => s.kind !== 'condition');
        const selectedPos =
          typeof cond.retryStepIndex === 'number'
            ? doableBefore.findIndex((d) => d.idx === cond.retryStepIndex)
            : -1;
        const selectedStepNum = selectedPos >= 0 ? selectedPos + 1 : null;
        const isCurrentSelected =
          selectedStepNum === null &&
          (cond.retryTarget !== 'previous' || doableBefore.length < 2);
        const isPreviousSelected =
          selectedStepNum === null &&
          cond.retryTarget === 'previous' &&
          doableBefore.length >= 2;
        const pickedEntry = selectedPos >= 0 ? doableBefore[selectedPos] : null;
        const pickedLabel = pickedEntry
          ? pickedEntry.s.title.trim() ||
            (pickedEntry.s.kind === 'break' ? 'Break' : `Step ${selectedStepNum}`)
          : null;

        return (
          <BottomSheet
            visible
            title="Which step to retry?"
            onClose={() => setRulePicker(null)}
          >
            <View style={styles.retrySheet}>
              <PressableScale
                onPress={() => {
                  haptics.select();
                  updateCondition(ruleStep.key, { retryTarget: 'current', retryStepIndex: null });
                  setRulePicker(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isCurrentSelected }}
                scaleTo={0.98}
                style={[
                  styles.retryRow,
                  squircle(radii.row),
                  {
                    backgroundColor: isCurrentSelected ? colors.ink : colors.panel,
                    borderColor: isCurrentSelected ? colors.ink : colors.border,
                  },
                ]}
              >
                <View style={styles.retryRowCopy}>
                  <AppText variant="cardTitle" tone={isCurrentSelected ? 'onInk' : 'strong'}>
                    Current step
                  </AppText>
                  <AppText
                    variant="base"
                    tone={isCurrentSelected ? 'onInk' : 'muted'}
                    style={isCurrentSelected ? styles.dimOnInk : undefined}
                  >
                    Repeat the step you just ran
                  </AppText>
                </View>
                {isCurrentSelected ? (
                  <Icon name="check" size={16} color={colors.onInk} strokeWidth={2.5} />
                ) : null}
              </PressableScale>

              {doableBefore.length >= 2 ? (
                <PressableScale
                  onPress={() => {
                    haptics.select();
                    updateCondition(ruleStep.key, { retryTarget: 'previous', retryStepIndex: null });
                    setRulePicker(null);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isPreviousSelected }}
                  scaleTo={0.98}
                  style={[
                    styles.retryRow,
                    squircle(radii.row),
                    {
                      backgroundColor: isPreviousSelected ? colors.ink : colors.panel,
                      borderColor: isPreviousSelected ? colors.ink : colors.border,
                    },
                  ]}
                >
                  <View style={styles.retryRowCopy}>
                    <AppText variant="cardTitle" tone={isPreviousSelected ? 'onInk' : 'strong'}>
                      Previous step
                    </AppText>
                    <AppText
                      variant="base"
                      tone={isPreviousSelected ? 'onInk' : 'muted'}
                      style={isPreviousSelected ? styles.dimOnInk : undefined}
                    >
                      Go back one step and run it again
                    </AppText>
                  </View>
                  {isPreviousSelected ? (
                    <Icon name="check" size={16} color={colors.onInk} strokeWidth={2.5} />
                  ) : null}
                </PressableScale>
              ) : null}

              {doableBefore.length >= 1 ? (
                <View style={styles.retryNumSection}>
                  <View style={styles.retryNumHead}>
                    <AppText variant="eyebrow" tone="faint">
                      PICK STEP NUMBER
                    </AppText>
                    <AppText variant="label" tone="faint">
                      1–{doableBefore.length}
                    </AppText>
                  </View>
                  <View style={styles.retryNumGrid}>
                    {doableBefore.map((entry, pos) => {
                      const num = pos + 1;
                      const active = selectedStepNum === num;
                      return (
                        <PressableScale
                          key={entry.s.key}
                          onPress={() => {
                            haptics.select();
                            updateCondition(ruleStep.key, {
                              retryTarget: pos === doableBefore.length - 1 ? 'current' : 'previous',
                              retryStepIndex: entry.idx,
                            });
                            setRulePicker(null);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={`Retry step ${num}`}
                          scaleTo={0.92}
                          style={[
                            styles.retryNumChip,
                            squircle(14),
                            {
                              backgroundColor: active ? colors.ink : colors.tile,
                              borderColor: active ? colors.ink : colors.borderStrong,
                            },
                          ]}
                        >
                          <AppText variant="baseStrong" tone={active ? 'onInk' : 'strong'}>
                            {num}
                          </AppText>
                        </PressableScale>
                      );
                    })}
                  </View>
                  {pickedLabel ? (
                    <AppText variant="label" tone="muted" numberOfLines={1}>
                      Step {selectedStepNum}: {pickedLabel}
                    </AppText>
                  ) : null}
                </View>
              ) : (
                <AppText variant="base" tone="faint" style={styles.retryEmptyNote}>
                  Add a task or break above this rule to pick a step number.
                </AppText>
              )}
            </View>
          </BottomSheet>
        );
      })()}
    </SafeAreaView>
  );
}

function PalettePill({
  icon,
  label,
  onPress,
}: {
  icon: 'task' | 'branch' | 'clock';
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Add ${label} block`}
      style={[
        styles.palettePill,
        squircle(radii.pill),
        { backgroundColor: colors.node, borderColor: colors.borderStrong },
      ]}
      pressedStyle={styles.pressed}
      scaleTo={0.95}
    >
      <Icon name={icon} size={14} color={colors.strong} strokeWidth={2} />
      <AppText variant="label" tone="strong">
        {label}
      </AppText>
    </PressableScale>
  );
}

function InsertOption({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: 'task' | 'branch' | 'clock';
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[
        styles.insertRow,
        squircle(radii.row),
        { backgroundColor: colors.panel, borderColor: colors.border },
      ]}
      pressedStyle={styles.pressed}
      scaleTo={0.97}
    >
      <View style={[styles.insertIcon, { backgroundColor: colors.tile }]}>
        <Icon name={icon} size={16} color={colors.strong} strokeWidth={2.1} />
      </View>
      <View style={styles.insertText}>
        <AppText variant="cardTitle">{title}</AppText>
        <AppText variant="base" tone="muted">
          {subtitle}
        </AppText>
      </View>
      <Icon name="plus" size={16} color={colors.faint} strokeWidth={2.2} />
    </PressableScale>
  );
}

function DraggableChainBlock({
  step,
  index,
  total,
  retryLabel,
  defaultMinutes,
  sideRailOutside,
  selected,
  onSelect,
  isDragging,
  offsetY,
  onLayoutBlock,
  onFocusInput,
  onStartDrag,
  onDragMove,
  onEndDrag,
  onMove,
  onChangeTitle,
  onOpenRulePicker,
  onCycleBreak,
  onInsertBelow,
  onRemove,
  onOpenTimer,
  onOpenDeadline,
}: {
  step: DraftStep;
  index: number;
  total: number;
  retryLabel?: string;
  defaultMinutes: number;
  sideRailOutside: boolean;
  selected: boolean;
  onSelect: () => void;
  isDragging: boolean;
  offsetY: number;
  onLayoutBlock: (event: LayoutChangeEvent) => void;
  onFocusInput: () => void;
  onStartDrag: () => void;
  onDragMove: (dy: number) => void;
  onEndDrag: () => void;
  onMove: (delta: number) => void;
  onChangeTitle: (value: string) => void;
  onOpenRulePicker: (
    field: 'threshold' | 'then' | 'elseAction' | 'elseMinutes' | 'retryTarget',
  ) => void;
  onCycleBreak: (minutes: number) => void;
  onInsertBelow: () => void;
  onRemove: () => void;
  onOpenTimer: () => void;
  onOpenDeadline: () => void;
}) {
  const { colors } = useTheme();
  const accumRef = useRef(0);
  const heightRef = useRef(112);
  const callbacks = useRef({ onStartDrag, onDragMove, onEndDrag, onMove });
  const [panHandlers, setPanHandlers] = useState<GestureResponderHandlers | undefined>(undefined);

  // Selected block action rail: + on top, trash bin directly below.
  const sideActionRail =
    sideRailOutside && selected ? (
      <View style={styles.sideRail}>
        <PressableScale
          onPress={onInsertBelow}
          accessibilityRole="button"
          accessibilityLabel={`Add block below block ${index + 1}`}
          scaleTo={0.9}
          style={[
            styles.sideRailOrb,
            { backgroundColor: colors.node, borderColor: colors.borderStrong },
          ]}
        >
          <Icon name="plus" size={16} color={colors.strong} strokeWidth={2.4} />
        </PressableScale>
        <PressableScale
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Delete block ${index + 1}`}
          scaleTo={0.9}
          style={[
            styles.sideRailOrb,
            { backgroundColor: colors.node, borderColor: colors.borderStrong },
          ]}
        >
          <Icon name="trash" size={15} color={colors.strong} strokeWidth={2.1} />
        </PressableScale>
      </View>
    ) : null;

  useEffect(() => {
    callbacks.current = { onStartDrag, onDragMove, onEndDrag, onMove };
  });

  function handleLayout(event: LayoutChangeEvent) {
    heightRef.current = event.nativeEvent.layout.height;
    onLayoutBlock(event);
  }

  useEffect(() => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        accumRef.current = 0;
        callbacks.current.onStartDrag();
      },
      onPanResponderMove: (_evt, gesture) => {
        const swapUnit = Math.max(82, heightRef.current);
        const shifted = gesture.dy - accumRef.current;
        if (shifted > swapUnit * 0.52) {
          accumRef.current += swapUnit;
          callbacks.current.onMove(1);
          callbacks.current.onDragMove(gesture.dy - accumRef.current);
        } else if (shifted < -swapUnit * 0.52) {
          accumRef.current -= swapUnit;
          callbacks.current.onMove(-1);
          callbacks.current.onDragMove(gesture.dy - accumRef.current);
        } else {
          callbacks.current.onDragMove(shifted);
        }
      },
      onPanResponderRelease: () => {
        accumRef.current = 0;
        callbacks.current.onEndDrag();
      },
      onPanResponderTerminate: () => {
        accumRef.current = 0;
        callbacks.current.onEndDrag();
      },
    });
    setPanHandlers(responder.panHandlers);
  }, []);

  if (step.kind === 'condition') {
    const cond = step.condition ?? defaultCondition();

    return (
      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => {
          onSelect();
          return false;
        }}
        style={[
          styles.blockHoverWrap,
          isDragging
            ? { zIndex: 40, transform: [{ translateY: offsetY }, { scale: 1.03 }] }
            : undefined,
        ]}
      >
        <ChainBlock
          hasTopSocket={index > 0}
          hasBottomStud
          variant="condition"
          selected={selected}
          dragging={isDragging}
          dragHandlers={total > 1 ? panHandlers : undefined}
        >
          {/* Plain-English visual rule card with dropdown sheets */}
          <View style={styles.ruleTop}>
            <View style={[styles.ruleIconBox, { backgroundColor: colors.tile }]}>
              <Icon name="branch" size={14} color={colors.strong} strokeWidth={2.2} />
            </View>
            <AppText variant="baseStrong" tone="strong" style={styles.ruleSentence}>
              If I focus for
            </AppText>
            <PressableScale
              onPress={() => onOpenRulePicker('threshold')}
              accessibilityRole="button"
              accessibilityLabel={`Threshold ${cond.thresholdMinutes} minutes`}
              style={[styles.condChip, squircle(radii.pill), { backgroundColor: colors.ink }]}
              scaleTo={0.94}
            >
              <AppText variant="label" tone="onInk">
                {cond.thresholdMinutes} min
              </AppText>
              <Icon name="chevronDown" size={12} color={colors.onInk} strokeWidth={2.4} />
            </PressableScale>
            <View style={styles.metaSpacer} />
            {!sideRailOutside && selected ? (
              <>
                <IconButton
                  name="plus"
                  onPress={onInsertBelow}
                  label="Insert block below"
                  tone="muted"
                  size={28}
                  iconSize={14}
                  bordered={false}
                />
                <IconButton
                  name="trash"
                  onPress={onRemove}
                  label="Remove rule block"
                  tone="muted"
                  size={28}
                  iconSize={14}
                  bordered={false}
                />
              </>
            ) : null}
          </View>

          <View style={[styles.branchBox, { borderTopColor: colors.border }]}>
            <View style={styles.branchRow}>
              <View style={[styles.branchDot, { backgroundColor: colors.strong }]}>
                <Icon name="check" size={10} color={colors.bg} strokeWidth={2.6} />
              </View>
              <AppText variant="base" tone="muted" style={styles.branchWord}>
                Then
              </AppText>
              <PressableScale
                onPress={() => onOpenRulePicker('then')}
                accessibilityRole="button"
                accessibilityLabel="Choose then action"
                style={[styles.condChip, squircle(radii.pill), { backgroundColor: colors.tile }]}
                scaleTo={0.94}
              >
                <AppText variant="label" tone="strong">
                  {cond.thenAction === 'finish' ? 'Finish chain' : 'Move to next'}
                </AppText>
                <Icon name="chevronDown" size={12} color={colors.muted} strokeWidth={2.2} />
              </PressableScale>
            </View>

            <View style={styles.branchRow}>
              <View style={[styles.branchDot, { backgroundColor: colors.tile, borderColor: colors.borderStrong, borderWidth: 1 }]}>
                <Icon name="arrowRight" size={10} color={colors.strong} strokeWidth={2.4} />
              </View>
              <AppText variant="base" tone="muted" style={styles.branchWord}>
                Otherwise
              </AppText>
              <PressableScale
                onPress={() => onOpenRulePicker('elseAction')}
                accessibilityRole="button"
                accessibilityLabel="Choose otherwise action"
                style={[styles.condChip, squircle(radii.pill), { backgroundColor: colors.tile }]}
                scaleTo={0.94}
              >
                <AppText variant="label" tone="strong">
                  {cond.elseAction === 'break'
                    ? 'Take break'
                    : cond.elseAction === 'retry'
                      ? 'Retry step'
                      : 'Add time'}
                </AppText>
                <Icon name="chevronDown" size={12} color={colors.muted} strokeWidth={2.2} />
              </PressableScale>
              {cond.elseAction !== 'retry' ? (
                <PressableScale
                  onPress={() => onOpenRulePicker('elseMinutes')}
                  accessibilityRole="button"
                  accessibilityLabel="Choose otherwise minutes"
                  style={[
                    styles.condChip,
                    squircle(radii.pill),
                    {
                      backgroundColor: colors.node,
                      borderColor: colors.borderStrong,
                      borderWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                  scaleTo={0.94}
                >
                  <AppText variant="label" tone="strong">
                    +{cond.elseMinutes}m
                  </AppText>
                  <Icon name="chevronDown" size={12} color={colors.muted} strokeWidth={2.2} />
                </PressableScale>
              ) : (
                <PressableScale
                  onPress={() => onOpenRulePicker('retryTarget')}
                  accessibilityRole="button"
                  accessibilityLabel="Choose retry step target"
                  style={[
                    styles.condChip,
                    squircle(radii.pill),
                    {
                      backgroundColor: colors.node,
                      borderColor: colors.borderStrong,
                      borderWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                  scaleTo={0.94}
                >
                  <AppText variant="label" tone="strong">
                    {retryLabel ?? 'Current step'}
                  </AppText>
                  <Icon name="chevronDown" size={12} color={colors.muted} strokeWidth={2.2} />
                </PressableScale>
              )}
            </View>
          </View>
        </ChainBlock>
        {sideActionRail}
      </View>
    );
  }

  if (step.kind === 'break') {
    const mins = step.minutes ?? 5;
    const isCustomBreak = !BREAK_OPTIONS.includes(mins as (typeof BREAK_OPTIONS)[number]);
    return (
      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => {
          onSelect();
          return false;
        }}
        style={[
          styles.blockHoverWrap,
          isDragging
            ? { zIndex: 40, transform: [{ translateY: offsetY }, { scale: 1.03 }] }
            : undefined,
        ]}
      >
        <ChainBlock
          hasTopSocket={index > 0}
          hasBottomStud
          variant="break"
          selected={selected}
          dragging={isDragging}
          dragHandlers={total > 1 ? panHandlers : undefined}
        >
          <View style={styles.boxTop}>
            <View style={[styles.breakBadge, { backgroundColor: colors.ink }]}>
              <Icon name="clock" size={13} color={colors.onInk} strokeWidth={2.2} />
            </View>
            <AppText variant="cardTitle" style={styles.breakTitle}>
              Break
            </AppText>
            {!sideRailOutside && selected ? (
              <>
                <IconButton
                  name="plus"
                  onPress={onInsertBelow}
                  label="Insert block below"
                  tone="muted"
                  size={28}
                  iconSize={14}
                  bordered={false}
                />
                <IconButton
                  name="trash"
                  onPress={onRemove}
                  label="Remove break block"
                  tone="muted"
                  size={28}
                  iconSize={14}
                  bordered={false}
                />
              </>
            ) : null}
          </View>

          <View style={styles.breakOptions}>
            {BREAK_OPTIONS.map((option) => {
              const selected = mins === option;
              return (
                <PressableScale
                  key={option}
                  onPress={() => onCycleBreak(option)}
                  accessibilityRole="button"
                  accessibilityLabel={`${option} minute break`}
                  style={[
                    styles.metaPill,
                    squircle(radii.pill),
                    {
                      backgroundColor: selected ? colors.ink : colors.node,
                    },
                  ]}
                  scaleTo={0.94}
                >
                  <AppText variant="label" tone={selected ? 'onInk' : 'muted'}>
                    {option}m
                  </AppText>
                </PressableScale>
              );
            })}
            <PressableScale
              onPress={onOpenTimer}
              accessibilityRole="button"
              accessibilityLabel="Custom break timer"
              style={[
                styles.metaPill,
                squircle(radii.pill),
                {
                  backgroundColor: isCustomBreak ? colors.ink : colors.node,
                  borderColor: isCustomBreak ? colors.ink : colors.borderStrong,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
              scaleTo={0.94}
            >
              <AppText variant="label" tone={isCustomBreak ? 'onInk' : 'strong'}>
                {isCustomBreak ? `${mins}m` : 'Custom'}
              </AppText>
              <Icon
                name="chevronDown"
                size={11}
                color={isCustomBreak ? colors.onInk : colors.muted}
                strokeWidth={2.2}
              />
            </PressableScale>
          </View>
        </ChainBlock>
        {sideActionRail}
      </View>
    );
  }

  return (
    <View
      onLayout={handleLayout}
      onStartShouldSetResponder={() => {
        onSelect();
        return false;
      }}
      style={[
        styles.blockHoverWrap,
        isDragging
          ? {
              zIndex: 40,
              transform: [{ translateY: offsetY }, { scale: 1.03 }],
            }
          : undefined,
      ]}
    >
      <ChainBlock
        hasTopSocket={index > 0}
        hasBottomStud
        done={step.done}
        selected={selected}
        dragging={isDragging}
        dragHandlers={total > 1 ? panHandlers : undefined}
      >
        <View style={styles.boxTop}>
          <View
            style={[
              styles.stepNumber,
              {
                borderColor: step.done ? colors.strong : colors.borderStrong,
                backgroundColor: step.done ? colors.strong : colors.tile,
              },
            ]}
          >
            {step.done ? (
              <Icon name="check" size={13} color={colors.bg} strokeWidth={2.4} />
            ) : (
              <AppText variant="baseStrong" tone="strong">
                {index + 1}
              </AppText>
            )}
          </View>

          <TextInput
            value={step.title}
            onChangeText={(value) => onChangeTitle(value.replace(/\n/g, ' '))}
            onFocus={onFocusInput}
            placeholder={`Block ${index + 1}`}
            placeholderTextColor={colors.faint}
            selectionColor={colors.strong}
            cursorColor={colors.strong}
            multiline
            maxLength={120}
            accessibilityLabel={`Block ${index + 1}`}
            style={[
              styles.stepInput,
              NO_WEB_OUTLINE,
              { color: step.done ? colors.dim : colors.strong },
            ]}
          />

          {!sideRailOutside && selected ? (
            <>
              <IconButton
                name="plus"
                onPress={onInsertBelow}
                label={`Insert block below ${step.title || `block ${index + 1}`}`}
                tone="muted"
                size={28}
                iconSize={14}
                bordered={false}
              />
              <IconButton
                name="trash"
                onPress={onRemove}
                label={`Remove ${step.title || `block ${index + 1}`}`}
                tone="muted"
                size={28}
                iconSize={14}
                bordered={false}
              />
            </>
          ) : null}
        </View>

        <View style={[styles.boxMeta, { borderTopColor: colors.border }]}>
          <PressableScale
            onPress={onOpenTimer}
            accessibilityRole="button"
            accessibilityLabel={`Timer for ${step.title || `block ${index + 1}`}`}
            style={[
              styles.metaPill,
              squircle(radii.pill),
              { backgroundColor: step.minutes ? colors.ink : colors.tile },
            ]}
            pressedStyle={styles.pressed}
            scaleTo={0.95}
          >
            <Icon
              name="clock"
              size={12}
              color={step.minutes ? colors.onInk : colors.muted}
              strokeWidth={2}
            />
            <AppText variant="label" tone={step.minutes ? 'onInk' : 'muted'}>
              {step.minutes ? `${step.minutes}m` : `${defaultMinutes}m`}
            </AppText>
          </PressableScale>

          <PressableScale
            onPress={onOpenDeadline}
            accessibilityRole="button"
            accessibilityLabel={`Due date for ${step.title || `block ${index + 1}`}`}
            style={[
              styles.metaPill,
              squircle(radii.pill),
              { backgroundColor: step.deadline ? colors.ink : colors.tile },
            ]}
            pressedStyle={styles.pressed}
            scaleTo={0.95}
          >
            <Icon
              name="calendar"
              size={12}
              color={step.deadline ? colors.onInk : colors.muted}
              strokeWidth={2}
            />
            <AppText variant="label" tone={step.deadline ? 'onInk' : 'muted'}>
              {step.deadline ? formatDeadlineQuiet(step.deadline) : 'Due'}
            </AppText>
          </PressableScale>

          <View style={styles.metaSpacer} />

          {total > 1 ? (
            <View style={styles.moveRow}>
              {index > 0 ? (
                <IconButton
                  name="arrowUp"
                  onPress={() => onMove(-1)}
                  label="Move block up"
                  size={28}
                  iconSize={13}
                  bordered={false}
                />
              ) : null}
              {index < total - 1 ? (
                <IconButton
                  name="arrowDown"
                  onPress={() => onMove(1)}
                  label="Move block down"
                  size={28}
                  iconSize={13}
                  bordered={false}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </ChainBlock>
      {sideActionRail}
    </View>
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
    paddingBottom: 56,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
    paddingTop: 10,
  },
  templateSection: {
    marginBottom: 18,
  },
  templateHead: {
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  templateCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 140,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  templateIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateText: {
    flex: 1,
    gap: 1,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  capCard: {
    padding: 18,
    marginBottom: 16,
    gap: 10,
  },
  capTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  capBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  capDue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  titleInput: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    paddingVertical: 4,
  },
  capFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  flow: {
    gap: 0,
  },
  boxTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  stepInput: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 4,
  },
  boxMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  metaSpacer: {
    flex: 1,
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ruleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ruleIconBox: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleSentence: {
    fontSize: 14,
  },
  branchBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  branchDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchWord: {
    width: 72,
    fontSize: 13,
  },
  condChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  breakBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  breakTitle: {
    flex: 1,
  },
  breakOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  addBlockOuter: {
    marginTop: 2,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addInput: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: 4,
  },
  addPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  paletteSection: {
    marginTop: 18,
    gap: 8,
  },
  paletteHead: {
    paddingHorizontal: 2,
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  palettePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  insertGrid: {
    gap: 8,
    paddingBottom: 6,
  },
  insertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  insertIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insertText: {
    flex: 1,
    gap: 1,
  },
  save: {
    marginTop: 22,
  },
  sheetDone: {
    marginTop: 16,
  },
  retrySheet: {
    gap: 8,
    paddingBottom: 8,
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  retryRowCopy: {
    flex: 1,
    gap: 1,
  },
  retryNumSection: {
    marginTop: 6,
    gap: 10,
  },
  retryNumHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  retryNumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  retryNumChip: {
    width: 46,
    height: 46,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryEmptyNote: {
    marginTop: 4,
    paddingHorizontal: 2,
  },
  timerFoot: {
    alignItems: 'center',
    marginTop: 8,
  },
  customMinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  customMinInput: {
    width: 68,
    height: 40,
    borderRadius: 12,
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 20,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    paddingHorizontal: 6,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  blockHoverWrap: {
    position: 'relative',
  },
  sideRail: {
    position: 'absolute',
    right: -46,
    top: '50%',
    marginTop: -38,
    gap: 8,
    zIndex: 20,
  },
  sideRailOrb: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 24,
  },
  missingLink: {
    marginTop: 4,
  },
  pressed: {
    opacity: 0.7,
  },
});
