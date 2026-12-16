export type ImageOutputFormat = "image/webp" | "image/jpeg" | "image/png" | "image/avif";

export interface ImageEncodeResult {
  blob: Blob;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  actualMime: string;
}

export const IMAGE_FORMAT_OPTIONS: Array<{
  mime: ImageOutputFormat;
  label: string;
  ext: string;
}> = [
  { mime: "image/webp", label: "WebP", ext: "webp" },
  { mime: "image/jpeg", label: "JPEG", ext: "jpg" },
  { mime: "image/png", label: "PNG", ext: "png" },
  { mime: "image/avif", label: "AVIF", ext: "avif" },
];

export interface DecodedImageAsset {
  width: number;
  height: number;
  draw: (
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    dx: number,
    dy: number,
    dw: number,
    dh: number
  ) => void;
  release: () => void;
}

function parseSvgDimensions(svgText: string): {
  width: number;
  height: number;
  hasExplicitSize: boolean;
} {
  const svgTag = svgText.match(/<svg\b[^>]*>/i)?.[0] ?? "";
  const widthAttr = svgTag.match(/\bwidth\s*=\s*["']\s*([\d.]+)\s*(?:px)?\s*["']/i)?.[1];
  const heightAttr = svgTag.match(/\bheight\s*=\s*["']\s*([\d.]+)\s*(?:px)?\s*["']/i)?.[1];
  const viewBox = svgTag
    .match(/\bviewBox\s*=\s*["']([^"']+)["']/i)?.[1]
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);

  const w = widthAttr ? Number(widthAttr) : NaN;
  const h = heightAttr ? Number(heightAttr) : NaN;
  if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0) {
    return { width: Math.round(w), height: Math.round(h), hasExplicitSize: true };
  }
  if (
    viewBox &&
    viewBox.length === 4 &&
    Number.isFinite(viewBox[2]) &&
    viewBox[2] > 0 &&
    Number.isFinite(viewBox[3]) &&
    viewBox[3] > 0
  ) {
    return {
      width: Math.round(viewBox[2]),
      height: Math.round(viewBox[3]),
      hasExplicitSize: false,
    };
  }
  return { width: 512, height: 512, hasExplicitSize: false };
}

function injectSvgPixelSize(
  svgText: string,
  dims: { width: number; height: number }
): string {
  return svgText.replace(/<svg\b([^>]*)>/i, (_, attrs: string) => {
    const cleanedAttrs = attrs
      .replace(/\s*\bwidth\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\s*\bheight\s*=\s*["'][^"']*["']/gi, "");
    return `<svg${cleanedAttrs} width="${dims.width}" height="${dims.height}">`;
  });
}

function isSvgBlob(source: Blob): boolean {
  if (source.type.toLowerCase().includes("svg")) return true;
  return source instanceof File && source.name.toLowerCase().endsWith(".svg");
}

export async function decodeImageAsset(
  source: Blob | string
): Promise<DecodedImageAsset> {
  if (typeof source === "string" || isSvgBlob(source)) {
    const rawSvg = typeof source === "string" ? source : await source.text();
    const cleanedSvg = rawSvg.replace(/<script[\s\S]*?<\/script>/gi, "");
    const dims = parseSvgDimensions(cleanedSvg);
    const normalizedSvg = dims.hasExplicitSize
      ? cleanedSvg
      : injectSvgPixelSize(cleanedSvg, dims);
    const svgBlob = new Blob([normalizedSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(svgBlob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Failed to decode SVG markup"));
        el.src = objectUrl;
      });
      return {
        width: dims.width,
        height: dims.height,
        draw: (ctx, dx, dy, dw, dh) => ctx.drawImage(img, dx, dy, dw, dh),
        release: () => URL.revokeObjectURL(objectUrl),
      };
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      throw err;
    }
  }

  const bitmap = await createImageBitmap(source);
  return {
    width: bitmap.width,
    height: bitmap.height,
    draw: (ctx, dx, dy, dw, dh) => ctx.drawImage(bitmap, dx, dy, dw, dh),
    release: () => bitmap.close(),
  };
}

function encodeHtmlCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageOutputFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) {
          reject(new Error("Image encoding failed"));
          return;
        }
        resolve(b);
      },
      format,
      quality
    );
  });
}

