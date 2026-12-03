# Streak

A small focus game. One thing at a time, a few things in order, and a daily
streak kept alive by focused minutes.

## How it works

- **Daily goal.** Ten focused minutes keep the streak. The goal can be set to
  10, 15, 20, or 30 minutes in Settings.
- **One thing.** Today shows a single task. Break it into steps, then begin a
  timed session.
- **Chains.** A chain is a short list of steps in order, with an optional
  deadline on the chain and on each step. One chain is active at a time and
  only its next step is shown.
- **Focus sessions.** Pick 15, 25, or 50 minutes. Pause, end early, or keep
  going through the optional midpoint gate.
- **Celebrations.** Finished steps and chains end on a quiet review screen with
  progress, the next step, the daily goal, and the current level.

No account, no cloud, no feed. Everything stays on the device.

## Run locally

```bash
npm install
npx expo start
```

Open on Android with a development build (`npx expo run:android`) or scan the
QR code with Expo Go for the bundled-module experience.

## Quality checks

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

## Android APK

The native project is generated with Continuous Native Generation; do not edit
`android/` by hand.

```bash
npx expo prebuild --platform android
npm run build:apk
```

The APK is written to:

```
android/app/build/outputs/apk/release/app-release.apk
```

Install it on a connected device with:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

The release variant uses the Expo template's debug keystore so it can be
installed directly for personal use. Configure a private release keystore
before distributing through Google Play.

The Android package and iOS bundle identifier remain `com.fallow.app` so
existing installs upgrade in place. The app name, slug, and scheme are Streak.

On Windows, the C++ stage can exceed the 260-character path limit when the
project sits in a deep folder. Windows long paths must be enabled, and Ninja
must be version 1.12 or newer; the Ninja bundled with the Android SDK's CMake
3.22.1 is too old. Install CMake 3.31.6 from the Android SDK (it ships Ninja
1.12.1) and point Gradle at it in `%USERPROFILE%\.gradle\gradle.properties`:

```properties
android.cmakeVersion=3.31.6
```

Then delete `android/app/.cxx` and rebuild. Replacing the SDK's
`cmake\3.22.1\bin\ninja.exe` with a Ninja 1.12+ binary has the same effect.

## Project shape

```
src/app/          Expo Router routes (Today, Streak, Settings, focus, chains)
src/components/   Shared UI primitives
src/store/        Local state, persistence, migration, and actions
src/lib/          Selectors, dates, deadlines, levels, notifications, haptics
src/theme/        Dark-only colour tokens and type scale
assets/           App icon, adaptive icon, splash, notification mark
scripts/          Asset generation
```

## Data

Persisted with AsyncStorage under `streak.practice.v2` (localStorage on web).
The previous `fallow.practice.v1` data is migrated on first launch and kept
untouched. Reset tasks, chains, and sessions from **Settings**, then **Reset
everything**; preferences stay.

## Assets

`scripts/generate-assets.ps1` redraws the icon, adaptive icon, monochrome icon,
splash marks, notification icon, and favicon from the flame mark. It requires
Windows PowerShell with `System.Drawing`.
