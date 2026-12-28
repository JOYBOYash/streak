import { BlurView } from 'expo-blur';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EASE_EXIT, EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { depthStyle, continuous } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';

const ENTER = EASE_SMOOTH;
const EXIT = EASE_EXIT;

export function BottomSheet({
  visible,
  onClose,
  title,
  description,
  children,
  scroll = false,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  scroll?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const wide = windowWidth >= 600;

  const [prevVisible, setPrevVisible] = useState(visible);
  const [exiting, setExiting] = useState(false);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setExiting(!visible && !reduced);
  }
  const shouldRender = visible || exiting;

  const [translateY] = useState(() => new Animated.Value(wide ? 28 : 420));
  const [scale] = useState(() => new Animated.Value(wide ? 0.96 : 1));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const useNative = Platform.OS !== 'web';

    if (visible) {
      if (reduced) {
        translateY.setValue(0);
        scale.setValue(1);
        backdropOpacity.setValue(1);
        return;
      }

      translateY.setValue(wide ? 26 : 360);
      scale.setValue(wide ? 0.95 : 1);
      backdropOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: MOTION_DURATION.enter,
          easing: ENTER,
          useNativeDriver: useNative,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: MOTION_DURATION.enter - 20,
          easing: ENTER,
          useNativeDriver: useNative,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 280,
          easing: ENTER,
          useNativeDriver: useNative,
        }),
      ]).start();
      return;
    }

    if (!exiting) return;

    const anim = Animated.parallel([
      Animated.timing(translateY, {
        toValue: wide ? 20 : 380,
        duration: MOTION_DURATION.exit,
        easing: EXIT,
        useNativeDriver: useNative,
      }),
      Animated.timing(scale, {
        toValue: wide ? 0.96 : 1,
        duration: MOTION_DURATION.exit - 20,
        easing: EXIT,
        useNativeDriver: useNative,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: MOTION_DURATION.exit - 30,
        easing: EXIT,
        useNativeDriver: useNative,
      }),
    ]);
    anim.start(({ finished }) => {
      if (finished) setExiting(false);
    });
    return () => anim.stop();
  }, [backdropOpacity, exiting, reduced, scale, translateY, visible, wide]);

  if (!shouldRender) {
    return null;
  }

  return (
    <Modal
      visible={shouldRender}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.root, wide && styles.rootWide]} accessibilityViewIsModal>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: backdropOpacity },
          ]}
        >
          {Platform.OS === 'web' ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: colors.scrim,
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                } as unknown as ViewStyle,
              ]}
            />
          ) : (
            <BlurView
              intensity={scheme === 'dark' ? 32 : 26}
              tint={scheme === 'dark' ? 'dark' : 'light'}
              style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
            />
          )}
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            wide && styles.sheetWide,
            depthStyle(scheme, 'sheet'),
            {
              backgroundColor: colors.node,
              borderColor: colors.border,
              paddingBottom: wide ? 24 : Math.max(insets.bottom, 22),
              opacity: wide ? backdropOpacity : 1,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          {!wide ? (
            <View style={[styles.grabber, { backgroundColor: colors.borderHover }]} />
          ) : null}
          {title ? (
            <View style={styles.head}>
              <AppText variant="dialogTitle">{title}</AppText>
              {description ? (
                <AppText variant="base" tone="muted" style={styles.description}>
                  {description}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {scroll ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              style={{ maxHeight: Math.min(560, windowHeight * 0.72) }}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  rootWide: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    borderTopLeftRadius: radii.dialog,
    borderTopRightRadius: radii.dialog,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingTop: 10,
    paddingHorizontal: 22,
    ...continuous,
  },
  sheetWide: {
    width: '100%',
    maxWidth: 480,
    borderRadius: radii.dialog,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingTop: 22,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 18,
  },
  head: {
    marginBottom: 16,
  },
  description: {
    marginTop: 6,
  },
});
