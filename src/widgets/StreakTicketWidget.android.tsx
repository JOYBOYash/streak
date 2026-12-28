import {
  Box,
  CircularProgressIndicator,
  Column,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  height,
  padding,
  paddingAll,
  size,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { StreakWidgetProps } from './StreakWidget.types';

/**
 * Clean, high-contrast Streak & Daily Goal Ring widget for Android Glance.
 */
const StreakTicketWidget = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const dark = environment.colorScheme === 'dark';
  const card = dark ? '#111111' : '#161616';
  const ink = '#f5f5f5';
  const muted = '#a3a3a3';
  const track = '#3a3a3a';
  const accent = '#FF6B1A';

  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = Math.min(1, Math.max(0, props.hasStep ? props.progress : goalProgress));
  const pct = Math.round(progress * 100);
  const left = Math.max(0, props.goalMinutes - props.minutesToday);

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background(card),
        cornerRadius(24),
        paddingAll(18),
      ]}
    >
      {/* Left: bold streak counter + plain-English goal status */}
      <Column
        modifiers={[fillMaxSize(), padding(0, 0, 86, 0)]}
        verticalAlignment="center"
        horizontalAlignment="start"
      >
        <Text style={{ fontSize: 10, fontWeight: 'bold' }} color={accent}>
          {props.goalMet ? 'STREAK SAFE' : 'DAILY STREAK'}
        </Text>
        <Spacer modifiers={[height(2)]} />
        <Row verticalAlignment="bottom">
          <Text style={{ fontSize: 38, fontWeight: 'bold' }} color={ink}>
            {String(props.streak)}
          </Text>
          <Spacer modifiers={[width(6)]} />
          <Text style={{ fontSize: 14 }} color={muted}>
            {props.streak === 1 ? 'day' : 'days'}
          </Text>
        </Row>
        <Spacer modifiers={[height(4)]} />
        <Text style={{ fontSize: 12 }} color={muted} maxLines={1}>
          {props.goalMet
            ? `${props.minutesToday} min done today`
            : `${left}m left · ${props.hasStep ? props.stepTitle : 'Daily goal'}`}
        </Text>
      </Column>

      {/* Right: clear high-contrast progress ring */}
      <Row
        modifiers={[fillMaxSize()]}
        horizontalAlignment="end"
        verticalAlignment="center"
      >
        <Column
          modifiers={[width(68)]}
          horizontalAlignment="center"
          verticalAlignment="center"
        >
          <Box modifiers={[size(56, 56)]} contentAlignment="center">
            <CircularProgressIndicator
              progress={Math.max(0.02, progress)}
              color={props.goalMet ? ink : accent}
              trackColor={track}
              modifiers={[size(56, 56)]}
            />
            <Text style={{ fontSize: 12, fontWeight: 'bold' }} color={ink}>
              {`${pct}%`}
            </Text>
          </Box>
          <Spacer modifiers={[height(5)]} />
          <Text style={{ fontSize: 10, fontWeight: 'bold' }} color={muted}>
            {props.goalMet ? 'DONE' : 'TODAY'}
          </Text>
        </Column>
      </Row>
    </Box>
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