export async function renderDrawnCanvasToBlob(
  width: number,
  height: number,
  format: ImageOutputFormat,
  quality: number,
  paint: (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void
): Promise<Blob> {
  if (typeof OffscreenCanvas !== "undefined") {
    const offscreen = new OffscreenCanvas(width, height);
    const ctx = offscreen.getContext("2d");
    if (ctx) {
      paint(ctx);
      try {
        return await offscreen.convertToBlob({ type: format, quality });
      } catch {
        // Fallback to HTMLCanvasElement if format (e.g. AVIF) is unsupported in OffscreenCanvas
      }
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  paint(ctx);
  return encodeHtmlCanvasToBlob(canvas, format, quality);
}

export async function compressImageFile(
  file: Blob,
  options: {
    format: ImageOutputFormat;
    quality: number; // 1..100
    maxWidth: number | null;
  }
): Promise<ImageEncodeResult> {
  const bitmap = await createImageBitmap(file);
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;

    let targetWidth = originalWidth;
    let targetHeight = originalHeight;
    if (options.maxWidth && options.maxWidth > 0 && originalWidth > options.maxWidth) {
      const ratio = options.maxWidth / originalWidth;
      targetWidth = Math.round(originalWidth * ratio);
      targetHeight = Math.max(1, Math.round(originalHeight * ratio));
    }

    const q = Math.max(0.05, Math.min(1, options.quality / 100));
    const blob = await renderDrawnCanvasToBlob(
      targetWidth,
      targetHeight,
      options.format,
      q,
      (ctx) => {
        if (options.format === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetWidth, targetHeight);
        }
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      }
    );

    return {
      blob,
      width: targetWidth,
      height: targetHeight,
      originalWidth,
      originalHeight,
      actualMime: blob.type || options.format,
    };
  } finally {
    bitmap.close();
  }
}

export async function convertImageAsset(
  source: Blob | string,
  options: {
    format: ImageOutputFormat;
    quality: number; // 1..100
    scale: number; // 0.25..4
    backgroundColor: string | null;
  }
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const originalWidth = asset.width;
    const originalHeight = asset.height;
    const rawScale = Math.max(0.25, Math.min(4, options.scale));
    const maxEdge = 6144;
    const clampedScale = Math.min(
      rawScale,
      maxEdge / Math.max(1, originalWidth),
      maxEdge / Math.max(1, originalHeight)
    );
    const targetWidth = Math.max(1, Math.round(originalWidth * clampedScale));
    const targetHeight = Math.max(1, Math.round(originalHeight * clampedScale));
    const q = Math.max(0.05, Math.min(1, options.quality / 100));
    const fillBg =
      options.backgroundColor ?? (options.format === "image/jpeg" ? "#ffffff" : null);

    const blob = await renderDrawnCanvasToBlob(
      targetWidth,
      targetHeight,
      options.format,
      q,
      (ctx) => {
        if (fillBg) {
          ctx.fillStyle = fillBg;
          ctx.fillRect(0, 0, targetWidth, targetHeight);
        } else {
          ctx.clearRect(0, 0, targetWidth, targetHeight);
        }
        asset.draw(ctx, 0, 0, targetWidth, targetHeight);
      }
    );

    return {
      blob,
      width: targetWidth,
      height: targetHeight,
      originalWidth,
      originalHeight,
      actualMime: blob.type || options.format,
    };
  } finally {
    asset.release();
  }
}

export interface FrameBackdropPreset {
  id: string;
  label: string;
  angleDeg: number;
  stops: [string, string, ...string[]];
}

export const FRAME_BACKDROP_PRESETS: FrameBackdropPreset[] = [
  {
    id: "teal-obsidian",
    label: "Teal Obsidian",
    angleDeg: 135,
    stops: ["#0b132b", "#153243", "#1e6f68", "#2dd4bf"],
  },
  {
    id: "porcelain-sand",
    label: "Porcelain Sand",
    angleDeg: 135,
    stops: ["#f7f6f2", "#eae4d8", "#d6e2df"],
  },
  {
    id: "sunset-ember",
    label: "Sunset Ember",
    angleDeg: 125,
    stops: ["#241432", "#7a2852", "#d95d39", "#f59e0b"],
  },
  {
    id: "midnight-indigo",
    label: "Midnight Indigo",
    angleDeg: 145,
    stops: ["#0b0d12", "#1e1b4b", "#3730a3", "#0ea5e9"],
  },
  {
    id: "emerald-mint",
    label: "Emerald Mint",
    angleDeg: 135,
    stops: ["#064e3b", "#0f766e", "#34d399"],
  },
  {
    id: "graphite-clean",
    label: "Graphite Dark",
    angleDeg: 180,
    stops: ["#181b22", "#111318"],
  },
];

