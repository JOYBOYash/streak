import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedFlame, FLAME_ORANGE } from '@/components/AnimatedFlame';
import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { ChallengeBadge } from '@/components/ChallengeBadge';
import {
  ChallengeCelebration,
  type CelebrationMode,
} from '@/components/ChallengeCelebration';
import { ChallengeInviteSheet } from '@/components/ChallengeInviteSheet';
import { ChallengePoster, ChallengeShareSheet } from '@/components/ChallengeShareCard';
import { useConfirm } from '@/components/ConfirmProvider';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import {
  CHALLENGE_TOTAL_DAYS,
  QUITTERS_DAY,
  getChallengeSummary,
} from '@/lib/challenge';
import {
  CHALLENGE_BADGES,
  currentBadgeTier,
  newlyUnlockedBadge,
  type ChallengeBadgeTier,
} from '@/lib/challengeBadges';
import { addDays, dayKey, formatShortDate } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';

const WEEKS = [
  { label: 'WEEK 1', badgeId: 'novice' as const, days: [1, 2, 3, 4, 5, 6, 7] },
  { label: 'WEEK 2 · JAN 12 WALL', badgeId: 'breaker' as const, days: [8, 9, 10, 11, 12, 13, 14] },
  { label: 'WEEK 3 · FINISH', badgeId: 'legend' as const, days: [15, 16, 17, 18, 19, 20, 21] },
];

