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

/* ---------- phase 3 · batch 2: forms ---------- */
export {
  RadioGroup,
  RadioGroupItem,
  type RadioGroupProps,
  type RadioGroupItemProps,
} from './components/radio-group/radio-group';
export { Slider, type SliderProps, type SliderMark } from './components/slider/slider';
export {
  Select,
  SelectItem,
  SelectGroup,
  SelectSeparator,
  type SelectProps,
  type SelectItemProps,
  type SelectGroupProps,
} from './components/select/select';
export {
  defaultListFilter,
  type ListOption,
  type ListFilter,
  type ListMatch,
} from './components/listbox/listbox';
export { Combobox, type ComboboxProps } from './components/combobox/combobox';
export { MultiSelect, type MultiSelectProps } from './components/multi-select/multi-select';
export {
  TagInput,
  type TagInputProps,
  type TagRejectReason,
} from './components/tag-input/tag-input';
export { NumberInput, type NumberInputProps } from './components/number-input/number-input';
export {
  PasswordInput,
  defaultPasswordStrength,
  type PasswordInputProps,
  type PasswordStrength,
} from './components/password-input/password-input';
export { SearchInput, type SearchInputProps } from './components/search-input/search-input';
export { OTPInput, type OTPInputProps } from './components/otp-input/otp-input';
export {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
  CountdownButton,
  type InputGroupProps,
  type InputGroupAddonProps,
  type InputGroupInputProps,
  type InputGroupButtonProps,
  type CountdownButtonProps,
} from './components/input-group/input-group';
export {
  ToggleGroup,
  ToggleGroupItem,
  type ToggleGroupProps,
  type ToggleGroupItemProps,
} from './components/toggle-group/toggle-group';
export {
  FormField,
  FormFieldCounter,
  type FormFieldProps,
  type FormFieldCounterProps,
} from './components/form-field/form-field';
export {
  useFormField,
  useFieldControlProps,
  type FormFieldContextValue,
} from './components/form-field/form-field-context';

/* ---------- phase 3 · batch 3: feedback ---------- */
export { type SpinnerVariant, type SpinnerSize } from './components/spinner/spinner';
export { Collapse, type CollapseProps } from './lib/collapse';
export { Alert, alertIcons, type AlertProps, type AlertTone } from './components/alert/alert';
export {
  Banner,
  BannerLink,
  type BannerProps,
  type BannerLinkProps,
  type BannerVariant,
} from './components/banner/banner';
export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  type AlertDialogProps,
  type AlertDialogContentProps,
} from './components/alert-dialog/alert-dialog';
export {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
  type DrawerProps,
  type DrawerContentProps,
  type DrawerHeaderProps,
  type DrawerSide,
} from './components/drawer/drawer';
export {
  Progress,
  TopLoadingBar,
  type ProgressProps,
  type TopLoadingBarProps,
} from './components/progress/progress';
export {
  CircularProgress,
  type CircularProgressProps,
  type CircularProgressSize,
} from './components/circular-progress/circular-progress';
export {
  Skeleton,
  SkeletonText,
  SkeletonCircle,
  SkeletonSwap,
  type SkeletonProps,
  type SkeletonTextProps,
  type SkeletonCircleProps,
  type SkeletonSwapProps,
} from './components/skeleton/skeleton';
export {
  EmptyState,
  EmptyIllustration,
  type EmptyStateProps,
  type EmptyIllustrationProps,
  type EmptyIllustrationKind,
} from './components/empty-state/empty-state';
export {
  Result,
  type ResultProps,
  type ResultStatus,
  type ResultStep,
  type ResultMetaItem,
} from './components/result/result';
export { Popconfirm, type PopconfirmProps } from './components/popconfirm/popconfirm';
export {
  LoadingOverlay,
  type LoadingOverlayProps,
} from './components/loading-overlay/loading-overlay';
export {
  ErrorFallback,
  ErrorBoundary,
  type ErrorFallbackProps,
  type ErrorBoundaryProps,
  type ErrorBoundaryFallbackProps,
} from './components/error-fallback/error-fallback';

