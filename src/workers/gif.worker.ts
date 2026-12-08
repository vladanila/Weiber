import { applyPalette, GIFEncoder, quantize } from "gifenc";

export interface GifWorkerRequest {
  width: number;
  height: number;
  delayMs: number;
  maxColors: number;
  loop: boolean;
  paletteMode: "per-frame" | "global";
  frames: ArrayBuffer[];
}

export type GifWorkerResponse =
  | { ok: true; gifBytes: Uint8Array; frameCount: number }
  | { ok: false; error: string };

self.onmessage = (event: MessageEvent<GifWorkerRequest>) => {
  const msg = event.data;
  try {
    if (!msg.frames || msg.frames.length === 0) {
      throw new Error("No video frames provided to GIF encoder.");
    }

    const gif = GIFEncoder();
    const maxColors = Math.max(16, Math.min(256, msg.maxColors || 256));
    const repeat = msg.loop ? 0 : -1;

    let globalPalette: ReturnType<typeof quantize> | null = null;
    if (msg.paletteMode === "global") {
      // Sample evenly distributed pixels across up to 8 frames to build a representative global palette
      const sampleIndices: number[] = [];
      const stride = Math.max(1, Math.floor(msg.frames.length / 8));
      for (let i = 0; i < msg.frames.length; i += stride) {
        sampleIndices.push(i);
      }
      const perFrameBytes = msg.frames[0].byteLength;
      const merged = new Uint8ClampedArray(perFrameBytes * sampleIndices.length);
      sampleIndices.forEach((idx, pos) => {
        merged.set(new Uint8ClampedArray(msg.frames[idx]), pos * perFrameBytes);
      });
      globalPalette = quantize(merged, maxColors, { format: "rgb565" });
    }

    for (let i = 0; i < msg.frames.length; i++) {
      const rgba = new Uint8ClampedArray(msg.frames[i]);
      const palette =
        globalPalette ?? quantize(rgba, maxColors, { format: "rgb565" });
      const index = applyPalette(rgba, palette, "rgb565");

      gif.writeFrame(index, msg.width, msg.height, {
        palette,
        delay: msg.delayMs,
        ...(i === 0 ? { repeat } : {}),
      });
    }

    gif.finish();
    const gifBytes = gif.bytes();
    const resp: GifWorkerResponse = {
      ok: true,
      gifBytes,
      frameCount: msg.frames.length,
    };
    self.postMessage(resp);
  } catch (err) {
    const resp: GifWorkerResponse = {
      ok: false,
      error: err instanceof Error ? err.message : "GIF encoding failed",
    };
    self.postMessage(resp);
  }
};