export type FrameAspectRatio = "auto" | "16:9" | "4:3" | "1:1" | "9:16";

export interface FrameStudioConfig {
  backdropId: string;
  aspectRatio: FrameAspectRatio;
  padding: number;
  cornerRadius: number;
  shadowDepth: number;
  chromeBar: "none" | "dark" | "light";
  format: "image/png" | "image/webp" | "image/jpeg";
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function renderFramedScreenshot(
  source: Blob,
  config: FrameStudioConfig
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const baseMaxEdge = 1600;
    const scale =
      Math.max(asset.width, asset.height) > baseMaxEdge
        ? baseMaxEdge / Math.max(asset.width, asset.height)
        : 1;
    const imgW = Math.max(64, Math.round(asset.width * scale));
    const imgH = Math.max(64, Math.round(asset.height * scale));
    const chromeHeight = config.chromeBar === "none" ? 0 : Math.max(28, Math.round(imgW * 0.032));
    const cardW = imgW;
    const cardH = imgH + chromeHeight;
    const pad = Math.max(16, config.padding);

    let canvasW = cardW + pad * 2;
    let canvasH = cardH + pad * 2;

    if (config.aspectRatio !== "auto") {
      const [rw, rh] = config.aspectRatio.split(":").map(Number);
      const targetRatio = rw / rh;
      const currentRatio = canvasW / canvasH;
      if (currentRatio < targetRatio) {
        canvasW = Math.round(canvasH * targetRatio);
      } else {
        canvasH = Math.round(canvasW / targetRatio);
      }
    }

    const preset =
      FRAME_BACKDROP_PRESETS.find((p) => p.id === config.backdropId) ??
      FRAME_BACKDROP_PRESETS[0];

    const blob = await renderDrawnCanvasToBlob(
      canvasW,
      canvasH,
      config.format,
      0.94,
      (ctx) => {
        const rad = ((preset.angleDeg - 90) * Math.PI) / 180;
        const halfDiag = Math.hypot(canvasW, canvasH) / 2;
        const cx = canvasW / 2;
        const cy = canvasH / 2;
        const grad = ctx.createLinearGradient(
          cx - Math.cos(rad) * halfDiag,
          cy - Math.sin(rad) * halfDiag,
          cx + Math.cos(rad) * halfDiag,
          cy + Math.sin(rad) * halfDiag
        );
        preset.stops.forEach((color, idx) => {
          grad.addColorStop(
            preset.stops.length === 1 ? 0 : idx / (preset.stops.length - 1),
            color
          );
        });
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvasW, canvasH);

        const cardX = Math.round((canvasW - cardW) / 2);
        const cardY = Math.round((canvasH - cardH) / 2);

        // Drop shadow layer
        if (config.shadowDepth > 0) {
          ctx.save();
          ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
          ctx.shadowBlur = config.shadowDepth * 2;
          ctx.shadowOffsetY = Math.round(config.shadowDepth * 0.65);
          ctx.fillStyle = "rgba(11, 13, 18, 0.9)";
          drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, config.cornerRadius);
          ctx.fill();
          ctx.restore();
        }

        // Clipped framed content
        ctx.save();
        drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, config.cornerRadius);
        ctx.clip();

        if (config.chromeBar !== "none" && chromeHeight > 0) {
          ctx.fillStyle = config.chromeBar === "dark" ? "#1c202a" : "#eceae4";
          ctx.fillRect(cardX, cardY, cardW, chromeHeight);
          const dotRadius = Math.max(4, Math.round(chromeHeight * 0.16));
          const dotY = cardY + Math.round(chromeHeight / 2);
          const dotColors = ["#ef4444", "#f59e0b", "#10b981"];
          dotColors.forEach((dotColor, i) => {
            ctx.beginPath();
            ctx.arc(
              cardX + Math.round(chromeHeight * 0.55) + i * Math.round(dotRadius * 3.1),
              dotY,
              dotRadius,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = dotColor;
            ctx.fill();
          });
        }

        asset.draw(ctx, cardX, cardY + chromeHeight, imgW, imgH);
        ctx.restore();
      }
    );

    return {
      blob,
      width: canvasW,
      height: canvasH,
      originalWidth: asset.width,
      originalHeight: asset.height,
      actualMime: blob.type || config.format,
    };
  } finally {
    asset.release();
  }
}