/* ---------- phase 3 · batch 4: navigation ---------- */
export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsPanels,
  TabsContent,
  type TabsProps,
  type TabsListProps,
  type TabsTriggerProps,
  type TabsContentProps,
} from './components/tabs/tabs';
export {
  Breadcrumb,
  type BreadcrumbProps,
  type BreadcrumbItemData,
  type BreadcrumbSibling,
} from './components/breadcrumb/breadcrumb';
export {
  Pagination,
  type PaginationProps,
  type PaginationLabels,
} from './components/pagination/pagination';
export {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
  NavigationMenuFeatured,
  NavigationMenuGrid,
  type NavigationMenuProps,
  type NavigationMenuLinkProps,
  type NavigationMenuFeaturedProps,
  type NavigationMenuGridProps,
} from './components/navigation-menu/navigation-menu';
export {
  type MenuShortcut,
  type MenuItemProps,
  type MenuCheckboxItemProps,
  type MenuRadioItemProps,
  type MenuSubTriggerProps,
  type MenuSubContentProps,
  type MenuUserHeaderProps,
} from './components/menu/menu-parts';
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
  DropdownMenuUserHeader,
  type DropdownMenuProps,
  type DropdownMenuContentProps,
} from './components/dropdown-menu/dropdown-menu';
export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuGroup,
  type ContextMenuProps,
  type ContextMenuTriggerProps,
  type ContextMenuContentProps,
} from './components/context-menu/context-menu';
export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSub,
  MenubarSubTrigger,
  MenubarSubContent,
  MenubarLabel,
  MenubarSeparator,
  MenubarGroup,
  type MenubarProps,
  type MenubarContentProps,
} from './components/menubar/menubar';
export {
  CommandPalette,
  useCommandPaletteHotkey,
  type CommandPaletteProps,
  type CommandPaletteLabels,
  type CommandItem,
  type CommandGroup,
  type CommandPage,
} from './components/command-palette/command-palette';
export {
  fuzzyMatch,
  matchCommand,
  type FuzzyResult,
  type CommandMatch,
} from './components/command-palette/fuzzy';
export {
  Steps,
  type StepsProps,
  type StepItem,
  type StepStatus,
  type StepsLabels,
} from './components/steps/steps';
export {
  TableOfContents,
  ReadingProgress,
  type TableOfContentsProps,
  type TocItem,
  type ReadingProgressProps,
} from './components/table-of-contents/table-of-contents';
export { BackToTop, type BackToTopProps } from './components/back-to-top/back-to-top';
export {
  AppHeader,
  AppHeaderBrand,
  AppHeaderNav,
  AppHeaderNavLink,
  type AppHeaderProps,
  type AppHeaderBrandProps,
  type AppHeaderNavProps,
  type AppHeaderNavLinkProps,
} from './components/app-header/app-header';
export {
  Tooltip,
  TooltipProvider,
  type TooltipProps,
  type TooltipProviderProps,
} from './components/tooltip/tooltip';
export {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
  HoverCardCover,
  HoverCardAvatar,
  HoverCardBody,
  type HoverCardProps,
  type HoverCardTriggerProps,
  type HoverCardContentProps,
  type HoverCardSurface,
  type HoverCardAvatarProps,
} from './components/hover-card/hover-card';
export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogProgress,
  DialogFooter,
  type DialogProps,
  type DialogContentProps,
  type DialogHeaderProps,
  type DialogBodyProps,
} from './components/dialog/dialog';
export { Tour, type TourProps, type TourStep, type TourLabels } from './components/tour/tour';

