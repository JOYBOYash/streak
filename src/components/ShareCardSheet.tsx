import { Platform, Share, StyleSheet, View } from 'react-native';

import { formatWeekTotal } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Icon } from './Icon';
import { OrbAura } from './OrbAura';

type ShareCardProps = {
  visible: boolean;
  onClose: () => void;
  streak: number;
  best: number;
  totalSeconds: number;
  chainsDone: number;
  goalDaysMet: number;
};

/**
 * Aesthetic monochrome share card featuring our volumetric shaded orb.
 * Supports instant PNG download on Web and native Share sheet on iOS/Android.
 */
export function ShareCardSheet({
  visible,
  onClose,
  streak,
  best,
  totalSeconds,
  chainsDone,
  goalDaysMet,
}: ShareCardProps) {
  const { colors } = useTheme();
  const haptics = useHaptics();

  const shareText = `${streak} ${streak === 1 ? 'day' : 'days'} kept · Best ${best} · ${formatWeekTotal(
    totalSeconds,
  )} focused · ${chainsDone} chains completed.`;

  async function handleShare() {
    haptics.soft();
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && 'share' in navigator) {
        await navigator.share({
          title: 'My Streak',
          text: shareText,
        });
        return;
      }
      await Share.share({ message: shareText });
    } catch {
      // User dismissed share sheet.
    }
  }

  function handleSaveImage() {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      void handleShare();
      return;
    }

    haptics.success();
    const canvas = document.createElement('canvas');
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep obsidian card background
    ctx.fillStyle = '#0f0f0f';
    ctx.fillRect(0, 0, W, H);

    // Subtle rounded inner frame
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Volumetric monochrome shaded sphere
    const cx = W / 2;
    const cy = 410;
    const r = 180;

    const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.45);
    halo.addColorStop(0, 'rgba(240,240,240,0.22)');
    halo.addColorStop(1, 'rgba(240,240,240,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    const sphere = ctx.createRadialGradient(cx - 40, cy - 62, 16, cx, cy, r);
    sphere.addColorStop(0, '#f7f7f7');
    sphere.addColorStop(0.48, '#e0e0e0');
    sphere.addColorStop(0.84, '#b0b0b0');
    sphere.addColorStop(1, '#8a8a8a');
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Soft internal light clouds clipped inside the sphere (no harsh stroke lines)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const cloud1 = ctx.createRadialGradient(cx - r * 0.48, cy - r * 0.48, 8, cx - r * 0.48, cy - r * 0.48, r * 0.9);
    cloud1.addColorStop(0, 'rgba(255,255,255,0.52)');
    cloud1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud1;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const cloud2 = ctx.createRadialGradient(cx + r * 0.52, cy + r * 0.58, 8, cx + r * 0.52, cy + r * 0.58, r * 0.85);
    cloud2.addColorStop(0, 'rgba(255,255,255,0.34)');
    cloud2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud2;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Delicate rim highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Streak count
    ctx.fillStyle = '#f5f5f5';
    ctx.textAlign = 'center';
    ctx.font = '700 180px Poppins, sans-serif';
    ctx.fillText(String(streak), cx, 780);

    ctx.fillStyle = '#a8a8a8';
    ctx.font = '600 42px Poppins, sans-serif';
    ctx.fillText(streak === 1 ? 'DAY KEPT' : 'DAYS KEPT', cx, 845);

    // 7-day dot strip
    const stripW = 7 * 44 + 6 * 20;
    const startX = (W - stripW) / 2;
    for (let i = 0; i < 7; i += 1) {
      const lit = i < Math.min(7, goalDaysMet);
      ctx.fillStyle = lit ? '#f0f0f0' : '#2a2a2a';
      ctx.beginPath();
      ctx.arc(startX + i * 64 + 22, 955, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Footer stats
    const stats = [
      { label: 'BEST', val: `${best}d` },
      { label: 'FOCUS', val: formatWeekTotal(totalSeconds) },
      { label: 'CHAINS', val: String(chainsDone) },
    ];
    stats.forEach((item, idx) => {
      const x = 220 + idx * 320;
      ctx.fillStyle = '#858585';
      ctx.font = '600 26px Poppins, sans-serif';
      ctx.fillText(item.label, x, 1110);
      ctx.fillStyle = '#f5f5f5';
      ctx.font = '700 54px Poppins, sans-serif';
      ctx.fillText(item.val, x, 1178);
    });

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `streak-${streak}d.png`;
    a.click();
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Share your streak">
      {/* Aesthetic monochrome share poster preview */}
      <View
        style={[
          styles.poster,
          squircle(28),
          { backgroundColor: '#121212', borderColor: '#2a2a2a' },
        ]}
      >
        <View style={styles.orbWrap}>
          <OrbAura size={126} darkSurface />
        </View>

        <View style={styles.heroNums}>
          <AppText variant="streak" style={{ color: '#f5f5f5', fontSize: 64, lineHeight: 68 }}>
            {streak}
          </AppText>
          <AppText variant="eyebrow" style={{ color: '#a8a8a8', letterSpacing: 1.6 }}>
            {streak === 1 ? 'DAY KEPT' : 'DAYS KEPT'}
          </AppText>
        </View>

        <View style={styles.dotStrip}>
          {Array.from({ length: 7 }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i < Math.min(7, goalDaysMet) ? '#f0f0f0' : '#2a2a2a' },
              ]}
            />
          ))}
        </View>

        <View style={[styles.statRow, { borderTopColor: '#282828' }]}>
          <View style={styles.statCell}>
            <AppText variant="eyebrow" style={{ color: '#858585', fontSize: 10 }}>
              BEST
            </AppText>
            <AppText variant="cardTitle" style={{ color: '#f5f5f5' }}>
              {best}d
            </AppText>
          </View>
          <View style={styles.statCell}>
            <AppText variant="eyebrow" style={{ color: '#858585', fontSize: 10 }}>
              FOCUS
            </AppText>
            <AppText variant="cardTitle" style={{ color: '#f5f5f5' }}>
              {formatWeekTotal(totalSeconds)}
            </AppText>
          </View>
          <View style={styles.statCell}>
            <AppText variant="eyebrow" style={{ color: '#858585', fontSize: 10 }}>
              CHAINS
            </AppText>
            <AppText variant="cardTitle" style={{ color: '#f5f5f5' }}>
              {chainsDone}
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.btnRow}>
        {Platform.OS === 'web' ? (
          <Button
            label="Save PNG"
            icon={<Icon name="download" size={16} color={colors.onInk} strokeWidth={2.2} />}
            onPress={handleSaveImage}
            style={styles.btnHalf}
          />
        ) : null}
        <Button
          label="Share"
          variant={Platform.OS === 'web' ? 'secondary' : 'primary'}
          icon={
            <Icon
              name="share"
              size={16}
              color={Platform.OS === 'web' ? colors.strong : colors.onInk}
              strokeWidth={2.2}
            />
          }
          onPress={() => void handleShare()}
          style={styles.btnHalf}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  poster: {
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
    gap: 12,
  },
  orbWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNums: {
    alignItems: 'center',
    gap: 2,
  },
  dotStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statRow: {
    flexDirection: 'row',
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
    paddingTop: 14,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  btnHalf: {
    flex: 1,
    alignSelf: 'stretch',
  },
});