export type PhotoCropAspect = "original" | "16:9" | "4:3" | "1:1" | "9:16";

export interface PhotoEditConfig {
  rotateDeg: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  aspectPreset: PhotoCropAspect;
  insetPct: number; // 0..35 centered zoom crop
  brightness: number; // 50..150
  contrast: number; // 50..150
  saturate: number; // 0..200
  sepia: number; // 0..100
  blur: number; // 0..8
  captionText: string;
  format: "image/png" | "image/webp" | "image/jpeg";
  quality: number; // 10..100
}

export const DEFAULT_PHOTO_EDITS: PhotoEditConfig = {
  rotateDeg: 0,
  flipH: false,
  flipV: false,
  aspectPreset: "original",
  insetPct: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  blur: 0,
  captionText: "",
  format: "image/png",
  quality: 92,
};

export const PHOTO_FILTER_PRESETS: Array<{
  id: string;
  label: string;
  patch: Pick<PhotoEditConfig, "brightness" | "contrast" | "saturate" | "sepia" | "blur">;
}> = [
  {
    id: "natural",
    label: "Natural",
    patch: { brightness: 100, contrast: 100, saturate: 100, sepia: 0, blur: 0 },
  },
  {
    id: "punchy",
    label: "Punchy",
    patch: { brightness: 104, contrast: 116, saturate: 124, sepia: 0, blur: 0 },
  },
  {
    id: "mono",
    label: "Monochrome",
    patch: { brightness: 102, contrast: 120, saturate: 0, sepia: 0, blur: 0 },
  },
  {
    id: "warm",
    label: "Warm Film",
    patch: { brightness: 103, contrast: 108, saturate: 112, sepia: 28, blur: 0 },
  },
];

export async function renderEditedPhoto(
  source: Blob,
  edits: PhotoEditConfig
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const swapped = edits.rotateDeg === 90 || edits.rotateDeg === 270;
    const rotW = swapped ? asset.height : asset.width;
    const rotH = swapped ? asset.width : asset.height;

    let cropW = rotW;
    let cropH = rotH;
    if (edits.aspectPreset !== "original") {
      const [rw, rh] = edits.aspectPreset.split(":").map(Number);
      const targetRatio = rw / rh;
      const currentRatio = rotW / rotH;
      if (currentRatio > targetRatio) {
        cropH = rotH;
        cropW = Math.round(rotH * targetRatio);
      } else {
        cropW = rotW;
        cropH = Math.round(rotW / targetRatio);
      }
    }

    const insetScale = Math.max(0.55, Math.min(1, 1 - edits.insetPct / 100));
    cropW = Math.max(16, Math.round(cropW * insetScale));
    cropH = Math.max(16, Math.round(cropH * insetScale));

    const maxEdge = 4096;
    const outScale = Math.min(
      1,
      maxEdge / Math.max(1, cropW),
      maxEdge / Math.max(1, cropH)
    );
    const outW = Math.max(1, Math.round(cropW * outScale));
    const outH = Math.max(1, Math.round(cropH * outScale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    if (edits.format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.save();
    if ("filter" in ctx) {
      ctx.filter = `brightness(${edits.brightness}%) contrast(${edits.contrast}%) saturate(${edits.saturate}%) sepia(${edits.sepia}%) blur(${edits.blur}px)`;
    }
    ctx.translate(outW / 2, outH / 2);
    ctx.scale(
      (edits.flipH ? -1 : 1) * outScale,
      (edits.flipV ? -1 : 1) * outScale
    );
    ctx.rotate((edits.rotateDeg * Math.PI) / 180);
    asset.draw(ctx, -asset.width / 2, -asset.height / 2, asset.width, asset.height);
    ctx.restore();

    const stamp = edits.captionText.trim();
    if (stamp) {
      ctx.save();
      ctx.filter = "none";
      const fontSize = Math.max(16, Math.round(Math.min(outW, outH) * 0.032));
      ctx.font = `600 ${fontSize}px sans-serif`;
      const metrics = ctx.measureText(stamp);
      const padX = Math.round(fontSize * 0.65);
      const padY = Math.round(fontSize * 0.4);
      const boxW = Math.min(outW - 24, Math.ceil(metrics.width) + padX * 2);
      const boxH = fontSize + padY * 2;
      const boxX = outW - boxW - Math.round(outW * 0.03);
      const boxY = outH - boxH - Math.round(outH * 0.03);
      ctx.fillStyle = "rgba(11, 13, 18, 0.72)";
      drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, Math.round(boxH / 2));
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.textBaseline = "middle";
      ctx.fillText(stamp, boxX + padX, boxY + boxH / 2, boxW - padX * 2);
      ctx.restore();
    }

    const q = Math.max(0.1, Math.min(1, edits.quality / 100));
    const blob = await encodeHtmlCanvasToBlob(canvas, edits.format, q);

    return {
      blob,
      width: outW,
      height: outH,
      originalWidth: asset.width,
      originalHeight: asset.height,
      actualMime: blob.type || edits.format,
    };
  } finally {
    asset.release();
  }
}

/**
 * Generates a rich synthetic PNG test image locally in-memory so users can
 * test compression & format conversion without picking an external file.
 */
export async function generateSamplePhotoFile(): Promise<File> {
  const width = 1280;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, "#0b132b");
  sky.addColorStop(0.5, "#1c2541");
  sky.addColorStop(1, "#2dd4bf");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative studio shapes & gradients for realistic compression savings
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.arc(
      (i * 197) % width,
      (i * 131) % height,
      50 + ((i * 29) % 140),
      0,
      Math.PI * 2
    );
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(45, 212, 191, 0.16)" : "rgba(245, 158, 11, 0.16)";
    ctx.fill();
  }

  ctx.fillStyle = "#f3f5f9";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("WEIBER STUDIO", 80, 140);
  ctx.fillStyle = "rgba(243, 245, 249, 0.78)";
  ctx.font = "28px monospace";
  ctx.fillText("1280 x 800 · OffscreenCanvas Test Frame", 80, 196);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to create sample PNG"))),
      "image/png"
    );
  });
  return new File([blob], "weiber-sample-frame.png", { type: "image/png" });
}

