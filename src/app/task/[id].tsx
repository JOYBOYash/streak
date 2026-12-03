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
import { IconButton, TextButton } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { LineInput } from '@/components/LineInput';
import { PressableScale } from '@/components/PressableScale';
import { useHaptics } from '@/lib/haptics';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { fonts, radii } from '@/theme/tokens';

export default function TaskEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const isNew = id === 'new';
  const task = isNew ? null : state.tasks.find((item) => item.id === id) ?? null;

  const [title, setTitle] = useState(task?.title ?? '');
  const [draft, setDraft] = useState('');
  const [newSteps, setNewSteps] = useState<string[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canSave = title.trim().length > 0 && !submitting;
  const stepCount = isNew ? newSteps.length : task?.steps.length ?? 0;

  function addDraft() {
    const text = draft.trim();
    if (!text) return;
    if (isNew) {
      setNewSteps((current) => [...current, text]);
    } else if (task) {
      actions.addStep(task.id, text);
    }
    setDraft('');
    haptics.light();
  }

  function save() {
    const text = title.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    haptics.soft();

    if (isNew) {
      const created = actions.addTask({ title: text, steps: newSteps });
      actions.setFocusTask(created.id);
    } else if (task) {
      actions.updateTask(task.id, { title: text });
    }

    router.back();
  }

  if (!isNew && !task) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
        </View>
        <View style={styles.missing}>
          <AppText variant="pageTitle">This thing is gone.</AppText>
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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
          <AppText variant="base" tone="muted">
            {isNew ? 'New thing' : 'Edit thing'}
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
              onChangeText={(text) => setTitle(text.replace(/\n/g, ' '))}
              placeholder="The one thing"
              autoFocus={isNew}
              multiline
              maxLength={140}
              accessibilityLabel="Task title"
              style={styles.titleInput}
            />

            <View style={styles.stepsHead}>
              <AppText variant="section">Steps</AppText>
              {stepCount > 0 ? (
                <AppText variant="base" tone="faint">
                  {stepCount}
                </AppText>
              ) : null}
            </View>
            <AppText variant="base" tone="muted" style={styles.stepsCopy}>
              Small enough to start.
            </AppText>

            {stepCount > 0 ? (
              <View style={[styles.stepList, { borderColor: colors.border }]}>
                {isNew
                  ? newSteps.map((step, index) => (
                      <StepRow
                        key={`${step}-${index}`}
                        title={step}
                        first={index === 0}
                        onRemove={() =>
                          setNewSteps((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                      />
                    ))
                  : task?.steps.map((step, index) => (
                      <StepRow
                        key={step.id}
                        title={step.title}
                        first={index === 0}
                        done={step.done}
                        onToggle={() => {
                          if (!task) return;
                          actions.toggleStep(task.id, step.id);
                          haptics.light();
                        }}
                        onRemove={() => {
                          if (!task) return;
                          actions.removeStep(task.id, step.id);
                          haptics.light();
                        }}
                      />
                    ))}
              </View>
            ) : null}

            <View style={[styles.addRow, { borderColor: colors.border }]}>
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
                onSubmitEditing={addDraft}
                style={[styles.addInput, { color: colors.strong }]}
                accessibilityLabel="New step"
              />
              {draft.trim().length > 0 ? (
                <TextButton label="Add" onPress={addDraft} />
              ) : null}
            </View>

            {!isNew && task ? (
              <TextButton
                label="Delete thing"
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
        title="Delete this thing?"
        message="Its steps will go too. Sessions already kept stay in your streak."
        primaryLabel="Delete thing"
        primaryStyle="danger"
        secondaryLabel="Keep thing"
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

function StepRow({
  title,
  first = false,
  done = false,
  onToggle,
  onRemove,
}: {
  title: string;
  first?: boolean;
  done?: boolean;
  onToggle?: () => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.stepRow,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
      ]}
    >
      <PressableScale
        onPress={onToggle}
        disabled={!onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={title}
        hitSlop={8}
        style={styles.checkTarget}
        scaleTo={0.9}
      >
        <View
          style={[
            styles.stepCircle,
            {
              borderColor: done ? colors.accent : colors.borderStrong,
              backgroundColor: done ? colors.accent : 'transparent',
            },
          ]}
        >
          {done ? <Icon name="check" size={10} color={colors.onAccent} strokeWidth={2} /> : null}
        </View>
      </PressableScale>

      <AppText
        variant="base"
        tone={done ? 'faint' : 'text'}
        numberOfLines={2}
        style={[styles.stepTitle, done && styles.stepDone]}
      >
        {title}
      </AppText>

      <PressableScale
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${title}`}
        style={styles.remove}
        pressedStyle={styles.pressed}
        scaleTo={0.88}
      >
        <Icon name="close" size={14} color={colors.faint} />
      </PressableScale>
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
    marginTop: 26,
    minHeight: 76,
  },
  stepsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 38,
    minHeight: 28,
  },
  stepsCopy: {
    marginTop: 3,
  },
  stepList: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingVertical: 8,
  },
  checkTarget: {
    width: 32,
    height: 40,
    justifyContent: 'center',
  },
  stepCircle: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    flex: 1,
  },
  stepDone: {
    textDecorationLine: 'line-through',
  },
  remove: {
    width: 40,
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    marginTop: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.card,
    paddingHorizontal: 14,
  },
  addCircle: {
    width: 19,
    height: 19,
    borderRadius: 10,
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
  delete: {
    alignSelf: 'center',
    marginTop: 48,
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
