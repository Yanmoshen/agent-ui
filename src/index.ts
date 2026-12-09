import './styles/agent-ui.css';

export { cn } from './lib/cn';

export { Button, buttonVariants, type ButtonProps } from './components/button/button';
export { Spinner, type SpinnerProps } from './components/spinner/spinner';
export { Kbd, KbdGroup, type KbdProps, type KbdGroupProps } from './components/kbd/kbd';
export { Input, inputVariants, type InputProps } from './components/input/input';
export { Textarea, type TextareaProps } from './components/textarea/textarea';
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
  type CardProps,
  type CardTitleProps,
} from './components/card/card';
export { Switch, type SwitchProps } from './components/switch/switch';
export { Checkbox, type CheckboxProps } from './components/checkbox/checkbox';
export {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
  type SegmentedControlItemProps,
} from './components/segmented-control/segmented-control';
export {
  StatusGlyph,
  statusGlyphStatuses,
  statusGlyphLabels,
  type StatusGlyphProps,
  type StatusGlyphStatus,
} from './components/status-glyph/status-glyph';
export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastIcon,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
  type ToastProps,
  type ToastProviderProps,
  type ToastVariant,
} from './components/toast/toast';

/* ---------- phase 3 · batch 1: basics ---------- */
export { SparkBurst, type SparkBurstProps } from './lib/spark-burst';
export { IconButton, type IconButtonProps } from './components/icon-button/icon-button';
export { ButtonGroup, type ButtonGroupProps } from './components/button-group/button-group';
export type {
  ButtonGroupVariant,
  ButtonGroupOrientation,
} from './components/button-group/button-group-context';
export {
  SplitButton,
  SplitButtonItem,
  SplitButtonSeparator,
  type SplitButtonProps,
  type SplitButtonItemProps,
} from './components/split-button/split-button';
export {
  FloatingActionButton,
  fabActionOffsets,
  type FloatingActionButtonProps,
  type FabAction,
} from './components/floating-action-button/floating-action-button';
export { CloseButton, type CloseButtonProps } from './components/close-button/close-button';
export { CopyButton, copyText, type CopyButtonProps } from './components/copy-button/copy-button';
export {
  ShareButton,
  type ShareButtonProps,
  type ShareTarget,
} from './components/share-button/share-button';
export { Link, type LinkProps } from './components/link/link';
export {
  createIcon,
  iconSet,
  type IconProps,
  type IconComponent,
  HomeIcon,
  SearchIcon,
  BellIcon,
  UserIcon,
  HeartIcon,
  StarIcon,
  ChatIcon,
  CalendarIcon,
  FolderIcon,
  MailIcon,
  LinkIcon,
  DownloadIcon,
  UploadIcon,
  TrashIcon,
  EditIcon,
  SettingsIcon,
  ClockIcon,
  LockIcon,
  GlobeIcon,
  ChartIcon,
  BoltIcon,
  FilterIcon,
  SparkleIcon,
  CartIcon,
  PlusIcon,
  CloseIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ShareIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  SunIcon,
  MoonIcon,
  DocumentIcon,
  TableIcon,
  ImageIcon,
  QrCodeIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  UndoIcon,
  RedoIcon,
  HistoryIcon,
} from './components/icon/icon';
export { IconTile, type IconTileProps, type IconTileTone } from './components/icon-tile/icon-tile';
export { Divider, type DividerProps } from './components/divider/divider';
export {
  Spacer,
  spacingScale,
  type SpacerProps,
  type SpacingStep,
} from './components/spacer/spacer';
export {
  Heading,
  Eyebrow,
  headingVariants,
  type HeadingProps,
  type EyebrowProps,
} from './components/heading/heading';
export {
  Text,
  Strong,
  Em,
  Strike,
  InlineCode,
  Numeric,
  textVariants,
  type TextProps,
} from './components/text/text';
export { Truncate, splitMiddle, type TruncateProps } from './components/truncate/truncate';
export { Mark, MarkGroup, type MarkProps, type MarkGroupProps } from './components/mark/mark';
export { Badge, formatCount, type BadgeProps } from './components/badge/badge';
export {
  ThemeToggle,
  readDocumentTheme,
  applyDocumentTheme,
  type ThemeToggleProps,
  type Theme,
} from './components/theme-toggle/theme-toggle';
export { Medal, type MedalProps } from './components/medal/medal';
export { Ribbon, type RibbonProps } from './components/ribbon/ribbon';