export async function generateSamplePhotoSet(count = 6): Promise<File[]> {
  const palettes: Array<[string, string, string]> = [
    ["#0b132b", "#2dd4bf", "Coastal Horizon"],
    ["#3b0764", "#f43f5e", "Evening Neon"],
    ["#14532d", "#34d399", "Forest Canopy"],
    ["#78350f", "#f59e0b", "Amber Desert"],
    ["#1e1b4b", "#38bdf8", "Nordic Midnight"],
    ["#312e81", "#c084fc", "Studio Gradient"],
  ];

  const files: File[] = [];
  for (let i = 0; i < count; i++) {
    const [c1, c2, title] = palettes[i % palettes.length];
    const width = 960;
    const height = 640;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.arc(width * 0.72, height * 0.34, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(title, 56, 120);
    ctx.font = "22px monospace";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.fillText(`IMG_${String(i + 1).padStart(3, "0")} · 960×640`, 56, 168);

    const blob = await encodeHtmlCanvasToBlob(canvas, "image/png", 1);
    files.push(
      new File([blob], `sample-${String(i + 1).padStart(2, "0")}-${title.toLowerCase().replace(/\s+/g, "-")}.png`, {
        type: "image/png",
      })
    );
  }
  return files;
}

export function fitImageBox(width: number, height: number, maxWidth: number, maxHeight: number) {
  const scale = Math.min(maxWidth / width, maxHeight / height);
  return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
}

export function printDimensions(width: number, height: number, dpi: number) {
  if (![width, height, dpi].every((n) => Number.isSafeInteger(n) && n > 0)) return null;
  let a = width;
  let b = height;
  while (b !== 0) [a, b] = [b, a % b];
  return {
    aspect: `${width / a}:${height / a}`,
    widthIn: width / dpi,
    heightIn: height / dpi,
  };
}

export async function resizeImageAsset(
  source: Blob,
  options: {
    targetWidth: number;
    targetHeight: number;
    fitWithin?: boolean;
    allowUpscale?: boolean;
    format: ImageOutputFormat;
    quality: number;
  }
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const boxW = Math.max(1, Math.min(6144, Math.round(options.targetWidth)));
    const boxH = Math.max(1, Math.min(6144, Math.round(options.targetHeight)));
    const { w, h } = options.fitWithin
      ? fitImageBox(asset.width, asset.height,
          options.allowUpscale === false ? Math.min(asset.width, boxW) : boxW,
          options.allowUpscale === false ? Math.min(asset.height, boxH) : boxH)
      : { w: boxW, h: boxH };
    const q = Math.max(0.05, Math.min(1, options.quality / 100));
    const blob = await renderDrawnCanvasToBlob(w, h, options.format, q, (ctx) => {
      if (options.format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
      }
      asset.draw(ctx, 0, 0, w, h);
    });
    return {
      blob,
      width: w,
      height: h,
      originalWidth: asset.width,
      originalHeight: asset.height,
      actualMime: blob.type || options.format,
    };
  } finally {
    asset.release();
  }
}