/* ---------- phase 3 · batch 5: layout ---------- */
export {
  useFlip,
  animateLayout,
  createFlip,
  readLayout,
  FLIP_DURATION,
  FLIP_EASING,
  type UseFlipOptions,
  type AnimateLayoutOptions,
  type FlipController,
  type LayoutBox,
} from './lib/flip';
export {
  defaultBreakpoints,
  resolveResponsive,
  breakpointFor,
  type Breakpoints,
  type BreakpointKey,
  type Responsive,
} from './lib/responsive';
export {
  Stack,
  HStack,
  VStack,
  type StackProps,
  type StackDirection,
  type StackAlign,
  type StackJustify,
  type StackGap,
  type SpaceToken,
} from './components/stack/stack';
export {
  Grid,
  GridItem,
  type GridProps,
  type GridItemProps,
  type GridSpan,
} from './components/grid/grid';
export {
  Container,
  type ContainerProps,
  type ContainerSize,
} from './components/container/container';
export {
  AspectRatio,
  type AspectRatioProps,
  type AspectRatioFit,
} from './components/aspect-ratio/aspect-ratio';
export {
  ScrollArea,
  type ScrollAreaProps,
  type ScrollAreaType,
  type ScrollAreaOrientation,
} from './components/scroll-area/scroll-area';
export {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
  type ResizablePanelGroupProps,
  type ResizablePanelProps,
  type ResizableHandleProps,
  type ResizableDirection,
} from './components/resizable/resizable';
export {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarItem,
  SidebarFooter,
  SidebarTrigger,
  type SidebarProps,
  type SidebarHeaderProps,
  type SidebarContentProps,
  type SidebarGroupProps,
  type SidebarItemProps,
  type SidebarTriggerProps,
  type SidebarLabels,
} from './components/sidebar/sidebar';
export {
  AppShell,
  AppShellHeader,
  AppShellBurger,
  AppShellNavbar,
  AppShellMain,
  AppShellAside,
  useAppShell,
  type AppShellProps,
  type AppShellMainProps,
  type AppShellBreakpoints,
  type AppShellMode,
  type AppShellLabels,
} from './components/app-shell/app-shell';
export { Masonry, type MasonryProps } from './components/masonry/masonry';
export { Sticky, type StickyProps, type StickySide } from './components/sticky/sticky';

/* ---------- phase 5 · batch 6: data display (basics & lists) ---------- */
export {
  Avatar,
  AVATAR_SIZES,
  resolveAvatarSize,
  getInitials,
  type AvatarProps,
  type AvatarSize,
  type AvatarShape,
  type AvatarTone,
  type AvatarRing,
  type AvatarBadgePosition,
  type AvatarLoadingStatus,
} from './components/avatar/avatar';
export {
  AvatarGroup,
  sliceAvatarItems,
  type AvatarGroupProps,
  type AvatarGroupItem,
  type AvatarSliceResult,
} from './components/avatar/avatar-group';
export {
  List,
  ListSection,
  ListItem,
  type ListProps,
  type ListSectionProps,
  type ListItemProps,
} from './components/list/list';
export {
  VirtualList,
  type VirtualListProps,
  type VirtualListHandle,
  type VirtualListScrollToOptions,
  type VirtualListScrollbarMode,
} from './components/virtual-list/virtual-list';
export {
  computeFixedRange,
  VirtualOffsetIndex,
  type VirtualRange,
  type VirtualScrollAlign,
} from './components/virtual-list/virtual-math';
export {
  Descriptions,
  DescriptionsItem,
  type DescriptionsProps,
  type DescriptionsItemProps,
  type DescriptionItemData,
  type DescriptionCopyOptions,
  type DescriptionsColumns,
  type DescriptionsLayout,
  type DescriptionsSize,
} from './components/descriptions/descriptions';
export {
  Statistic,
  type StatisticProps,
  type StatisticSize,
  type StatisticAlign,
  type StatisticSurface,
} from './components/statistic/statistic';
export {
  formatStatisticNumber,
  resolveTrendTone,
  type StatisticTrend,
  type StatisticTrendConvention,
  type StatisticTrendTone,
  type StatisticFormatOptions,
} from './components/statistic/statistic-format';
export {
  Timeline,
  TimelineItem,
  type TimelineProps,
  type TimelineItemProps,
  type TimelineItemData,
  type TimelineOrientation,
  type TimelineMode,
  type TimelineItemStatus,
} from './components/timeline/timeline';
export {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  type AccordionProps,
  type AccordionSingleProps,
  type AccordionMultipleProps,
  type AccordionItemProps,
  type AccordionTriggerProps,
  type AccordionContentProps,
  type AccordionItemData,
  type AccordionVariant,
} from './components/accordion/accordion';
export {
  normalizeAccordionValue,
  toggleAccordionValue,
  nextAccordionFocusIndex,
  type AccordionType,
} from './components/accordion/accordion-state';
export {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
  type CollapsibleProps,
  type CollapsibleTriggerProps,
  type CollapsibleContentProps,
  type CollapsibleSurface,
} from './components/collapsible/collapsible';
export {
  Countdown,
  type CountdownProps,
  type CountdownVariant,
  type CountdownSize,
  type CountdownLabels,
} from './components/countdown/countdown';
export {
  computeRemainingMs,
  splitCountdown,
  formatCountdownSegments,
  advanceCountdownDeadline,
  type CountdownFormat,
  type CountdownParts,
  type CountdownUnitKey,
  type CountdownSegment,
} from './components/countdown/countdown-math';

