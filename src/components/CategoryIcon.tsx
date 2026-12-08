import {
  Archive,
  Calculator,
  Code2,
  FileText,
  Film,
  Image as ImageIcon,
  Palette,
  ShieldCheck,
  Table2,
  Type,
} from "lucide-react";
import type { CategoryId } from "@/data/catalog";

interface CategoryIconProps {
  categoryId: CategoryId;
  className?: string;
}

const ICON_MAP = {
  images: ImageIcon,
  pdf: FileText,
  data: Table2,
  developer: Code2,
  text: Type,
  design: Palette,
  media: Film,
  security: ShieldCheck,
  files: Archive,
  utilities: Calculator,
} as const;

export function CategoryIcon({
  categoryId,
  className = "size-4",
}: CategoryIconProps) {
  const Icon = ICON_MAP[categoryId] ?? Code2;
  return <Icon className={className} aria-hidden="true" />;
}
