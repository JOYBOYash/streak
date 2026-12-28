import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { useResponsive } from '@/theme/layout';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  contentContainerStyle?: ViewStyle;
  edges?: Edge[];
  bottomPadding?: number;
};

export function Screen({
  children,
  scroll = true,
  contentContainerStyle,
  edges = ['top', 'left', 'right'],
  bottomPadding = 40,
}: ScreenProps) {
  const { colors } = useTheme();
  const { gutter, maxContentWidth } = useResponsive();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={edges}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: gutter, paddingBottom: bottomPadding },
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.inner, { maxWidth: maxContentWidth }]}>{children}</View>
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.flex,
            { paddingHorizontal: gutter },
            contentContainerStyle,
          ]}
        >
          <View style={[styles.inner, styles.flex, { maxWidth: maxContentWidth }]}>
            {children}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: {
    paddingTop: 12,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
  },
});
