# Streak

A small focus game. One thing at a time, a few small things in order, and a
daily streak kept alive by focused minutes.

One thing at a time. Connect steps as boxes. No clutter.

## How it works

- **Opening the app.** Today shows one clear card: the active chain's next step,
  your one thing, a waiting chain, a kept day, or a simple first-step prompt.
  Onboarding takes three short screens: welcome, name your one thing, and
  optional reminders.
- **Starting focus.** Pick 5, 10, 15, 25, or 50 minutes on Today, or use the
  timer saved on a chain box. Tapping Start opens Focus and starts right away,
  with a lock-screen notification when time is up. Pause, add time, or stop
  anytime; an optional 15-min check-in is off by default in Settings.
- **Time-up flow.** When the timer reaches 00:00 it waits for you: add 5 or 15
  minutes, mark the step done, or stop without finishing. Saved seconds still
  count toward your daily goal.
- **Chains.** A chain is a short list of steps in order, with an optional due
  date on the chain and on each step and an optional 15, 25, or 50 minute timer
  on each step. One chain is active at a time and only its next step is shown.
- **Daily goal and streak.** Ten focused minutes keep the day by default. One
  automatic rest day per week saves your streak on an off day. The goal can be
  set to 10, 15, 20, or 30 minutes in Settings.
- **Reminders.** An optional morning reminder names the next step and its timer.
  An optional evening reminder is only sent while the daily goal is still open.
  Tapping a reminder opens Focus when there is a next step, otherwise Today.
- **Widget.** The home screen widget shows the open chain (or one thing), the
  next step, progress, and days kept. It updates when the app opens and after
  each session.
- **Theme and data.** Warm light mode, forest dark mode, or follow the device.
  No account, no cloud, no feed. Everything stays on the device.

## Easy test updates (recommended)

Use an Expo development build so you install the Android app **once** and then
see every code change wirelessly. You do not need to rebuild or move an APK for
normal TypeScript/UI changes.

### One-time setup

```bash
npm install
npx expo prebuild --platform android
npm run build:dev:apk
```

This writes the development client APK to:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on your phone once (USB debugging on):

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

You can also copy that file to the phone and open it to install.

### Update after each change

Keep your phone and computer on the same Wi-Fi and run:

```bash
npm run start:lan
```

For a different network or remote testing, install ngrok once and use a tunnel:

```bash
npm install -g @expo/ngrok
npm run start:tunnel
```

Then open the Streak development build on the phone and connect to the server
shown in the terminal (or scan the QR code). Saving a TypeScript/UI file updates
the app automatically with Fast Refresh — no APK rebuild, no reinstall.

Rebuild the development APK only when you add/remove a native library, change
`app.json`, or upgrade the Expo SDK:

```bash
npx expo prebuild --platform android
npm run build:dev:apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Reminders and the home screen widget use native modules that Expo Go does not
include, so use the development or release build to test them.

## Standalone Android APK

For a normal install that opens without Metro (sharing with someone or daily
use), build the release APK:

```bash
npx expo prebuild --platform android
npm run build:apk
```

Output:

```
android/app/build/outputs/apk/release/app-release.apk
```

Install it with:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Both APKs use package `com.streak.app` and the Expo template debug signing key,
so installing one replaces the other and keeps local app data. Configure a
private release keystore before distributing through Google Play.

The native `android/` directory is generated with Continuous Native Generation;
do not edit it by hand.

### Windows build note

If the C++ stage hits the 260-character path limit or fails on Ninja, enable
Windows long paths and install CMake 3.31.6 from the Android SDK (it ships
Ninja 1.12.1), then point Gradle at it in
`%USERPROFILE%\.gradle\gradle.properties`:

```properties
android.cmakeVersion=3.31.6
```

Delete `android/app/.cxx` and rebuild. Replacing the SDK's
`cmake\3.22.1\bin\ninja.exe` with a Ninja 1.12+ binary works too.

## Quality checks

```bash
npm run typecheck
npm run lint
npx expo-doctor
```

Web preview is also available with:

```bash
npm run web
```

## Project shape

```
src/app/          Expo Router screens (Today, Streak, Settings, Focus, editors)
src/components/   Shared UI primitives
src/store/        Local state, persistence, migration, and actions
src/lib/          Selectors, dates, deadlines, levels, notifications, reminders,
                  widget sync, haptics
src/widgets/      Widget contract plus SwiftUI and Jetpack Compose layouts
src/theme/        Warm paper and forest ink palettes, type scale, radii, layered
                  depth and continuous corners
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
