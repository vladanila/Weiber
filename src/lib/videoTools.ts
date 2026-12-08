export interface VideoClipMetadata {
  durationSeconds: number;
  width: number;
  height: number;
}

export interface CapturedVideoFrame {
  blob: Blob;
  width: number;
  height: number;
  timeSec: number;
}

export async function seekVideoTo(
  video: HTMLVideoElement,
  targetSec: number
): Promise<void> {
  if (video.readyState < 2) {
    await new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 1200);
      const onLoaded = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.addEventListener("loadeddata", onLoaded, { once: true });
    });
  }

  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const clamped = duration > 0 ? Math.max(0, Math.min(targetSec, duration)) : Math.max(0, targetSec);

  if (Math.abs(video.currentTime - clamped) < 0.002 && video.readyState >= 2) {
    return;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("seeked", onSeeked);
      window.clearTimeout(timer);
      resolve();
    };
    const onSeeked = () => done();
    const timer = window.setTimeout(done, 1200);
    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = clamped;
  });
}

export async function loadVideoClipMetadata(
  video: HTMLVideoElement
): Promise<VideoClipMetadata> {
  if (video.readyState < 1) {
    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        video.removeEventListener("error", onError);
        resolve();
      };
      const onError = () => {
        video.removeEventListener("loadedmetadata", onLoaded);
        reject(new Error("Unable to load video metadata"));
      };
      video.addEventListener("loadedmetadata", onLoaded, { once: true });
      video.addEventListener("error", onError, { once: true });
    });
  }

  // Chromium MediaRecorder WebM files often initially report Infinity duration
  if (!Number.isFinite(video.duration) || video.duration === 0) {
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        video.removeEventListener("timeupdate", onUpdate);
        video.removeEventListener("seeked", onUpdate);
        window.clearTimeout(timer);
        resolve();
      };
      const onUpdate = () => finish();
      const timer = window.setTimeout(finish, 900);
      video.addEventListener("timeupdate", onUpdate, { once: true });
      video.addEventListener("seeked", onUpdate, { once: true });
      video.currentTime = 1e101;
    });
    await seekVideoTo(video, 0);
  }

  return {
    durationSeconds:
      Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1.6,
    width: video.videoWidth || 640,
    height: video.videoHeight || 360,
  };
}

export async function captureVideoFrameAt(
  video: HTMLVideoElement,
  timeSec: number,
  options: {
    format: "image/png" | "image/webp" | "image/jpeg";
    maxWidth?: number | null;
    quality?: number;
  }
): Promise<CapturedVideoFrame> {
  await seekVideoTo(video, timeSec);

  const srcW = video.videoWidth || 640;
  const srcH = video.videoHeight || 360;
  const scale =
    options.maxWidth && options.maxWidth > 0 && srcW > options.maxWidth
      ? options.maxWidth / srcW
      : 1;
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  if (options.format === "image/jpeg") {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(video, 0, 0, w, h);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to capture frame"))),
      options.format,
      options.quality ?? 0.92
    );
  });

  return {
    blob,
    width: w,
    height: h,
    timeSec: video.currentTime,
  };
}

export async function sampleVideoFramesRgba(
  video: HTMLVideoElement,
  options: {
    startSec: number;
    endSec: number;
    fps: number;
    targetWidth: number;
    maxFrames?: number;
    onProgress?: (captured: number, total: number) => void;
  }
): Promise<{
  width: number;
  height: number;
  delayMs: number;
  frames: ArrayBuffer[];
}> {
  const srcW = video.videoWidth || 640;
  const srcH = video.videoHeight || 360;
  const width = Math.max(64, Math.min(srcW, options.targetWidth));
  const height = Math.max(36, Math.round((srcH * width) / srcW));

  const span = Math.max(0.1, options.endSec - options.startSec);
  const rawCount = Math.max(2, Math.round(span * options.fps));
  const maxFrames = options.maxFrames ?? 120;
  const frameCount = Math.min(rawCount, maxFrames);
  const stepSec = span / Math.max(1, frameCount - 1);
  const delayMs = Math.max(20, Math.round(1000 / Math.max(1, options.fps)));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const frames: ArrayBuffer[] = [];
  for (let i = 0; i < frameCount; i++) {
    const t = Math.min(options.endSec, options.startSec + i * stepSec);
    await seekVideoTo(video, t);
    ctx.drawImage(video, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height);
    // Copy into standalone ArrayBuffer so transferables cleanly transfer into Worker
    const copy = new Uint8Array(imgData.data.length);
    copy.set(imgData.data);
    frames.push(copy.buffer);
    options.onProgress?.(i + 1, frameCount);
  }

  return { width, height, delayMs, frames };
}

/**
 * Generates an animated ~1.6s 640x360 WebM clip locally in memory using Canvas + MediaRecorder
 * so Frame Extractor and Clip to GIF can be tested without external video files.
 */
export async function generateSampleVideoFile(): Promise<File> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is unavailable in this browser; please select a local video.");
  }

  const width = 640;
  const height = 360;
  const canvas = document.createElement("canvas") as HTMLCanvasElement & {
    captureStream?: (fps?: number) => MediaStream;
  };
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof canvas.captureStream !== "function") {
    throw new Error("Canvas video stream capture is unavailable in this browser.");
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";

  const stream = canvas.captureStream(24);
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const durationMs = 1600;
  const startTime = performance.now();
  let rafId = 0;

  const drawFrame = (elapsedMs: number) => {
    const progress = Math.min(1, elapsedMs / durationMs);
    const sec = elapsedMs / 1000;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, "#0b0d12");
    grad.addColorStop(0.55, "#153243");
    grad.addColorStop(1, "#0f766e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle motion grid
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    for (let x = 40; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Animated orbital puck across frame
    const orbX = 90 + progress * (width - 180);
    const orbY = 210 + Math.sin(progress * Math.PI * 2) * 52;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 34, 0, Math.PI * 2);
    ctx.fillStyle = "#2dd4bf";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(width - orbX + 40, 220 - Math.cos(progress * Math.PI * 2) * 32, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("WEIBER MOTION", 44, 68);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "20px monospace";
    ctx.fillText(`640x360 · t=${sec.toFixed(2)}s`, 44, 102);

    // Progress bar at bottom
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(44, 316, width - 88, 10);
    ctx.fillStyle = "#2dd4bf";
    ctx.fillRect(44, 316, (width - 88) * progress, 10);
  };

  drawFrame(0);
  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    };
  });

  recorder.start(100);

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - startTime;
      drawFrame(elapsed);
      if (elapsed >= durationMs) {
        resolve();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
  });

  window.cancelAnimationFrame(rafId);
  if (recorder.state !== "inactive") {
    recorder.stop();
  }
  stream.getTracks().forEach((track) => track.stop());

  const blob = await stopped;
  return new File([blob], "weiber-motion-sample.webm", {
    type: blob.type || "video/webm",
  });
}
