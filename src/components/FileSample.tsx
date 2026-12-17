"use client";

import { useEffect, useState } from "react";
import { AudioWaveform } from "./AudioWaveform";
import { formatBytes } from "@/data/catalog";

function ImageSample({ file }: { file: File }) {
  const [sample, setSample] = useState<{ file: File; url: string; width: number; height: number }>();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setSample({ file, url, width: image.naturalWidth, height: image.naturalHeight });
    image.src = url;
    return () => {
      image.onload = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  if (sample?.file !== file) return null;
  return <div className="wb-file-sample">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={sample.url} alt="Selected file" />
    <span>{sample.width} × {sample.height} px · {formatBytes(file.size)}</span>
  </div>;
}

export function FileSample({ file }: { file: File }) {
  // Keep automatic decoding bounded. Selecting a tool still works for larger files.
  if (/^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type) && file.size <= 25 * 1024 * 1024)
    return <ImageSample file={file} />;
  if (file.type.startsWith("audio/") && file.size <= 8 * 1024 * 1024)
    return <AudioWaveform blob={file} />;
  return null;
}
