import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppEffects } from '@/components/AppEffects';
import { ConfirmProvider } from '@/components/ConfirmProvider';
import { configureNotificationHandler } from '@/lib/notifications';
import { StoreProvider, useStore } from '@/store';
import { ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 320, fade: true });
configureNotificationHandler();

function RootNavigator() {
  const { state, hydrated } = useStore();
  const { colors, scheme } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const ready = hydrated && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready) {
      SplashScreen.hide();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} animated />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
          animationDuration: 280,
        }}
      >
        <Stack.Protected guard={!state.onboarded}>
          <Stack.Screen name="welcome" options={{ animation: 'fade', animationDuration: 300 }} />
        </Stack.Protected>

        <Stack.Protected guard={state.onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 260 }} />
          <Stack.Screen
            name="focus"
            options={{ animation: 'fade_from_bottom', animationDuration: 300, gestureEnabled: false }}
          />
          <Stack.Screen
            name="chain/[id]"
            options={{ animation: 'slide_from_right', animationDuration: 280 }}
          />
          <Stack.Screen
            name="chain/edit"
            options={{
              presentation: 'modal',
              animation: 'fade_from_bottom',
              animationDuration: 300,
            }}
          />
          <Stack.Screen
            name="task/[id]"
            options={{
              presentation: 'modal',
              animation: 'fade_from_bottom',
              animationDuration: 300,
            }}
          />
          <Stack.Screen
            name="how-it-works"
            options={{
              presentation: 'modal',
              animation: 'fade_from_bottom',
              animationDuration: 300,
            }}
          />
          <Stack.Screen
            name="challenge"
            options={{
              animation: 'slide_from_right',
              animationDuration: 280,
            }}
          />
        </Stack.Protected>
      </Stack>
      <AppEffects />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ThemeProvider>
          <ConfirmProvider>
            <RootNavigator />
          </ConfirmProvider>
        </ThemeProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