export default function ChallengeScreen() {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const { gutter, maxContentWidth } = useResponsive();
  const haptics = useHaptics();
  const confirm = useConfirm();
  const [now] = useState(() => Date.now());
  const [shareOpen, setShareOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [celebration, setCelebration] = useState<{
    mode: CelebrationMode;
    tier: ChallengeBadgeTier;
    dayNumber: number;
  } | null>(null);

  const challenge = state.challenge?.active ? state.challenge : null;

  if (!challenge) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: '#0e0e0e' }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" />
        </View>
        <ChallengeInviteSheet
          visible
          onJoin={(resolution) => {
            actions.joinChallenge(resolution);
          }}
          onDismiss={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const summary = getChallengeSummary(challenge, now);
  const activeTier = currentBadgeTier(summary.checkedCount);
  const stampLabel = summary.smashed
    ? '#CHALLENGESMASHER'
    : summary.todayEntry?.dayNumber === QUITTERS_DAY
      ? '#OUTLASTEDJAN12'
      : activeTier.tag;

  function triggerCheckInResult(uri: string | null) {
    if (!challenge) return;
    const checkNow = Date.now();
    const prevCount = summary.checkedCount;
    const wasYesterdayLogged = challenge.checkIns.some(
      (c) => c.dayKey === dayKey(addDays(checkNow, -1)),
    );
    const nextCount = summary.completedToday ? prevCount : prevCount + 1;
    actions.logChallengeCheckIn(uri, checkNow);

    const unlocked = newlyUnlockedBadge(prevCount, nextCount);
    const tierToShow = unlocked ?? currentBadgeTier(nextCount);
    const mode: CelebrationMode =
      nextCount >= CHALLENGE_TOTAL_DAYS
        ? 'smashed'
        : unlocked
          ? 'unlock'
          : prevCount > 0 && !wasYesterdayLogged && !summary.completedToday
            ? 'back_on_track'
            : 'daily';

    haptics.success();
    setCelebration({
      mode,
      tier: tierToShow,
      dayNumber: summary.todayEntry?.dayNumber ?? summary.currentDay,
    });
  }

  async function takeSelfie(source: 'camera' | 'library') {
    if (capturing) return;
    setCapturing(true);
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            'Camera needed',
            'Allow camera access to snap your daily check-in selfie, or pick from photos.',
          );
          setCapturing(false);
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          cameraType: ImagePicker.CameraType.front,
          allowsEditing: true,
          aspect: [4, 5],
          quality: 0.72,
          base64: Platform.OS === 'web',
        });
        if (!res.canceled && res.assets[0]) {
          const asset = res.assets[0];
          const uri =
            Platform.OS === 'web' && asset.base64
              ? `data:image/jpeg;base64,${asset.base64}`
              : asset.uri;
          triggerCheckInResult(uri);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Photos needed', 'Allow photo access to pick a check-in picture.');
          setCapturing(false);
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 5],
          quality: 0.72,
          base64: Platform.OS === 'web',
        });
        if (!res.canceled && res.assets[0]) {
          const asset = res.assets[0];
          const uri =
            Platform.OS === 'web' && asset.base64
              ? `data:image/jpeg;base64,${asset.base64}`
              : asset.uri;
          triggerCheckInResult(uri);
        }
      }
    } catch {
      Alert.alert(
        'Camera unavailable',
        'Could not open the camera here. You can pick a photo or log without one.',
      );
    } finally {
      setCapturing(false);
    }
  }

  async function handleLeave() {
    const ok = await confirm({
      title: 'Leave Outlast Jan 12?',
      message: 'Your challenge check-ins and badges will be cleared.',
      primaryLabel: 'Leave',
      secondaryLabel: 'Stay in',
      primaryStyle: 'danger',
    });
    if (!ok) return;
    actions.leaveChallenge();
    router.back();
  }

  return (
    <>
      <SafeAreaView
        style={[styles.safe, { backgroundColor: '#0e0e0e' }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={[styles.topBar, { paddingHorizontal: gutter }]}>
          <IconButton name="arrowLeft" onPress={() => router.back()} label="Back" tone="onInk" bordered={false} />
          <View style={styles.headerCenter}>
            <AnimatedFlame size={15} active />
            <AppText variant="baseStrong" style={{ color: '#f5f5f5' }}>
              Outlast Jan 12
            </AppText>
          </View>
          {summary.todayEntry ? (
            <IconButton
              name="share"
              label="Share check-in"
              tone="onInk"
              bordered={false}
              onPress={() => {
                haptics.soft();
                setShareOpen(true);
              }}
            />
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scroll, { paddingHorizontal: gutter }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, { maxWidth: Math.min(maxContentWidth, 560) }]}>
            {/* Dark-ember Hero Card with Clean 3×7 Weekly Timeline */}
            <View
              style={[
                styles.heroCard,
                squircle(26),
                { borderColor: 'rgba(255, 107, 26, 0.24)' },
              ]}
            >
              <View style={styles.heroTop}>
                <View style={styles.eventPill}>
                  <AnimatedFlame size={13} active />
                  <AppText variant="eyebrow" style={{ color: '#ffd2af', fontSize: 10 }}>
                    {summary.phase === 'prelaunch'
                      ? `STARTS JAN 1 · ${summary.daysToStart}D`
                      : summary.smashed
                        ? '21 / 21 COMPLETE'
                        : `DAY ${summary.currentDay} OF ${CHALLENGE_TOTAL_DAYS}`}
                  </AppText>
                </View>
                <AppText variant="label" style={styles.heroStreak}>
                  {summary.streak}d streak
                </AppText>
              </View>

              <AppText variant="taskTitle" style={styles.heroResolution}>
                {challenge.resolution}
              </AppText>

              {/* Clean 3 even 7-day rows (zero awkward orphan wrap!) */}
              <View style={styles.weeksWrap}>
                {WEEKS.map((wk) => {
                  const badge = CHALLENGE_BADGES.find((b) => b.id === wk.badgeId)!;
                  const unlocked = summary.checkedCount >= badge.minDays;
                  return (
                    <View key={wk.label} style={styles.weekBlock}>
                      <View style={styles.weekHead}>
                        <AppText
                          variant="eyebrow"
                          style={{
                            fontSize: 9.5,
                            color: wk.badgeId === 'breaker'
                              ? FLAME_ORANGE
                              : 'rgba(245, 245, 245, 0.56)',
                          }}
                        >
                          {wk.label}
                        </AppText>
                        <ChallengeBadge tier={badge} size={18} locked={!unlocked} />
                      </View>
                      <View style={styles.weekRow7}>
                        {wk.days.map((day) => {
                          const done = summary.checkedDaySet.has(day);
                          const isWall = day === QUITTERS_DAY;
                          const isTodaySlot =
                            !summary.completedToday && day === summary.currentDay;
                          return (
                            <View
                              key={day}
                              style={[
                                styles.dayCircle,
                                {
                                  backgroundColor: done
                                    ? isWall
                                      ? FLAME_ORANGE
                                      : '#f5f5f5'
                                    : isTodaySlot
                                      ? 'rgba(255, 107, 26, 0.24)'
                                      : 'rgba(255, 255, 255, 0.06)',
                                  borderColor: isWall
                                    ? FLAME_ORANGE
                                    : isTodaySlot
                                      ? '#f5f5f5'
                                      : 'transparent',
                                  borderWidth: isWall || isTodaySlot ? 1.5 : 0,
                                },
                              ]}
                            >
                              {done ? (
                                <Icon
                                  name="check"
                                  size={13}
                                  color={isWall ? '#ffffff' : '#121212'}
                                  strokeWidth={2.8}
                                />
                              ) : (
                                <AppText
                                  variant="label"
                                  style={{
                                    fontSize: 10.5,
                                    color: isWall
                                      ? FLAME_ORANGE
                                      : isTodaySlot
                                        ? '#ffffff'
                                        : 'rgba(245,245,245,0.52)',
                                  }}
                                >
                                  {day}
                                </AppText>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>

              <View style={styles.heroFoot}>
                <AppText variant="label" style={styles.heroFootMuted}>
                  {summary.checkedCount}/{CHALLENGE_TOTAL_DAYS} logged
                </AppText>
                <AppText
                  variant="label"
                  style={{ color: summary.beatQuittersDay ? FLAME_ORANGE : 'rgba(245,245,245,0.75)' }}
                >
                  {summary.smashed
                    ? 'Legend unlocked'
                    : summary.beatQuittersDay
                      ? 'Past Jan 12'
                      : `${Math.max(0, QUITTERS_DAY - summary.checkedCount)} to beat Jan 12`}
                </AppText>
              </View>
            </View>

            {/* Camera check-in or today's stamped poster */}
            {summary.todayEntry ? (
              <View style={styles.todayDoneWrap}>
                <ChallengePoster
                  photoUri={summary.todayEntry.photoUri}
                  dayNumber={summary.todayEntry.dayNumber}
                  streak={summary.streak}
                  resolution={challenge.resolution}
                  checkedCount={summary.checkedCount}
                  stampLabel={stampLabel}
                />

                <View style={styles.doneActions}>
                  <Button
                    label="Share card"
                    variant="inverted"
                    icon={<Icon name="share" size={16} color={colors.strong} strokeWidth={2.2} />}
                    onPress={() => {
                      haptics.soft();
                      setShareOpen(true);
                    }}
                  />
                  <TextButton
                    label="Retake selfie"
                    tone="onInk"
                    onPress={() => void takeSelfie('camera')}
                    style={{ opacity: 0.72 }}
                  />
                </View>
              </View>
            ) : (
              <View style={[styles.checkInCard, squircle(24)]}>
                <View style={styles.camCircle}>
                  <Icon name="camera" size={24} color="#f5f5f5" strokeWidth={2} />
                </View>
                <AppText variant="cardTitle" style={{ color: '#f5f5f5', textAlign: 'center' }}>
                  {summary.phase === 'prelaunch'
                    ? 'Try a practice check-in'
                    : `Snap your Day ${summary.currentDay} selfie`}
                </AppText>
                <AppText variant="base" style={styles.checkInSub}>
                  {summary.phase === 'prelaunch'
                    ? 'Starts Jan 1. Test the stamp & unlock celebration now.'
                    : 'We stamp your day, streak, and earned badge right onto your photo.'}
                </AppText>

                <View style={styles.checkInBtns}>
                  <Button
                    label={capturing ? 'Opening camera…' : 'Take selfie'}
                    variant="inverted"
                    icon={<Icon name="camera" size={16} color="#121212" strokeWidth={2.2} />}
                    disabled={capturing}
                    onPress={() => void takeSelfie('camera')}
                  />
                  <View style={styles.altRow}>
                    <TextButton
                      label="Pick photo"
                      tone="onInk"
                      onPress={() => void takeSelfie('library')}
                    />
                    <TextButton
                      label="Log without photo"
                      tone="onInk"
                      onPress={() => triggerCheckInResult(null)}
                      style={{ opacity: 0.65 }}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Earned Badges & Stamps Shelf */}
            <View style={styles.badgesSection}>
              <View style={styles.sectionRow}>
                <AppText variant="section" style={{ color: '#f5f5f5' }}>
                  Badges & Stamps
                </AppText>
                <AppText variant="label" style={styles.heroFootMuted}>
                  {CHALLENGE_BADGES.filter((b) => summary.checkedCount >= b.minDays).length}/5 earned
                </AppText>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.badgesScroll}
              >
                {CHALLENGE_BADGES.map((tier) => {
                  const unlocked = summary.checkedCount >= tier.minDays;
                  return (
                    <PressableScale
                      key={tier.id}
                      onPress={() => {
                        if (!unlocked) return;
                        haptics.soft();
                        setCelebration({
                          mode: tier.id === 'legend' ? 'smashed' : 'unlock',
                          tier,
                          dayNumber: summary.todayEntry?.dayNumber ?? summary.currentDay,
                        });
                      }}
                      scaleTo={0.95}
                      style={[
                        styles.badgeCard,
                        squircle(20),
                        {
                          borderColor: unlocked ? tier.accent : 'rgba(255,255,255,0.08)',
                        },
                      ]}
                    >
                      <ChallengeBadge tier={tier} size={52} locked={!unlocked} />
                      <AppText
                        variant="label"
                        style={{ color: unlocked ? '#f5f5f5' : 'rgba(245,245,245,0.45)' }}
                      >
                        {tier.name}
                      </AppText>
                      <AppText
                        variant="label"
                        style={{
                          fontSize: 9.5,
                          color: unlocked ? tier.accentLight : 'rgba(245,245,245,0.38)',
                        }}
                      >
                        {unlocked ? tier.tag : `Day ${tier.minDays}`}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </ScrollView>
            </View>

            {/* Past check-ins strip */}
            {summary.sortedCheckIns.length > 0 ? (
              <View style={styles.badgesSection}>
                <AppText variant="section" style={{ color: '#f5f5f5' }}>
                  Check-ins
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.badgesScroll}
                >
                  {summary.sortedCheckIns.map((entry) => (
                    <PressableScale
                      key={entry.dayKey}
                      onPress={() => {
                        haptics.select();
                        setShareOpen(true);
                      }}
                      scaleTo={0.95}
                      style={[styles.thumbCard, squircle(18)]}
                    >
                      {entry.photoUri ? (
                        <Image
                          source={{ uri: entry.photoUri }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                        />
                      ) : null}
                      <View style={styles.thumbOverlay}>
                        <AppText variant="label" style={{ color: '#f5f5f5', fontSize: 11 }}>
                          D{entry.dayNumber}
                        </AppText>
                        <AppText
                          variant="label"
                          style={{ color: 'rgba(245,245,245,0.75)', fontSize: 9.5 }}
                        >
                          {formatShortDate(entry.completedAt)}
                        </AppText>
                      </View>
                    </PressableScale>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <TextButton
              label="Leave challenge"
              tone="onInk"
              onPress={() => void handleLeave()}
              style={styles.leaveBtn}
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <ChallengeCelebration
        visible={celebration !== null}
        mode={celebration?.mode ?? 'daily'}
        dayNumber={celebration?.dayNumber ?? summary.currentDay}
        streak={summary.streak}
        tier={celebration?.tier ?? activeTier}
        checkedDays={summary.checkedDaySet}
        onShare={() => {
          setCelebration(null);
          setShareOpen(true);
        }}
        onClose={() => setCelebration(null)}
      />

      <ChallengeShareSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        photoUri={summary.todayEntry?.photoUri ?? summary.sortedCheckIns[0]?.photoUri ?? null}
        dayNumber={summary.todayEntry?.dayNumber ?? summary.currentDay}
        streak={summary.streak}
        resolution={challenge.resolution}
        checkedCount={summary.checkedCount}
        stampLabel={stampLabel}
      />

      {/* keep Card import clean? remove if unused below */}
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    minHeight: 54,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    gap: 18,
    paddingTop: 8,
  },
  heroCard: {
    backgroundColor: '#161616',
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 107, 26, 0.16)',
  },
  heroStreak: {
    color: 'rgba(245, 245, 245, 0.7)',
    fontVariant: ['tabular-nums'],
  },
  heroResolution: {
    color: '#f5f5f5',
  },
  weeksWrap: {
    gap: 12,
    marginTop: 2,
  },
  weekBlock: {
    gap: 6,
  },
  weekHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  weekRow7: {
    flexDirection: 'row',
    gap: 6,
  },
  dayCircle: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroFootMuted: {
    color: 'rgba(245, 245, 245, 0.56)',
    fontVariant: ['tabular-nums'],
  },
  todayDoneWrap: {
    gap: 14,
  },
  doneActions: {
    alignItems: 'center',
    gap: 8,
  },
  checkInCard: {
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  camCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255, 107, 26, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  checkInSub: {
    color: 'rgba(245, 245, 245, 0.68)',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  checkInBtns: {
    marginTop: 12,
    alignItems: 'center',
    gap: 10,
  },
  altRow: {
    flexDirection: 'row',
    gap: 18,
  },
  badgesSection: {
    gap: 10,
    marginTop: 2,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  badgesScroll: {
    gap: 10,
    paddingVertical: 2,
  },
  badgeCard: {
    width: 106,
    backgroundColor: '#161616',
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 5,
  },
  thumbCard: {
    width: 82,
    height: 102,
    backgroundColor: '#181818',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  thumbOverlay: {
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    gap: 1,
  },
  leaveBtn: {
    alignSelf: 'center',
    marginTop: 6,
    opacity: 0.55,
  },
});
