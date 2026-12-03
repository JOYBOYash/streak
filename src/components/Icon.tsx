import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Ellipsis,
  Flame,
  Link,
  Pause,
  Pencil,
  Play,
  Plus,
  Settings,
  Trash,
  X,
  type LucideIcon,
} from 'lucide-react-native';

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

const glyphs: Record<IconName, LucideIcon> = {
  close: X,
  plus: Plus,
  check: Check,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  chevronDown: ChevronDown,
  arrowLeft: ArrowLeft,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  play: Play,
  pause: Pause,
  trash: Trash,
  today: CircleDot,
  flame: Flame,
  chain: Link,
  settings: Settings,
  clock: Clock,
  calendar: Calendar,
  edit: Pencil,
  more: Ellipsis,
};

export function Icon({ name, size = 18, color, strokeWidth = 1.6 }: IconProps) {
  const Glyph = glyphs[name];

  return <Glyph size={size} color={color} strokeWidth={strokeWidth} />;
}
