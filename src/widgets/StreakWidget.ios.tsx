import { HStack, Spacer, Text, VStack, RoundedRectangle } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { StreakWidgetProps } from './StreakWidget.types';

/**
 * Clear, actionable Next Task Focus widget for iOS WidgetKit.
 */
const StreakWidget = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const card = '#121212';
  const ink = '#f5f5f5';
  const muted = '#9e9e9e';
  const track = '#333333';
  const accent = '#FF6B1A';

  const small = environment.widgetFamily === 'systemSmall';
  const left = Math.max(0, props.goalMinutes - props.minutesToday);
  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = Math.min(1, Math.max(0, props.hasStep ? props.progress : goalProgress));
  const barWidth = small ? 120 : 280;
  const filledWidth = Math.max(6, Math.round(barWidth * progress));

  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[containerBackground(card, 'widget'), padding({ all: small ? 14 : 16 })]}
    >
      <HStack alignment="top" spacing={6} modifiers={[frame({ maxWidth: 10000 })]}>
        <VStack alignment="leading" spacing={2}>
          <Text
            modifiers={[
              font({ size: 10, weight: 'bold' }),
              foregroundStyle(props.goalMet ? ink : accent),
            ]}
          >
            {props.goalMet ? 'DAY KEPT' : props.hasStep ? 'NEXT TASK' : 'DAILY GOAL'}
          </Text>
          <Text
            modifiers={[
              font({ size: small ? 14 : 16, weight: 'bold' }),
              foregroundStyle(ink),
              lineLimit(1),
            ]}
          >
            {props.hasStep ? props.stepTitle : 'Pick one thing'}
          </Text>
        </VStack>
        <Spacer />
        <Text
          modifiers={[
            font({ size: small ? 18 : 22, weight: 'bold' }),
            foregroundStyle(ink),
          ]}
        >
          {props.goalMet ? '✓' : `${left}m`}
        </Text>
      </HStack>

      <Spacer />

      <VStack alignment="leading" spacing={5}>
        <HStack spacing={0}>
          <RoundedRectangle
            cornerRadius={4}
            modifiers={[
              foregroundStyle(accent),
              frame({ width: filledWidth, height: 8 }),
            ]}
          />
          {barWidth - filledWidth > 0 ? (
            <RoundedRectangle
              cornerRadius={4}
              modifiers={[
                foregroundStyle(track),
                frame({ width: barWidth - filledWidth, height: 8 }),
              ]}
            />
          ) : null}
        </HStack>
        <HStack spacing={4} modifiers={[frame({ maxWidth: 10000 })]}>
          <Text modifiers={[font({ size: 11 }), foregroundStyle(muted)]}>
            {props.hasStep && props.isChain
              ? `${props.stepsDone} of ${props.stepCount} done`
              : `${props.minutesToday} of ${props.goalMinutes}m today`}
          </Text>
          <Spacer />
          <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(ink)]}>
            {`${Math.round(progress * 100)}%`}
          </Text>
        </HStack>
      </VStack>

      <Spacer />

      <HStack alignment="center" modifiers={[frame({ maxWidth: 10000 })]}>
        <Text modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(muted)]}>
          {`${props.streak} ${props.streak === 1 ? 'day' : 'days'}`}
        </Text>
        <Spacer />
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            foregroundStyle('#121212'),
            padding({ horizontal: 10, vertical: 4 }),
          ]}
        >
          {props.goalMet ? 'Open' : 'Start ›'}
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
  goalMinutes: 5,
  goalMet: false,
});
