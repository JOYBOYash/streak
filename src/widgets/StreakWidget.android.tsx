import {
  Box,
  Button,
  Column,
  LinearProgressIndicator,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { StreakWidgetProps } from './StreakWidget.types';

/**
 * Clear, actionable Next Task Focus widget for Android Glance.
 * Shows what to do next, real linear progress bar, streak, and a Start pill.
 */
const StreakWidget = (props: StreakWidgetProps, environment: WidgetEnvironment) => {
  'widget';

  const dark = environment.colorScheme === 'dark';
  const card = dark ? '#111111' : '#161616';
  const ink = '#f5f5f5';
  const muted = '#9e9e9e';
  const track = '#333333';
  const accent = '#FF6B1A';

  const left = Math.max(0, props.goalMinutes - props.minutesToday);
  const goalProgress =
    props.goalMinutes > 0 ? Math.min(1, props.minutesToday / props.goalMinutes) : 0;
  const progress = Math.min(1, Math.max(0, props.hasStep ? props.progress : goalProgress));

  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background(card),
        cornerRadius(24),
        paddingAll(16),
      ]}
    >
      {/* Top: clear eyebrow + task title left, bold time remaining right */}
      <Column modifiers={[fillMaxSize()]} verticalAlignment="top">
        <Box modifiers={[fillMaxWidth()]}>
          <Row modifiers={[fillMaxWidth()]} horizontalAlignment="start">
            <Column modifiers={[padding(0, 0, 62, 0)]}>
              <Text
                style={{ fontSize: 10, fontWeight: 'bold' }}
                color={props.goalMet ? ink : accent}
              >
                {props.goalMet ? 'DAY KEPT' : props.hasStep ? 'NEXT TASK' : 'DAILY GOAL'}
              </Text>
              <Spacer modifiers={[height(2)]} />
              <Text style={{ fontWeight: 'bold', fontSize: 16 }} color={ink} maxLines={1}>
                {props.hasStep ? props.stepTitle : 'Pick one thing'}
              </Text>
            </Column>
          </Row>

          <Row modifiers={[fillMaxWidth()]} horizontalAlignment="end">
            <Text style={{ fontSize: 22, fontWeight: 'bold' }} color={ink}>
              {props.goalMet ? '✓' : `${left}m`}
            </Text>
          </Row>
        </Box>
      </Column>

      {/* Middle: unmistakable linear progress bar + exact minute label */}
      <Column modifiers={[fillMaxSize()]} verticalAlignment="center">
        <Spacer modifiers={[height(6)]} />
        <LinearProgressIndicator
          progress={progress}
          color={accent}
          trackColor={track}
          modifiers={[fillMaxWidth(), height(8), cornerRadius(999)]}
        />
        <Spacer modifiers={[height(5)]} />
        <Box modifiers={[fillMaxWidth()]}>
          <Row modifiers={[fillMaxWidth()]} horizontalAlignment="start">
            <Text style={{ fontSize: 11 }} color={muted}>
              {props.hasStep && props.isChain
                ? `${props.stepsDone} of ${props.stepCount} steps done`
                : `${props.minutesToday} of ${props.goalMinutes} min today`}
            </Text>
          </Row>
          <Row modifiers={[fillMaxWidth()]} horizontalAlignment="end">
            <Text style={{ fontSize: 11, fontWeight: 'bold' }} color={ink}>
              {`${Math.round(progress * 100)}%`}
            </Text>
          </Row>
        </Box>
      </Column>

      {/* Bottom: streak count left + interactive Start pill right */}
      <Column modifiers={[fillMaxSize()]} verticalAlignment="bottom">
        <Box modifiers={[fillMaxWidth()]}>
          <Row
            modifiers={[fillMaxWidth()]}
            horizontalAlignment="start"
            verticalAlignment="center"
          >
            <Text style={{ fontSize: 12, fontWeight: 'bold' }} color={muted}>
              {`🔥 ${props.streak} ${props.streak === 1 ? 'day' : 'days'}`}
            </Text>
          </Row>
          <Row
            modifiers={[fillMaxWidth()]}
            horizontalAlignment="end"
            verticalAlignment="center"
          >
            <Button
              onClick={() => {}}
              colors={{ containerColor: ink, contentColor: '#121212' }}
              modifiers={[height(30), cornerRadius(999), width(82)]}
            >
              {props.goalMet ? 'Open' : 'Start ›'}
            </Button>
          </Row>
        </Box>
      </Column>
    </Box>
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
