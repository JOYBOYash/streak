import { useRef, useState, type ComponentRef } from 'react';
import { Image, Platform, Share, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { CHALLENGE_TOTAL_DAYS, QUITTERS_DAY } from '@/lib/challenge';
import { currentBadgeTier } from '@/lib/challengeBadges';
import { useHaptics } from '@/lib/haptics';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { AnimatedFlame, FLAME_ORANGE } from './AnimatedFlame';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ChallengeStamp } from './ChallengeBadge';
import { Icon } from './Icon';

let ViewShotComp: typeof import('react-native-view-shot').default | null = null;
let captureRefFn: typeof import('react-native-view-shot').captureRef | null = null;
let SharingMod: typeof import('expo-sharing') | null = null;

if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const vs = require('react-native-view-shot');
    ViewShotComp = vs.default;
    captureRefFn = vs.captureRef;
  } catch {
    ViewShotComp = null;
    captureRefFn = null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    SharingMod = require('expo-sharing');
  } catch {
    SharingMod = null;
  }
}

export function ChallengePoster({
  photoUri,
  dayNumber,
  streak,
  resolution,
  checkedCount,
  stampLabel,
}: {
  photoUri: string | null;
  dayNumber: number;
  streak: number;
  resolution: string;
  checkedCount: number;
  stampLabel: string;
}) {
  return (
    <View style={[styles.poster, squircle(26)]}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#121212' }]} />
      )}

      {/* Smooth dark top & bottom vignette so stamped copy pops over any selfie */}
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#000000" stopOpacity={photoUri ? '0.62' : '0.2'} />
            <Stop offset="45%" stopColor="#000000" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="botScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
            <Stop offset="45%" stopColor="#000000" stopOpacity={photoUri ? '0.55' : '0.18'} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={photoUri ? '0.9' : '0.6'} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="36%" fill="url(#topScrim)" />
        <Rect x="0" y="42%" width="100%" height="58%" fill="url(#botScrim)" />
      </Svg>

      {/* Top badges */}
      <View style={styles.posterTop}>
        <View style={styles.eventBadge}>
          <AnimatedFlame size={13} active />
          <AppText variant="eyebrow" style={styles.whiteText}>
            OUTLAST JAN 12
          </AppText>
        </View>
        <View style={styles.dayBadge}>
          <AppText variant="label" style={styles.dayBadgeText}>
            DAY {dayNumber}/{CHALLENGE_TOTAL_DAYS}
          </AppText>
        </View>
      </View>

      {/* Bottom viral stamp overlay with earned faceted badge emblem */}
      <View style={styles.posterBottom}>
        <View style={styles.stampRow}>
          <ChallengeStamp
            tier={currentBadgeTier(checkedCount)}
            label={stampLabel}
            compact
          />
        </View>

        <AppText variant="taskTitleSmall" style={styles.resolutionText} numberOfLines={2}>
          {resolution}
        </AppText>

        <View style={styles.streakMeta}>
          <View style={styles.streakPair}>
            <AnimatedFlame size={16} active />
            <AppText variant="baseStrong" style={styles.whiteText}>
              {streak} {streak === 1 ? 'day' : 'days'} streak
            </AppText>
          </View>
          <AppText variant="label" style={styles.mutedWhite}>
            {checkedCount}/{CHALLENGE_TOTAL_DAYS} logged
          </AppText>
        </View>

        {/* 21-day progress dots (Day 12 highlighted) */}
        <View style={styles.dotBar}>
          {Array.from({ length: CHALLENGE_TOTAL_DAYS }, (_, idx) => {
            const num = idx + 1;
            const lit = num <= checkedCount;
            const isWall = num === QUITTERS_DAY;
            return (
              <View
                key={num}
                style={[
                  styles.barSeg,
                  {
                    height: isWall ? 8 : 5,
                    backgroundColor: lit
                      ? isWall
                        ? FLAME_ORANGE
                        : '#f5f5f5'
                      : isWall
                        ? 'rgba(255, 107, 26, 0.45)'
                        : 'rgba(255, 255, 255, 0.25)',
                  },
                ]}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function ChallengeShareSheet({
  visible,
  onClose,
  photoUri,
  dayNumber,
  streak,
  resolution,
  checkedCount,
  stampLabel,
}: {
  visible: boolean;
  onClose: () => void;
  photoUri: string | null;
  dayNumber: number;
  streak: number;
  resolution: string;
  checkedCount: number;
  stampLabel: string;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const shotRef = useRef<ComponentRef<typeof View> | null>(null);
  const [busy, setBusy] = useState(false);

  const shareMessage = `Day ${dayNumber}/21 of Outlast Jan 12 · ${resolution} · ${streak} day streak. ${stampLabel}`;

  async function handleShareNative() {
    if (busy) return;
    setBusy(true);
    haptics.soft();
    try {
      if (
        Platform.OS !== 'web' &&
        captureRefFn &&
        SharingMod &&
        shotRef.current &&
        (await SharingMod.isAvailableAsync())
      ) {
        const uri = await captureRefFn(shotRef, {
          format: 'png',
          quality: 0.94,
        });
        await SharingMod.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Outlast Jan 12',
        });
        setBusy(false);
        return;
      }
      await Share.share({ message: shareMessage });
    } catch {
      // User canceled sharing.
    } finally {
      setBusy(false);
    }
  }

  async function handleDownloadWeb() {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || busy) return;
    setBusy(true);
    haptics.success();
    try {
      const W = 1080;
      const H = 1350;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#121212';
      ctx.fillRect(0, 0, W, H);

      if (photoUri) {
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = photoUri;
        });
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
          const sw = img.naturalWidth * scale;
          const sh = img.naturalHeight * scale;
          ctx.drawImage(img, (W - sw) / 2, (H - sh) / 2, sw, sh);
        }
      }

      const topGrad = ctx.createLinearGradient(0, 0, 0, 420);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.65)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, 420);

      const botGrad = ctx.createLinearGradient(0, 620, 0, H);
      botGrad.addColorStop(0, 'rgba(0,0,0,0)');
      botGrad.addColorStop(1, 'rgba(0,0,0,0.9)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, 620, W, H - 620);

      // Top pills
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.fillRect(64, 64, 340, 62);
      ctx.fillStyle = '#f5f5f5';
      ctx.font = '700 28px Poppins, sans-serif';
      ctx.fillText('OUTLAST JAN 12', 94, 105);

      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(W - 254, 64, 190, 62);
      ctx.fillStyle = '#121212';
      ctx.textAlign = 'center';
      ctx.font = '700 28px Poppins, sans-serif';
      ctx.fillText(`DAY ${dayNumber}/21`, W - 159, 105);

      // Stamp badge
      ctx.textAlign = 'left';
      ctx.fillStyle = FLAME_ORANGE;
      ctx.fillRect(64, H - 318, 390, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 30px Poppins, sans-serif';
      ctx.fillText(stampLabel, 92, H - 275);

      ctx.fillStyle = '#f5f5f5';
      ctx.font = '700 62px Poppins, sans-serif';
      ctx.fillText(resolution.slice(0, 26), 64, H - 176);

      ctx.fillStyle = '#d4d4d4';
      ctx.font = '600 34px Poppins, sans-serif';
      ctx.fillText(`${streak} day streak  ·  ${checkedCount}/21 logged`, 64, H - 118);

      // 21-day bar
      const segGap = 10;
      const barW = W - 128;
      const segW = (barW - segGap * 20) / 21;
      for (let i = 0; i < 21; i += 1) {
        const num = i + 1;
        const lit = num <= checkedCount;
        const isWall = num === QUITTERS_DAY;
        ctx.fillStyle = lit
          ? isWall
            ? FLAME_ORANGE
            : '#f5f5f5'
          : isWall
            ? 'rgba(255,107,26,0.45)'
            : 'rgba(255,255,255,0.28)';
        ctx.fillRect(64 + i * (segW + segGap), H - 72, segW, isWall ? 20 : 12);
      }

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `outlast-jan12-day-${dayNumber}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  const posterNode = (
    <ChallengePoster
      photoUri={photoUri}
      dayNumber={dayNumber}
      streak={streak}
      resolution={resolution}
      checkedCount={checkedCount}
      stampLabel={stampLabel}
    />
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Share your check-in">
      <View ref={shotRef} collapsable={false}>
        {ViewShotComp && Platform.OS !== 'web' ? (
          <ViewShotComp options={{ format: 'png', quality: 0.94 }}>
            {posterNode}
          </ViewShotComp>
        ) : (
          posterNode
        )}
      </View>

      <View style={styles.actions}>
        {Platform.OS === 'web' ? (
          <Button
            label={busy ? 'Saving…' : 'Save PNG'}
            icon={<Icon name="download" size={16} color={colors.onInk} strokeWidth={2.2} />}
            onPress={() => void handleDownloadWeb()}
            style={styles.halfBtn}
          />
        ) : null}
        <Button
          label={busy ? 'Opening…' : 'Share'}
          variant={Platform.OS === 'web' ? 'secondary' : 'primary'}
          icon={
            <Icon
              name="share"
              size={16}
              color={Platform.OS === 'web' ? colors.strong : colors.onInk}
              strokeWidth={2.2}
            />
          }
          onPress={() => void handleShareNative()}
          style={styles.halfBtn}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  poster: {
    width: '100%',
    aspectRatio: 4 / 5,
    maxHeight: 410,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    padding: 18,
  },
  posterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 2,
  },
  eventBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  dayBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f5f5f5',
  },
  dayBadgeText: {
    color: '#121212',
    fontVariant: ['tabular-nums'],
  },
  whiteText: {
    color: '#f5f5f5',
  },
  mutedWhite: {
    color: 'rgba(245, 245, 245, 0.78)',
    fontVariant: ['tabular-nums'],
  },
  posterBottom: {
    gap: 8,
    zIndex: 2,
  },
  stampRow: {
    flexDirection: 'row',
  },
  resolutionText: {
    color: '#f5f5f5',
  },
  streakMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  streakPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dotBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  barSeg: {
    flex: 1,
    borderRadius: 3,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  halfBtn: {
    flex: 1,
    alignSelf: 'stretch',
  },
});
