import { IMAGE_FORMAT_OPTIONS, type ImageEncodeResult } from "./imageTools";

export function imageFormat(result: ImageEncodeResult) {
  const mime = result.blob.type || result.actualMime;
  return IMAGE_FORMAT_OPTIONS.find((option) => option.mime === mime);
}

// Let the encoder choose the extension, including on browser format fallback.
export function exportName(input: string, ext: string) {
  const clean = input.replace(/[<>:"/\\|?*]|\p{Cc}|[\u202a-\u202e\u2066-\u2069]/gu, "_")
    .trim().replace(/[. ]+$/, "").replace(/\.(?:jpe?g|png|webp|avif|gif|svg)$/i, "");
  const stem = Array.from(clean).slice(0, 60).join("").replace(/^[. ]+|[. ]+$/g, "");
  if (!stem) return "";
  const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem);
  return (reserved ? "_" : "") + stem + "." + ext;
}

export function shareFile(result: ImageEncodeResult, name: string) {
  if (!name || typeof navigator === "undefined" || !navigator.share || !navigator.canShare) return null;
  try {
    const file = new File([result.blob], name, { type: result.blob.type || result.actualMime });
    return navigator.canShare({ files: [file] }) ? file : null;
  } catch {
    return null;
  }
}
