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
  const surface = dark ? '#1c1c1c' : '#ffffff';
  const ink = dark ? '#ffffff' : '#000000';
  const muted = dark ? '#b0b0b0' : '#5c5c5c';
  const faint = dark ? '#858585' : '#6e6e6e';
  const small = environment.widgetFamily === 'systemSmall';
  const left = Math.max(0, props.goalMinutes - props.minutesToday);
  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = props.hasStep ? props.progress : goalProgress;

  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[containerBackground(surface, 'widget'), padding({ all: small ? 14 : 16 })]}
    >
      <HStack spacing={4} modifiers={[frame({ maxWidth: 10000 })]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(faint)]}>
          STREAK
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(ink)]}>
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
          {small || !props.isChain || !props.chainTitle ? null : (
            <Text
              modifiers={[
                font({ size: 12 }),
                foregroundStyle(muted),
                lineLimit(1),
                padding({ top: 3 }),
              ]}
            >
              {props.chainTitle}
            </Text>
          )}
        </>
      ) : (
        <>
          <Text
            modifiers={[
              font({ design: 'serif', size: small ? 19 : 25 }),
              foregroundStyle(ink),
              lineLimit(2),
              padding({ top: small ? 8 : 10 }),
            ]}
          >
            One thing at a time.
          </Text>
        </>
      )}

      <Spacer />

      <ProgressView
        value={progress}
        modifiers={[tint(ink), frame({ maxWidth: 10000 }), frame({ height: 3 })]}
      />
      <HStack spacing={4} modifiers={[frame({ maxWidth: Infinity }), padding({ top: 7 })]}>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>
          {props.hasStep && props.isChain
            ? `${props.stepsDone} of ${props.stepCount} steps`
            : `${props.minutesToday} of ${props.goalMinutes} min today`}
        </Text>
        <Spacer />
        <Text
          modifiers={[
            font({ size: 11, weight: 'semibold' }),
            foregroundStyle(props.goalMet ? ink : muted),
          ]}
        >
          {props.goalMet ? 'Kept' : `${left} min left`}
        </Text>
      </HStack>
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
