import { HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { StreakWidgetProps } from './StreakWidget.types';

const StreakWidget = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const dark = environment.colorScheme === 'dark';
  const surface = dark ? '#1e251f' : '#ffffff';
  const ink = dark ? '#f3f0e7' : '#172620';
  const muted = dark ? '#a4b1a8' : '#596760';
  const faint = dark ? '#7c8a81' : '#87938c';
  const green = dark ? '#6bc28c' : '#2d7a52';
  const small = environment.widgetFamily === 'systemSmall';
  const left = Math.max(0, props.goalMinutes - props.minutesToday);

  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[containerBackground(surface, 'widget'), padding({ all: small ? 14 : 16 })]}
    >
      <HStack spacing={4} modifiers={[frame({ maxWidth: 10000 })]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(green)]}>
          STREAK
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted)]}>
          {props.streak === 1 ? '1 day' : `${props.streak} days`}
        </Text>
      </HStack>

      {props.hasStep ? (
        <>
          <Text
            modifiers={[
              font({ size: 10, weight: 'medium' }),
              foregroundStyle(faint),
              padding({ top: small ? 8 : 10 }),
            ]}
          >
            {props.isChain ? `STEP ${props.stepIndex} OF ${props.stepCount}` : 'ONE THING'}
          </Text>
          <Text
            modifiers={[
              font({ design: 'serif', size: small ? 19 : 25 }),
              foregroundStyle(ink),
              lineLimit(2),
              padding({ top: 1 }),
            ]}
          >
            {props.stepTitle}
          </Text>
          {small ? null : (
            <Text
              modifiers={[
                font({ size: 12 }),
                foregroundStyle(faint),
                lineLimit(1),
                padding({ top: 3 }),
              ]}
            >
              {props.isChain ? props.chainTitle : 'One thing at a time.'}
            </Text>
          )}

          <Spacer />

          <ProgressView
            value={props.progress}
            modifiers={[
              tint(green),
              frame({ maxWidth: 10000 }),
              frame({ height: 4 }),
            ]}
          />
          <HStack spacing={4} modifiers={[frame({ maxWidth: Infinity }), padding({ top: 7 })]}>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>
              {props.isChain
                ? `${props.stepsDone} of ${props.stepCount} steps`
                : `${props.minutesToday} of ${props.goalMinutes} min today`}
            </Text>
            <Spacer />
            <Text modifiers={[font({ size: 11, weight: 'medium' }), foregroundStyle(green)]}>
              {props.goalMet ? 'Kept' : `${left} min left`}
            </Text>
          </HStack>
        </>
      ) : (
        <>
          <Text
            modifiers={[
              font({ design: 'serif', size: 27 }),
              foregroundStyle(ink),
              lineLimit(2),
              padding({ top: 12 }),
            ]}
          >
            One thing at a time.
          </Text>
          <Text
            modifiers={[
              font({ size: 12 }),
              foregroundStyle(muted),
              lineLimit(2),
              padding({ top: 4 }),
            ]}
          >
            Open Streak and name the first step.
          </Text>
          <Spacer />
          <Text modifiers={[font({ size: 11 }), foregroundStyle(faint)]}>
            {props.goalMet
              ? `${props.minutesToday} min today · kept`
              : `${props.minutesToday} of ${props.goalMinutes} min today`}
          </Text>
        </>
      )}
    </VStack>
  );
};

export default createWidget('StreakWidget', StreakWidget, {
  hasStep: false,
  isChain: false,
  chainTitle: '',
  stepTitle: '',
  stepIndex: 0,
  stepCount: 0,
  stepsDone: 0,
  progress: 0,
  streak: 0,
  minutesToday: 0,
  goalMinutes: 10,
  goalMet: false,
});
