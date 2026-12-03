import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'close'
  | 'plus'
  | 'check'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'arrowLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'play'
  | 'pause'
  | 'trash'
  | 'today'
  | 'flame'
  | 'chain'
  | 'settings'
  | 'clock'
  | 'calendar'
  | 'edit'
  | 'more';

type IconProps = {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 18, color, strokeWidth }: IconProps) {
  const thin = strokeWidth ?? 1.6;
  const sharp = strokeWidth ?? 1.7;
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: thin,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const crisp = { ...common, strokeWidth: sharp };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'close' && (
        <>
          <Path d="M6 6l12 12" {...crisp} />
          <Path d="M18 6L6 18" {...crisp} />
        </>
      )}
      {name === 'plus' && (
        <>
          <Path d="M12 5v14" {...crisp} />
          <Path d="M5 12h14" {...crisp} />
        </>
      )}
      {name === 'check' && <Path d="M4.5 12.5l5 5L19.5 6.5" {...crisp} />}
      {name === 'chevronRight' && <Path d="M9 5l7 7-7 7" {...crisp} />}
      {name === 'chevronLeft' && <Path d="M15 5l-7 7 7 7" {...crisp} />}
      {name === 'chevronDown' && <Path d="M5 9l7 7 7-7" {...crisp} />}
      {name === 'arrowLeft' && (
        <>
          <Path d="M19 12H5" {...common} />
          <Path d="M11 18l-6-6 6-6" {...common} />
        </>
      )}
      {name === 'arrowUp' && (
        <>
          <Path d="M12 19V5" {...common} />
          <Path d="M6 11l6-6 6 6" {...common} />
        </>
      )}
      {name === 'arrowDown' && (
        <>
          <Path d="M12 5v14" {...common} />
          <Path d="M6 13l6 6 6-6" {...common} />
        </>
      )}
      {name === 'play' && <Path d="M8.5 5.8v12.4L18.5 12z" {...common} />}
      {name === 'pause' && (
        <>
          <Path d="M9 5.5v13" {...common} />
          <Path d="M15 5.5v13" {...common} />
        </>
      )}
      {name === 'trash' && (
        <>
          <Path d="M4 7h16" {...common} />
          <Path d="M9 7V5h6v2" {...common} />
          <Path d="M6.5 7l.8 12h9.4l.8-12" {...common} />
          <Path d="M10 11v4.5" {...common} />
          <Path d="M14 11v4.5" {...common} />
        </>
      )}
      {name === 'today' && (
        <>
          <Circle cx="12" cy="12" r="7.3" {...common} />
          <Circle cx="12" cy="12" r="2.1" {...common} />
        </>
      )}
      {name === 'flame' && (
        <Path
          d="M12 3.4c.7 3.2 3.7 4.9 3.7 8.2a3.7 3.7 0 0 1-7.4 0c0-1.4.6-2.6 1.5-3.6.3 1.2.8 1.9 1.5 2.2.4-2.3.3-4.5.7-6.8z"
          {...common}
        />
      )}
      {name === 'chain' && (
        <>
          <Path d="M10.2 13.8l3.6-3.6" {...common} />
          <Path d="M8.4 10.3l-1.6 1.6a2.9 2.9 0 0 0 4.1 4.1l1.6-1.6" {...common} />
          <Path d="M15.6 13.7l1.6-1.6a2.9 2.9 0 0 0-4.1-4.1l-1.6 1.6" {...common} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="M4 7h16" {...common} />
          <Path d="M4 12h16" {...common} />
          <Path d="M4 17h16" {...common} />
          <Circle cx="9" cy="7" r="1.9" fill={color} stroke="none" />
          <Circle cx="15" cy="12" r="1.9" fill={color} stroke="none" />
          <Circle cx="8" cy="17" r="1.9" fill={color} stroke="none" />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="7.6" {...common} />
          <Path d="M12 7.8V12l3 1.8" {...common} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x="4" y="5.5" width="16" height="14.5" rx="2" {...common} />
          <Path d="M4 10h16" {...common} />
          <Path d="M8 3.5v4" {...common} />
          <Path d="M16 3.5v4" {...common} />
        </>
      )}
      {name === 'edit' && (
        <>
          <Path d="M4.5 19.5l4.2-.8L19 8.4a2.1 2.1 0 0 0-3-3L5.3 15.8l-.8 3.7z" {...common} />
          <Path d="M14.5 7l2.5 2.5" {...common} />
        </>
      )}
      {name === 'more' && (
        <>
          <Circle cx="6" cy="12" r="1.15" fill={color} />
          <Circle cx="12" cy="12" r="1.15" fill={color} />
          <Circle cx="18" cy="12" r="1.15" fill={color} />
        </>
      )}
    </Svg>
  );
}
