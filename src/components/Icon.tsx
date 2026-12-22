import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Ellipsis,
  Flame,
  Info,
  LayoutGrid,
  Link,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Target,
  Timer,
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
  | 'arrowRight'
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
  | 'more'
  | 'sun'
  | 'moon'
  | 'bell'
  | 'sparkles'
  | 'info'
  | 'layout'
  | 'target'
  | 'timer'
  | 'repeat'
  | 'book';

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
  arrowRight: ArrowRight,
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
  sun: Sun,
  moon: Moon,
  bell: Bell,
  sparkles: Sparkles,
  info: Info,
  layout: LayoutGrid,
  target: Target,
  timer: Timer,
  repeat: RotateCcw,
  book: BookOpen,
};

export function Icon({ name, size = 18, color, strokeWidth = 1.6 }: IconProps) {
  const Glyph = glyphs[name];

  return <Glyph size={size} color={color} strokeWidth={strokeWidth} />;
}
