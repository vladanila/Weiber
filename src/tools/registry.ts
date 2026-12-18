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
  "pdf-sign": dynamic(() => import("@/tools/impl/PdfSign"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-viewer": dynamic(() => import("@/tools/impl/PdfViewer"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-split": dynamic(() => import("@/tools/impl/PdfSplit"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-ocr": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "word-to-pdf": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-to-excel": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-extract-images": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-password": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-compare": dynamic(() => import("@/tools/impl/DocumentStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-to-text": dynamic(() => import("@/tools/impl/PdfToText"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-metadata": dynamic(() => import("@/tools/impl/PdfMetadata"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "merge-pdf": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "images-to-pdf": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-organize": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-extract-delete": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-reverse": dynamic(() => import("@/tools/impl/PdfWorkbench"), {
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
  "audio-recorder": dynamic(() => import("@/tools/impl/AudioRecorder"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-merge": dynamic(() => import("@/tools/impl/AudioMerger"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-convert": dynamic(() => import("@/tools/impl/AudioConverter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-speed": dynamic(() => import("@/tools/impl/AudioSpeed"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "tone-generator": dynamic(() => import("@/tools/impl/ToneGenerator"), {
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
  "pdf-annotator": dynamic(() => import("@/tools/impl/PdfAnnotator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-watermark": dynamic(() => import("@/tools/impl/PdfWatermark"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-page-numbers": dynamic(() => import("@/tools/impl/PdfPageNumbers"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-flatten": dynamic(() => import("@/tools/impl/PdfFlatten"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-strip-metadata": dynamic(() => import("@/tools/impl/PdfStripMetadata"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-rotate": dynamic(() => import("@/tools/impl/PdfRotate"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "pdf-duplicate": dynamic(() => import("@/tools/impl/PdfDuplicate"), {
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
  "contact-sheet": dynamic(() => import("@/tools/impl/ContactSheet"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "batch-image": dynamic(() => import("@/tools/impl/BatchImage"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-resize": dynamic(() => import("@/tools/impl/ImageResize"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-crop": dynamic(() => import("@/tools/impl/PhotoStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-redact": dynamic(() => import("@/tools/impl/ImageRedact"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-watermark": dynamic(() => import("@/tools/impl/ImageWatermark"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-color-picker": dynamic(() => import("@/tools/impl/ImageColorPicker"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "batch-rename": dynamic(() => import("@/tools/impl/BatchRename"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "zip-extractor": dynamic(() => import("@/tools/impl/ArchiveStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "zip-creator": dynamic(() => import("@/tools/impl/ArchiveStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "duplicate-finder": dynamic(() => import("@/tools/impl/DuplicateFinder"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "folder-analyzer": dynamic(() => import("@/tools/impl/FolderAnalyzer"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "file-compare": dynamic(() => import("@/tools/impl/FileCompare"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-splitter": dynamic(() => import("@/tools/impl/ImageSplitter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "exif-viewer": dynamic(() => import("@/tools/impl/ExifViewer"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "palette-extractor": dynamic(() => import("@/tools/impl/PaletteExtractor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "jwt-decoder": dynamic(() => import("@/tools/impl/JwtDecoder"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "mime-lookup": dynamic(() => import("@/tools/impl/MimeLookup"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-diff": dynamic(() => import("@/tools/impl/ImageDiff"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-border": dynamic(() => import("@/tools/impl/ImageBorder"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "url-parser": dynamic(() => import("@/tools/impl/UrlParser"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-normalize": dynamic(() => import("@/tools/impl/AudioNormalize"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "signature-extractor": dynamic(() => import("@/tools/impl/SignatureExtractor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "remove-solid-bg": dynamic(() => import("@/tools/impl/RemoveSolidBg"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-effects": dynamic(() => import("@/tools/impl/ImageEffects"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-stitch": dynamic(() => import("@/tools/impl/ImageStitch"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-base64": dynamic(() => import("@/tools/impl/ImageBase64"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "image-ascii": dynamic(() => import("@/tools/impl/ImageAscii"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "yaml-json": dynamic(() => import("@/tools/impl/YamlJsonConverter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "json-to-ts": dynamic(() => import("@/tools/impl/JsonToTs"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "sql-formatter": dynamic(() => import("@/tools/impl/SqlFormatter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "base64-tool": dynamic(() => import("@/tools/impl/Base64Tool"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "html-entities": dynamic(() => import("@/tools/impl/HtmlEntities"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "cron-helper": dynamic(() => import("@/tools/impl/CronHelper"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "chmod-calc": dynamic(() => import("@/tools/impl/ChmodCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "cidr-calc": dynamic(() => import("@/tools/impl/CidrCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "glass-generator": dynamic(() => import("@/tools/impl/GlassGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "css-clamp": dynamic(() => import("@/tools/impl/CssClamp"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "color-blindness": dynamic(() => import("@/tools/impl/ColorBlindness"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "totp-generator": dynamic(() => import("@/tools/impl/TotpGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "keypair-generator": dynamic(() => import("@/tools/impl/KeypairGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "text-redactor": dynamic(() => import("@/tools/impl/TextRedactor"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-silence-trim": dynamic(() => import("@/tools/impl/AudioSilenceTrim"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "metronome": dynamic(() => import("@/tools/impl/MetronomeTool"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "extract-entities": dynamic(() => import("@/tools/impl/ExtractEntities"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "finance-calc": dynamic(() => import("@/tools/impl/FinanceCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "qr-scanner": dynamic(() => import("@/tools/impl/QrScanner"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "scientific-calc": dynamic(() => import("@/tools/impl/ScientificCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "curl-converter": dynamic(() => import("@/tools/impl/CurlConverter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "xml-formatter": dynamic(() => import("@/tools/impl/XmlFormatter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "keyboard-inspector": dynamic(() => import("@/tools/impl/KeyboardInspector"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "json-flatten": dynamic(() => import("@/tools/impl/JsonFlatten"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "mock-data": dynamic(() => import("@/tools/impl/MockDataGen"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "circle-crop": dynamic(() => import("@/tools/impl/CircleCrop"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "sprite-sheet": dynamic(() => import("@/tools/impl/SpriteSheet"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "frequency-sweep": dynamic(() => import("@/tools/impl/FrequencySweep"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "dtmf-generator": dynamic(() => import("@/tools/impl/DtmfGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "audio-spectrogram": dynamic(() => import("@/tools/impl/AudioSpectrogram"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "svg-to-png": dynamic(() => import("@/tools/impl/SvgToPng"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "jsonpath-tester": dynamic(() => import("@/tools/impl/JsonPathTester"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "number-words": dynamic(() => import("@/tools/impl/NumberWords"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "semver-calc": dynamic(() => import("@/tools/impl/SemverCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "word-counter": dynamic(() => import("@/tools/impl/WordCounter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "text-transform": dynamic(() => import("@/tools/impl/TextTransform"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "text-replace": dynamic(() => import("@/tools/impl/TextReplace"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "lorem-generator": dynamic(() => import("@/tools/impl/LoremGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "text-compare": dynamic(() => import("@/tools/impl/TextCompare"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "contrast-checker": dynamic(() => import("@/tools/impl/ContrastChecker"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "color-converter": dynamic(() => import("@/tools/impl/ColorConverter"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "shadow-generator": dynamic(() => import("@/tools/impl/ShadowStudio"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "svg-optimizer": dynamic(() => import("@/tools/impl/SvgOptimizer"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "favicon-generator": dynamic(() => import("@/tools/impl/FaviconGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "password-generator": dynamic(() => import("@/tools/impl/PasswordGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "uuid-generator": dynamic(() => import("@/tools/impl/UuidGenerator"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "exif-stripper": dynamic(() => import("@/tools/impl/ExifStripper"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "url-cleaner": dynamic(() => import("@/tools/impl/UrlCleaner"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "percentage-calc": dynamic(() => import("@/tools/impl/PercentageCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "date-time-calc": dynamic(() => import("@/tools/impl/DateTimeCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "focus-timer": dynamic(() => import("@/tools/impl/FocusTimer"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "number-base": dynamic(() => import("@/tools/impl/NumberBaseCalc"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
  "random-picker": dynamic(() => import("@/tools/impl/RandomPicker"), {
    ssr: false,
    loading: ToolChunkFallback,
  }),
};

export function hasRegisteredTool(slug: string): boolean {
  return Boolean(TOOL_REGISTRY[slug]);
}
