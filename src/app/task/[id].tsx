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
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { LineInput } from '@/components/LineInput';
import { ListGroup, ListRow } from '@/components/List';
import { plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { useStore } from '@/store';
import { useTheme } from '@/theme';

export default function TaskEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const isNew = id === 'new';
  const task = isNew ? null : state.tasks.find((item) => item.id === id) ?? null;

  const [title, setTitle] = useState(task?.title ?? '');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canSave = title.trim().length > 0 && !submitting;
  const legacyStepCount = task?.steps.length ?? 0;

  function save() {
    const text = title.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    haptics.soft();

    if (isNew) {
      const created = actions.addTask({ title: text, steps: [] });
      actions.setFocusTask(created.id);
    } else if (task) {
      actions.updateTask(task.id, { title: text });
    }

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
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close" />
          <AppText variant="body" tone="muted">
            {isNew ? 'New task' : 'Edit task'}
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
            <LineInput
              variant="title"
              value={title}
              onChangeText={(text) => setTitle(text.replace(/\n/g, ' '))}
              placeholder="One thing"
              autoFocus={isNew}
              multiline
              maxLength={140}
              accessibilityLabel="Task title"
              style={styles.titleInput}
            />

            <ListGroup title="More" style={styles.convertGroup}>
              <ListRow
                icon="chain"
                label="Turn into a chain"
                detail={
                  legacyStepCount > 0
                    ? `${legacyStepCount} ${plural(legacyStepCount, 'step')}`
                    : undefined
                }
                onPress={turnIntoChain}
                showChevron
                last
              />
            </ListGroup>

            <Button
              label={isNew ? 'Add task' : 'Save changes'}
              onPress={save}
              disabled={!canSave}
              style={styles.save}
            />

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
  titleInput: {
    marginTop: 18,
    minHeight: 96,
  },
  convertGroup: {
    marginTop: 22,
  },
  save: {
    marginTop: 28,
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
});
