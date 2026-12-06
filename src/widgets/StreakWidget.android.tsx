import {
  Column,
  LinearProgressIndicator,
  Row,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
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
  const track = dark ? '#2f3a31' : '#e6e0d5';
  const left = Math.max(0, props.goalMinutes - props.minutesToday);

  return (
    <Column
      verticalArrangement={{ spacedBy: 5 }}
      modifiers={[
        background(surface),
        cornerRadius(24),
        paddingAll(15),
        fillMaxSize(),
      ]}
    >
      <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
        <Text style={{ fontSize: 10, fontWeight: 'bold', letterSpacing: 1.2 }} color={green}>
          STREAK
        </Text>
        <Text style={{ fontSize: 11, fontWeight: '500' }} color={muted}>
          {props.streak === 1 ? '1 day' : `${props.streak} days`}
        </Text>
      </Row>

      {props.hasStep ? (
        <>
          <Text style={{ fontSize: 9, fontWeight: '500', letterSpacing: 0.8 }} color={faint}>
            {props.isChain ? `STEP ${props.stepIndex} OF ${props.stepCount}` : 'ONE THING'}
          </Text>
          <Text
            style={{ fontFamily: 'serif', fontSize: 21, lineHeight: 24 }}
            color={ink}
            maxLines={2}
            overflow="ellipsis"
          >
            {props.stepTitle}
          </Text>
          <Text style={{ fontSize: 11 }} color={faint} maxLines={1} overflow="ellipsis">
            {props.isChain ? props.chainTitle : 'One thing at a time.'}
          </Text>
          <LinearProgressIndicator
            progress={props.progress}
            color={green}
            trackColor={track}
            strokeCap="round"
            gapSize={2}
            modifiers={[fillMaxWidth(), height(6)]}
          />
          <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
            <Text style={{ fontSize: 10 }} color={muted}>
              {props.isChain
                ? `${props.stepsDone} of ${props.stepCount} steps`
                : `${props.minutesToday} of ${props.goalMinutes} min today`}
            </Text>
            <Text style={{ fontSize: 10, fontWeight: '500' }} color={green}>
              {props.goalMet ? 'Kept' : `${left} min left`}
            </Text>
          </Row>
        </>
      ) : (
        <>
          <Text
            style={{ fontFamily: 'serif', fontSize: 22, lineHeight: 25 }}
            color={ink}
            maxLines={2}
            overflow="ellipsis"
          >
            One thing at a time.
          </Text>
          <Text style={{ fontSize: 11 }} color={muted} maxLines={2} overflow="ellipsis">
            Open Streak and name the first step.
          </Text>
          <Text style={{ fontSize: 10 }} color={faint}>
            {props.goalMet
              ? `${props.minutesToday} min today · kept`
              : `${props.minutesToday} of ${props.goalMinutes} min today`}
          </Text>
        </>
      )}
    </Column>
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
