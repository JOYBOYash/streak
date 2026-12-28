import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Ellipsis,
  Flame,
  GitBranch,
  GripVertical,
  Image as ImageIcon,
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
  Share2,
  SquareCheck,
  Sun,
  Target,
  Timer,
  Trash,
  Trophy,
  X,
  Zap,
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
  | 'task'
  | 'info'
  | 'layout'
  | 'target'
  | 'timer'
  | 'repeat'
  | 'book'
  | 'branch'
  | 'share'
  | 'download'
  | 'camera'
  | 'trophy'
  | 'image'
  | 'grip';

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
  today: Zap,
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
  task: SquareCheck,
  info: Info,
  layout: LayoutGrid,
  target: Target,
  timer: Timer,
  repeat: RotateCcw,
  book: BookOpen,
  branch: GitBranch,
  share: Share2,
  download: Download,
  camera: Camera,
  trophy: Trophy,
  image: ImageIcon,
  grip: GripVertical,
};

export function Icon({ name, size = 18, color, strokeWidth = 1.6 }: IconProps) {
  const Glyph = glyphs[name];

  return <Glyph size={size} color={color} strokeWidth={strokeWidth} />;
}
