import { Circle, HStack, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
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
 * Clean, high-contrast Daily Streak & Goal Ring widget for iOS WidgetKit.
 */
const StreakTicketWidget = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const card = '#121212';
  const ink = '#f5f5f5';
  const muted = '#a3a3a3';
  const accent = '#FF6B1A';

  const small = environment.widgetFamily === 'systemSmall';
  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = Math.min(1, Math.max(0, props.hasStep ? props.progress : goalProgress));
  const pct = Math.round(progress * 100);
  const left = Math.max(0, props.goalMinutes - props.minutesToday);

  return (
    <HStack
      alignment="center"
      spacing={small ? 8 : 14}
      modifiers={[containerBackground(card, 'widget'), padding({ all: small ? 14 : 18 })]}
    >
      <VStack alignment="leading" spacing={3}>
        <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(accent)]}>
          {props.goalMet ? 'STREAK SAFE' : 'DAILY STREAK'}
        </Text>
        <HStack alignment="bottom" spacing={5}>
          <Text
            modifiers={[font({ size: small ? 32 : 38, weight: 'bold' }), foregroundStyle(ink)]}
          >
            {String(props.streak)}
          </Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>
            {props.streak === 1 ? 'day' : 'days'}
          </Text>
        </HStack>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(muted), lineLimit(1)]}>
          {props.goalMet
            ? `${props.minutesToday}m done today`
            : `${left}m left · ${props.hasStep ? props.stepTitle : 'Daily goal'}`}
        </Text>
      </VStack>

      {!small ? (
        <>
          <Spacer />
          <VStack alignment="center" spacing={5} modifiers={[frame({ width: 64 })]}>
            <ZStack>
              <Circle modifiers={[foregroundStyle('#333333'), frame({ width: 54, height: 54 })]} />
              <Circle modifiers={[foregroundStyle(card), frame({ width: 44, height: 44 })]} />
              <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle(ink)]}>
                {`${pct}%`}
              </Text>
            </ZStack>
            <Text modifiers={[font({ size: 10, weight: 'bold' }), foregroundStyle(muted)]}>
              {props.goalMet ? 'DONE' : 'TODAY'}
            </Text>
          </VStack>
        </>
      ) : null}
    </HStack>
  );
};

export default createWidget('StreakTicketWidget', StreakTicketWidget, {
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
