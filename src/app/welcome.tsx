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
import { Icon, type IconName } from '@/components/Icon';
import { LineInput } from '@/components/LineInput';
import { Wordmark } from '@/components/Wordmark';
import { useHaptics } from '@/lib/haptics';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

export default function WelcomeScreen() {
  const { actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const [step, setStep] = useState<0 | 1>(0);
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canEnter = title.trim().length > 0 && !submitting;

  function enter() {
    if (!canEnter) return;
    setSubmitting(true);
    haptics.success();
    actions.addTask({ title, steps: [] });
    actions.completeOnboarding();
  }

  function skip() {
    if (submitting) return;
    setSubmitting(true);
    haptics.soft();
    actions.completeOnboarding();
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
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <View style={styles.top}>
              {step === 0 ? (
                <Wordmark size={22} />
              ) : (
                <IconButton
                  name="arrowLeft"
                  onPress={() => {
                    haptics.select();
                    setStep(0);
                  }}
                  label="Back"
                  size={40}
                />
              )}
              <AppText variant="base" tone="faint">
                0{step + 1} / 02
              </AppText>
            </View>

            {step === 0 ? (
              <View style={styles.hero}>
                <AppText variant="pageTitle">
                  Do one thing.{'\n'}Keep the day.
                </AppText>
                <AppText variant="body" tone="muted" style={styles.heroCopy}>
                  Ten focused minutes a day keeps the streak. A chain holds the few things that come
                  next.
                </AppText>

                <View
                  style={[
                    styles.features,
                    { backgroundColor: colors.node, borderColor: colors.border },
                  ]}
                >
                  <Feature
                    icon="flame"
                    title="Streak"
                    copy="Ten minutes a day keeps it alive."
                  />
                  <Feature
                    icon="today"
                    title="One thing"
                    copy="Only the current step stays in view."
                  />
                  <Feature
                    icon="chain"
                    title="Chains"
                    copy="A few things, in order."
                  />
                </View>
              </View>
            ) : (
              <View style={styles.form}>
                <AppText variant="pageTitle">Name one thing.</AppText>
                <AppText variant="body" tone="muted" style={styles.formCopy}>
                  You can add steps later. It can change.
                </AppText>
                <LineInput
                  variant="title"
                  value={title}
                  onChangeText={(value) => setTitle(value.replace(/\n/g, ' '))}
                  placeholder="The one thing"
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={enter}
                  maxLength={140}
                  accessibilityLabel="The one thing"
                  style={styles.input}
                />
              </View>
            )}

            <View style={styles.bottom}>
              {step === 0 ? (
                <>
                  <Button
                    label="Begin"
                    onPress={() => {
                      haptics.soft();
                      setStep(1);
                    }}
                  />
                  <AppText variant="base" tone="faint" style={styles.note}>
                    No account. No cloud.
                  </AppText>
                </>
              ) : (
                <>
                  <Button label="Start" onPress={enter} disabled={!canEnter} />
                  <TextButton
                    label="Choose later"
                    onPress={skip}
                    tone="muted"
                    style={styles.skip}
                    disabled={submitting}
                  />
                </>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Feature({
  icon,
  title,
  copy,
}: {
  icon: IconName;
  title: string;
  copy: string;
}) {
  const { colors } = useTheme();

  return (
    <View style={styles.feature}>
      <Icon name={icon} size={18} color={colors.accent} />
      <View style={styles.featureText}>
        <AppText variant="cardTitle">{title}</AppText>
        <AppText variant="base" tone="faint" style={styles.featureCopy}>
          {copy}
        </AppText>
      </View>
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
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 24,
  },
  inner: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  hero: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 40,
  },
  heroCopy: {
    marginTop: 18,
    maxWidth: 310,
  },
  features: {
    marginTop: 32,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 16,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 13,
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureCopy: {
    marginTop: 1,
  },
  form: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 48,
  },
  formCopy: {
    marginTop: 12,
  },
  input: {
    marginTop: 28,
  },
  bottom: {
    paddingTop: 12,
  },
  note: {
    textAlign: 'center',
    marginTop: 14,
  },
  skip: {
    alignSelf: 'center',
    marginTop: 14,
    marginBottom: 4,
  },
});
