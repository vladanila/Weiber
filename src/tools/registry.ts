"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { ToolChunkFallback } from "@/components/ToolChunkFallback";
import type { ToolComponentProps } from "@/tools/types";

/**
 * Lazy tool registry using next/dynamic(() => import(...), { ssr: false }).
 * Each entry code-splits its implementation into an on-demand browser chunk.
 */
export const TOOL_REGISTRY: Partial<
  Record<string, ComponentType<ToolComponentProps>>
> = {
  "json-formatter": dynamic(() => import("@/tools/impl/JsonLab"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "gradient-lab": dynamic(() => import("@/tools/impl/GradientLab"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "hash-generator": dynamic(() => import("@/tools/impl/HashLab"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "csv-studio": dynamic(() => import("@/tools/impl/CsvStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "diff-checker": dynamic(() => import("@/tools/impl/DiffInspector"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "regex-tester": dynamic(() => import("@/tools/impl/RegexPlayground"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-compress": dynamic(() => import("@/tools/impl/ImageCompressor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-inspector": dynamic(() => import("@/tools/impl/AudioInspector"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-studio": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "zip-studio": dynamic(() => import("@/tools/impl/ArchiveStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "markdown-studio": dynamic(() => import("@/tools/impl/MarkdownStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "unit-converter": dynamic(() => import("@/tools/impl/UnitMatrix"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-convert": dynamic(() => import("@/tools/impl/FormatConverter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "screenshot-studio": dynamic(() => import("@/tools/impl/FrameStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "qr-studio": dynamic(() => import("@/tools/impl/QrStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-trimmer": dynamic(() => import("@/tools/impl/AudioClipper"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "video-frame-grab": dynamic(() => import("@/tools/impl/FrameExtractor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "gif-maker": dynamic(() => import("@/tools/impl/ClipToGif"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-to-images": dynamic(() => import("@/tools/impl/PdfToImages"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-redact": dynamic(() => import("@/tools/impl/PdfRedactor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-compress": dynamic(() => import("@/tools/impl/PdfCompressor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "photo-editor": dynamic(() => import("@/tools/impl/PhotoStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
};

export function hasRegisteredTool(slug: string): boolean {
  return Boolean(TOOL_REGISTRY[slug]);
}
