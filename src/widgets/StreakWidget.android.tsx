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
  const surface = dark ? '#1c1c1c' : '#ffffff';
  const ink = dark ? '#ffffff' : '#000000';
  const muted = dark ? '#b0b0b0' : '#5c5c5c';
  const faint = dark ? '#858585' : '#6e6e6e';
  const track = dark ? '#2c2c2c' : '#e9e9e9';
  const left = Math.max(0, props.goalMinutes - props.minutesToday);
  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = props.hasStep ? props.progress : goalProgress;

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
        <Text style={{ fontSize: 10, fontWeight: 'bold', letterSpacing: 1.2 }} color={faint}>
          STREAK
        </Text>
        <Text style={{ fontSize: 11, fontWeight: '600' }} color={ink}>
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
          {props.isChain && props.chainTitle ? (
            <Text style={{ fontSize: 11 }} color={muted} maxLines={1} overflow="ellipsis">
              {props.chainTitle}
            </Text>
          ) : null}
        </>
      ) : (
        <Text
          style={{ fontFamily: 'serif', fontSize: 21, lineHeight: 24 }}
          color={ink}
          maxLines={2}
          overflow="ellipsis"
        >
          One thing at a time.
        </Text>
      )}

      <LinearProgressIndicator
        progress={progress}
        color={ink}
        trackColor={track}
        strokeCap="round"
        gapSize={2}
        modifiers={[fillMaxWidth(), height(4)]}
      />
      <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
        <Text style={{ fontSize: 10 }} color={muted}>
          {props.hasStep && props.isChain
            ? `${props.stepsDone} of ${props.stepCount} steps`
            : `${props.minutesToday} of ${props.goalMinutes} min today`}
        </Text>
        <Text style={{ fontSize: 10, fontWeight: '600' }} color={props.goalMet ? ink : muted}>
          {props.goalMet ? 'Kept' : `${left} min left`}
        </Text>
      </Row>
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