export interface ImageRedactBox {
  id: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  mode: "pixelate" | "blur";
}

export async function renderRedactedImage(
  source: Blob,
  options: {
    boxes: ImageRedactBox[];
    intensity: number; // pixel size (8..40) or blur strength
    format: "image/png" | "image/webp" | "image/jpeg";
    quality: number;
  }
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const maxEdge = 3200;
    const scale = Math.min(1, maxEdge / Math.max(1, asset.width, asset.height));
    const w = Math.max(1, Math.round(asset.width * scale));
    const h = Math.max(1, Math.round(asset.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    if (options.format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    asset.draw(ctx, 0, 0, w, h);

    for (const box of options.boxes) {
      const rx = Math.max(0, Math.round(box.xPct * w));
      const ry = Math.max(0, Math.round(box.yPct * h));
      const rw = Math.max(4, Math.min(w - rx, Math.round(box.wPct * w)));
      const rh = Math.max(4, Math.min(h - ry, Math.round(box.hPct * h)));

      if (box.mode === "blur") {
        const tmp = document.createElement("canvas");
        tmp.width = rw;
        tmp.height = rh;
        const tCtx = tmp.getContext("2d");
        if (!tCtx) continue;
        tCtx.filter = `blur(${Math.max(4, Math.round(options.intensity * 0.65))}px)`;
        tCtx.drawImage(canvas, rx, ry, rw, rh, 0, 0, rw, rh);
        ctx.drawImage(tmp, 0, 0, rw, rh, rx, ry, rw, rh);
      } else {
        const block = Math.max(4, options.intensity);
        const smallW = Math.max(1, Math.round(rw / block));
        const smallH = Math.max(1, Math.round(rh / block));
        const tmp = document.createElement("canvas");
        tmp.width = smallW;
        tmp.height = smallH;
        const tCtx = tmp.getContext("2d");
        if (!tCtx) continue;
        tCtx.imageSmoothingEnabled = false;
        tCtx.drawImage(canvas, rx, ry, rw, rh, 0, 0, smallW, smallH);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, smallW, smallH, rx, ry, rw, rh);
        ctx.restore();
      }
    }

    const blob = await encodeHtmlCanvasToBlob(
      canvas,
      options.format,
      Math.max(0.1, Math.min(1, options.quality / 100))
    );
    return {
      blob,
      width: w,
      height: h,
      originalWidth: asset.width,
      originalHeight: asset.height,
      actualMime: blob.type || options.format,
    };
  } finally {
    asset.release();
  }
}

export interface ImageWatermarkConfig {
  text: string;
  mode: "tiled" | "corner";
  opacity: number; // 10..90
  fontScale: number; // 18..64
  color: string;
  format: "image/png" | "image/webp" | "image/jpeg";
  quality: number;
}

export async function renderWatermarkedImage(
  source: Blob,
  config: ImageWatermarkConfig
): Promise<ImageEncodeResult> {
  const asset = await decodeImageAsset(source);
  try {
    const maxEdge = 3600;
    const scale = Math.min(1, maxEdge / Math.max(1, asset.width, asset.height));
    const w = Math.max(1, Math.round(asset.width * scale));
    const h = Math.max(1, Math.round(asset.height * scale));
    const q = Math.max(0.1, Math.min(1, config.quality / 100));

    const blob = await renderDrawnCanvasToBlob(w, h, config.format, q, (ctx) => {
      if (config.format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
      }
      asset.draw(ctx, 0, 0, w, h);

      const label = config.text.trim();
      if (!label) return;

      const fontSize = Math.max(14, Math.round((w / 800) * config.fontScale));
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, config.opacity / 100));
      ctx.fillStyle = config.color;
      ctx.font = `700 ${fontSize}px sans-serif`;

      if (config.mode === "tiled") {
        const textWidth = ctx.measureText(label).width;
        const stepX = Math.max(160, Math.round(textWidth + fontSize * 2.5));
        const stepY = Math.max(120, Math.round(fontSize * 3.8));
        ctx.translate(w / 2, h / 2);
        ctx.rotate((-28 * Math.PI) / 180);
        const span = Math.hypot(w, h);
        for (let y = -span; y <= span; y += stepY) {
          for (let x = -span; x <= span; x += stepX) {
            ctx.fillText(label, x, y);
          }
        }
      } else {
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        const pad = Math.max(18, Math.round(w * 0.03));
        ctx.fillText(label, w - pad, h - pad);
      }
      ctx.restore();
    });

    return {
      blob,
      width: w,
      height: h,
      originalWidth: asset.width,
      originalHeight: asset.height,
      actualMime: blob.type || config.format,
    };
  } finally {
    asset.release();
  }
}

