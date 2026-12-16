import type { CategoryMeta, ToolEntry } from "@/data/catalog";

export interface StagedInputPayload {
  targetSlug: string;
  id: string;
  mode: "file" | "text";
  file?: File;
  text?: string;
  name: string;
  mime: string;
  size: number;
  createdAt: number;
}

export type ToastTone = "info" | "success" | "warn";

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface ToolComponentProps {
  tool: ToolEntry;
  category: CategoryMeta;
  stagedInput: StagedInputPayload | null;
  onClearStagedInput: () => void;
  onRecordFile: (file: File, toolSlug?: string) => void;
  notify: (message: string, tone?: ToastTone) => void;
}
