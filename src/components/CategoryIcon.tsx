import {
  Activity,
  AlignJustify,
  AlignLeft,
  AppWindow,
  Archive,
  ArrowDownUp,
  Binary,
  BookOpen,
  Braces,
  Calculator,
  CalendarClock,
  Camera,
  CaseSensitive,
  CheckSquare,
  Code2,
  Contrast,
  Copy,
  CopyCheck,
  CopyPlus,
  Crop,
  Dices,
  EyeOff,
  FileDiff,
  FileSearch,
  FileText,
  Film,
  Fingerprint,
  FolderOpen,
  FolderPlus,
  Frame,
  Gauge,
  GitCompare,
  GitCompareArrows,
  Globe,
  Grid2x2,
  HardDrive,
  Hash,
  Highlighter,
  Image as ImageIcon,
  ImagePlus,
  Images,
  Info,
  Key,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  ListPlus,
  Maximize2,
  Mic,
  Minimize2,
  PackageOpen,
  Paintbrush,
  Palette,
  PenTool,
  Percent,
  Pipette,
  QrCode,
  Radio,
  RefreshCw,
  Replace,
  RotateCw,
  Scale,
  Scissors,
  Search,
  ShieldCheck,
  ShieldOff,
  Shrink,
  Sliders,
  Square,
  SquareStack,
  Stamp,
  Table2,
  Tag,
  Timer,
  Type,
  Wand2,
} from "lucide-react";
import type { CategoryId } from "@/data/catalog";

interface CategoryIconProps {
  categoryId: CategoryId;
  className?: string;
  strokeWidth?: number;
}

const CATEGORY_ICON_MAP = {
  images: ImageIcon,
  pdf: FileText,
  data: Table2,
  developer: Code2,
  text: Type,
  design: Palette,
  media: Film,
  security: ShieldCheck,
  files: FolderOpen,
  utilities: Calculator,
} as const;

const TOOL_ICON_MAP = {
  "photo-editor": Sliders,
  "image-compress": Minimize2,
  "image-convert": RefreshCw,
  "screenshot-studio": Frame,
  "contact-sheet": Grid2x2,
  "batch-image": Images,
  "image-resize": Maximize2,
  "image-crop": Crop,
  "image-redact": EyeOff,
  "image-watermark": Stamp,
  "image-color-picker": Pipette,
  "image-splitter": Grid2x2,
  "exif-viewer": Info,
  "image-diff": GitCompare,
  "image-border": Square,
  "pdf-studio": Layers,
  "pdf-sign": PenTool,
  "pdf-compress": Shrink,
  "pdf-viewer": BookOpen,
  "pdf-split": Scissors,
  "merge-pdf": Copy,
  "images-to-pdf": ImagePlus,
  "pdf-to-images": Images,
  "pdf-to-text": AlignLeft,
  "pdf-organize": LayoutGrid,
  "pdf-extract-delete": CheckSquare,
  "pdf-reverse": ArrowDownUp,
  "pdf-metadata": Tag,
  "pdf-redact": EyeOff,
  "pdf-annotator": Highlighter,
  "pdf-watermark": Stamp,
  "pdf-page-numbers": Hash,
  "pdf-flatten": Layers,
  "pdf-strip-metadata": ShieldOff,
  "pdf-rotate": RotateCw,
  "pdf-duplicate": CopyPlus,
  "json-formatter": Braces,
  "csv-studio": Table2,
  "regex-tester": Code2,
  "diff-checker": GitCompareArrows,
  "url-parser": Globe,
  "markdown-studio": FileText,
  "word-counter": Hash,
  "text-transform": CaseSensitive,
  "text-replace": Search,
  "lorem-generator": AlignJustify,
  "text-compare": GitCompare,
  "gradient-lab": Palette,
  "contrast-checker": Contrast,
  "color-converter": Paintbrush,
  "shadow-generator": SquareStack,
  "svg-optimizer": Wand2,
  "favicon-generator": AppWindow,
  "palette-extractor": Palette,
  "audio-inspector": Activity,
  "audio-trimmer": Scissors,
  "audio-recorder": Mic,
  "audio-merge": ListPlus,
  "audio-convert": RefreshCw,
  "audio-speed": Gauge,
  "tone-generator": Radio,
  "audio-normalize": Sliders,
  "video-frame-grab": Camera,
  "gif-maker": Film,
  "hash-generator": Fingerprint,
  "password-generator": KeyRound,
  "uuid-generator": Key,
  "exif-stripper": ShieldOff,
  "url-cleaner": Link2,
  "jwt-decoder": KeyRound,
  "zip-studio": Archive,
  "batch-rename": Replace,
  "zip-extractor": PackageOpen,
  "zip-creator": FolderPlus,
  "duplicate-finder": CopyCheck,
  "folder-analyzer": HardDrive,
  "file-compare": FileDiff,
  "mime-lookup": FileSearch,
  "qr-studio": QrCode,
  "unit-converter": Scale,
  "percentage-calc": Percent,
  "date-time-calc": CalendarClock,
  "focus-timer": Timer,
  "number-base": Binary,
  "random-picker": Dices,
} as const;

export function CategoryIcon({
  categoryId,
  className = "size-4",
  strokeWidth,
}: CategoryIconProps) {
  const Icon = CATEGORY_ICON_MAP[categoryId] ?? Code2;
  return (
    <Icon
      className={className}
      strokeWidth={strokeWidth}
      aria-hidden="true"
    />
  );
}

interface ToolIconProps {
  slug: string;
  categoryId: CategoryId;
  className?: string;
  strokeWidth?: number;
}

export function ToolIcon({
  slug,
  categoryId,
  className = "size-4",
  strokeWidth = 1.9,
}: ToolIconProps) {
  const Icon =
    TOOL_ICON_MAP[slug as keyof typeof TOOL_ICON_MAP] ??
    CATEGORY_ICON_MAP[categoryId] ??
    Code2;
  return (
    <Icon
      className={className}
      strokeWidth={strokeWidth}
      aria-hidden="true"
    />
  );
}