/* ---------- phase 5 · batch 7: data display (tables, tree, media, board, security) ---------- */
export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
  type TableProps,
  type TableHeaderProps,
  type TableBodyProps,
  type TableFooterProps,
  type TableRowProps,
  type TableHeadProps,
  type TableCellProps,
  type TableCaptionProps,
  type TableVariant,
  type TableAlign,
  type TableScrollbarMode,
} from './components/table/table';
export {
  DataTable,
  type DataTableProps,
  type DataTableSelectionMode,
} from './components/data-table/data-table';
export {
  readColumnValue,
  buildDataTableSearchIndex,
  buildDataTableSearchMap,
  cycleSortState,
  filterDataTableRows,
  sortDataTableRows,
  paginateDataTableRows,
  computeSelectionSummary,
  toggleAllSelection,
  toggleRowSelection,
  type DataTableColumn,
  type DataTableSortDirection,
  type DataTableSortState,
  type DataTableSelectionSummary,
} from './components/data-table/data-table-engine';
export {
  Tree,
  type TreeProps,
  type TreeSelectionMode,
  type TreeNodeRenderState,
} from './components/tree/tree';
export {
  buildTreeIndex,
  filterTreeNodes,
  flattenVisibleTree,
  computeTreeCheckSets,
  toggleTreeNodeCheck,
  resolveTreeKeyAction,
  splitHighlightSegments,
  type TreeNodeData,
  type FlattenedTreeNode,
  type TreeIndex,
  type TreeFilterResult,
  type TreeCheckSets,
  type TreeKeyAction,
  type HighlightSegment,
} from './components/tree/tree-engine';
export { Carousel, type CarouselProps, type CarouselEffect } from './components/carousel/carousel';
export {
  resolveCarouselIndex,
  stepCarouselIndex,
  resolveSwipeDelta,
  getCarouselNavAvailability,
} from './components/carousel/carousel-math';
export {
  Image,
  type ImageProps,
  type ImageObjectFit,
  type ImageCaptionPosition,
  type ImagePreviewConfig,
} from './components/image/image';
export { Lightbox, type LightboxProps, type LightboxItem } from './components/lightbox/lightbox';
export {
  clampZoom,
  stepZoom,
  normalizeRotation,
  clampPanOffset,
} from './components/lightbox/lightbox-math';
export { Kanban, type KanbanProps } from './components/kanban/kanban';
export {
  groupCardsByColumn,
  getColumnWipStatus,
  moveKanbanCard,
  moveKanbanCardByDirection,
  type KanbanAccent,
  type KanbanWipStatus,
  type KanbanColumnData,
  type KanbanCardData,
  type KanbanMoveEvent,
} from './components/kanban/kanban-engine';
export {
  QRCode,
  type QRCodeProps,
  type QRCodeDotStyle,
  type QRCodeRenderMode,
  type QRCodeStatus,
} from './components/qr-code/qr-code';
export {
  encodeQRCode,
  encodeUtf8Bytes,
  type QRErrorCorrectionLevel,
  type QRMatrixResult,
} from './components/qr-code/qr-encoder';
export { Watermark, type WatermarkProps } from './components/watermark/watermark';
export {
  normalizeWatermarkLines,
  renderWatermarkTile,
  isElementInDarkTheme,
  type WatermarkTileOptions,
  type WatermarkTileResult,
} from './components/watermark/watermark-canvas';
