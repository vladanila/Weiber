// Only list destinations with a working file import for this output.
export const FILE_WORKFLOWS = {
  "pdf-studio": ["pdf-compress", "pdf-watermark", "pdf-page-numbers", "pdf-viewer"],
  "pdf-compress": ["pdf-watermark", "pdf-page-numbers", "pdf-sign", "pdf-viewer"],
  "photo-editor": ["image-compress", "image-resize", "image-convert", "image-watermark"],
  "image-resize": ["image-compress", "image-convert", "image-watermark", "images-to-pdf"],
  "image-convert": ["image-compress", "image-resize", "photo-editor", "images-to-pdf"],
  "audio-convert": ["audio-trimmer", "audio-normalize", "audio-speed", "audio-inspector"],
  "pdf-strip-metadata": ["pdf-compress", "pdf-watermark", "pdf-sign", "pdf-viewer"],
  "pdf-rotate": ["pdf-watermark", "pdf-page-numbers", "pdf-compress", "pdf-to-images"],
  "pdf-watermark": ["pdf-page-numbers", "pdf-sign", "pdf-compress", "pdf-to-images"],
  "pdf-page-numbers": ["pdf-watermark", "pdf-strip-metadata", "pdf-compress", "pdf-sign"],
  "audio-merge": ["audio-speed", "audio-convert", "audio-trimmer", "audio-inspector"],
  "circle-crop": ["image-compress", "image-resize", "image-watermark", "images-to-pdf"],
  "image-border": ["image-compress", "image-resize", "image-watermark", "images-to-pdf"],
  "image-compress": ["image-convert", "image-resize", "image-watermark", "image-crop", "images-to-pdf"],
  "exif-viewer": ["exif-stripper", "image-compress", "image-resize"],
  "audio-trimmer": ["audio-normalize", "audio-silence-trim", "audio-convert"],
  "audio-recorder": ["audio-trimmer", "audio-normalize", "audio-silence-trim"],
  "video-frame-grab": ["photo-editor", "circle-crop", "image-effects"],
  "pdf-to-images": ["image-compress", "contact-sheet", "palette-extractor"],
} as const;

export type WorkflowSource = keyof typeof FILE_WORKFLOWS;