export interface ContactSheetConfig {
  columns: number;
  gap: number;
  cellAspect: "1:1" | "4:3" | "16:9";
  backdrop: "#ffffff" | "#faf9f5" | "#111827";
  showCaptions: boolean;
  headerTitle: string;
}

export async function renderContactSheetImage(
  files: File[],
  config: ContactSheetConfig
): Promise<ImageEncodeResult> {
  if (files.length === 0) throw new Error("Add at least one image");
  const cols = Math.max(1, Math.min(6, config.columns));
  const gap = Math.max(8, Math.min(48, config.gap));
  const cellW = 360;
  const aspectMult =
    config.cellAspect === "1:1" ? 1 : config.cellAspect === "4:3" ? 0.75 : 0.5625;
  const imgH = Math.round(cellW * aspectMult);
  const captionH = config.showCaptions ? 30 : 0;
  const cellH = imgH + captionH;
  const headerH = config.headerTitle.trim() ? 64 : 0;
  const rows = Math.ceil(files.length / cols);
  const pad = gap;

  const canvasW = pad * 2 + cols * cellW + (cols - 1) * gap;
  const canvasH = pad * 2 + headerH + rows * cellH + (rows - 1) * gap;

  const assets = await Promise.all(files.map((f) => decodeImageAsset(f)));
  try {
    const isDarkBg = config.backdrop === "#111827";
    const blob = await renderDrawnCanvasToBlob(canvasW, canvasH, "image/png", 1, (ctx) => {
      ctx.fillStyle = config.backdrop;
      ctx.fillRect(0, 0, canvasW, canvasH);

      if (headerH > 0) {
        ctx.fillStyle = isDarkBg ? "#f8fafc" : "#18181b";
        ctx.font = "bold 26px sans-serif";
        ctx.textBaseline = "middle";
        ctx.fillText(config.headerTitle.trim(), pad, pad + headerH / 2 - 4);
      }

      assets.forEach((asset, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (cellW + gap);
        const y = pad + headerH + row * (cellH + gap);

        ctx.fillStyle = isDarkBg ? "#1e293b" : "#f3f1eb";
        drawRoundedRectPath(ctx, x, y, cellW, imgH, 12);
        ctx.save();
        ctx.clip();
        ctx.fillRect(x, y, cellW, imgH);

        // Cover fit inside tile
        const scale = Math.max(cellW / asset.width, imgH / asset.height);
        const dw = asset.width * scale;
        const dh = asset.height * scale;
        asset.draw(ctx, x + (cellW - dw) / 2, y + (imgH - dh) / 2, dw, dh);
        ctx.restore();

        if (config.showCaptions) {
          ctx.fillStyle = isDarkBg ? "#cbd5e1" : "#52525b";
          ctx.font = "500 13px monospace";
          ctx.textBaseline = "middle";
          const label = files[idx].name;
          ctx.fillText(label.slice(0, 36), x + 2, y + imgH + captionH / 2 + 2);
        }
      });
    });

    return {
      blob,
      width: canvasW,
      height: canvasH,
      originalWidth: canvasW,
      originalHeight: canvasH,
      actualMime: "image/png",
    };
  } finally {
    assets.forEach((a) => a.release());
  }
}
