import { useEffect, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { depthStyle, continuous } from '@/theme/depth';
import { motion, radii } from '@/theme/tokens';
import { AppText } from './AppText';

const ENTER = Easing.bezier(0.2, 0.7, 0.3, 1);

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
  const { height: windowHeight } = useWindowDimensions();
  const [translateY] = useState(() => new Animated.Value(Platform.OS === 'web' ? 0 : 460));
  const [backdropOpacity] = useState(() => new Animated.Value(Platform.OS === 'web' ? 1 : 0));

  useEffect(() => {
    if (!visible) return;

    if (Platform.OS === 'web') {
      translateY.setValue(0);
      backdropOpacity.setValue(1);
      return;
    }

    translateY.setValue(460);
    backdropOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: motion.enter,
        easing: ENTER,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: motion.enter,
        easing: ENTER,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, translateY, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root} accessibilityViewIsModal>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.scrim, opacity: backdropOpacity },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            depthStyle(scheme, 'sheet'),
            {
              backgroundColor: colors.node,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 22),
              transform: [{ translateY }],
            },
          ]}
        >
          <View
            pointerEvents="none"
            style={[styles.sheetHighlight, { backgroundColor: colors.borderStrong }]}
          />
          <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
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
  sheet: {
    borderTopLeftRadius: radii.dialog,
    borderTopRightRadius: radii.dialog,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    paddingTop: 10,
    paddingHorizontal: 20,
    ...continuous,
  },
  sheetHighlight: {
    position: 'absolute',
    left: 28,
    right: 28,
    top: 0,
    height: 1,
    borderRadius: 1,
    opacity: 0.45,
  },
  grabber: {
    width: 36,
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
