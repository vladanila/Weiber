export function recordingExtension(mime: string) {
  switch (mime.split(";")[0].trim().toLowerCase()) {
    case "audio/mp4":
    case "audio/x-m4a": return "m4a";
    case "audio/ogg": return "ogg";
    case "audio/mpeg": return "mp3";
    case "audio/x-wav":
    case "audio/wav": return "wav";
    default: return "webm";
  }
}

export interface AudioInspectionResult {
  durationSeconds: number;
  sampleRate: number;
  numberOfChannels: number;
  lengthSamples: number;
  peakDbfs: number;
  rmsDbfs: number;
  peaks: number[]; // normalized 0..1 amplitude buckets for waveform rendering
}

function toDbfs(linear: number): number {
  if (linear <= 1e-6) return -96;
  return Math.round(20 * Math.log10(linear) * 10) / 10;
}

export async function inspectAudioFile(
  file: Blob,
  bucketCount = 160
): Promise<AudioInspectionResult> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is unavailable in this browser");
  }

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

    const channels = audioBuffer.numberOfChannels;
    const len = audioBuffer.length;
    const blockSize = Math.max(1, Math.floor(len / bucketCount));
    const peaks = new Array<number>(bucketCount).fill(0);

    let globalPeak = 0;
    let sumSquares = 0;
    let totalSamples = 0;

    for (let ch = 0; ch < channels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const sample = data[i];
        const abs = Math.abs(sample);
        if (abs > globalPeak) globalPeak = abs;
        sumSquares += sample * sample;
        totalSamples += 1;

        const bucket = Math.min(bucketCount - 1, Math.floor(i / blockSize));
        if (abs > peaks[bucket]) {
          peaks[bucket] = abs;
        }
      }
    }

    const rms = totalSamples > 0 ? Math.sqrt(sumSquares / totalSamples) : 0;

    return {
      durationSeconds: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
      numberOfChannels: channels,
      lengthSamples: len,
      peakDbfs: toDbfs(globalPeak),
      rmsDbfs: toDbfs(rms),
      peaks,
    };
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toFixed(2).padStart(5, "0")}`;
}

function writeWavHeader(
  view: DataView,
  numFrames: number,
  numChannels: number,
  sampleRate: number
): void {
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM 16-bit
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
}

export function encodePcmWavBlob(
  channels: Float32Array[],
  sampleRate: number
): Blob {
  const numChannels = Math.max(1, channels.length);
  const numFrames = channels[0]?.length ?? 0;
  const dataSize = numFrames * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeWavHeader(view, numFrames, numChannels, sampleRate);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = channels[ch]?.[i] ?? 0;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(
        offset,
        clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767),
        true
      );
      offset += 2;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}

export interface AudioTrimOptions {
  strictStart?: boolean;
  startSec: number;
  endSec: number;
  fadeInSec: number;
  fadeOutSec: number;
  targetSampleRate: "source" | 44100 | 22050;
}

export interface AudioTrimResult {
  blob: Blob;
  durationSeconds: number;
  sampleRate: number;
  numberOfChannels: number;
}

export async function trimAudioFileToWav(
  file: Blob,
  options: AudioTrimOptions
): Promise<AudioTrimResult> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is unavailable in this browser");
  }

  const ctx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    const ab = await file.arrayBuffer();
    decoded = await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close().catch(() => {});
  }

  const srcRate = decoded.sampleRate;
  if (options.strictStart && options.startSec > decoded.duration - 0.05) {
    throw new Error("Choose a start time within the audio track.");
  }
  const safeStart = Math.max(0, Math.min(options.startSec, decoded.duration - 0.05));
  const safeEnd = Math.max(safeStart + 0.05, Math.min(options.endSec, decoded.duration));

  const startFrame = Math.floor(safeStart * srcRate);
  const endFrame = Math.min(decoded.length, Math.ceil(safeEnd * srcRate));
  const sliceLen = Math.max(1, endFrame - startFrame);
  const channels = decoded.numberOfChannels;

  let workingChannels: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch++) {
    const srcData = decoded.getChannelData(ch);
    workingChannels.push(srcData.slice(startFrame, endFrame));
  }
  let outputRate = srcRate;

  // Optional resampling via OfflineAudioContext
  if (
    options.targetSampleRate !== "source" &&
    options.targetSampleRate !== srcRate &&
    typeof OfflineAudioContext !== "undefined"
  ) {
    const targetRate = options.targetSampleRate;
    const targetLen = Math.max(1, Math.round((sliceLen / srcRate) * targetRate));
    const offline = new OfflineAudioContext(channels, targetLen, targetRate);
    const clipBuffer = offline.createBuffer(channels, sliceLen, srcRate);
    for (let ch = 0; ch < channels; ch++) {
      clipBuffer.getChannelData(ch).set(workingChannels[ch]);
    }
    const sourceNode = offline.createBufferSource();
    sourceNode.buffer = clipBuffer;
    sourceNode.connect(offline.destination);
    sourceNode.start(0);
    const rendered = await offline.startRendering();
    workingChannels = [];
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      workingChannels.push(rendered.getChannelData(ch).slice());
    }
    outputRate = targetRate;
  }

  // Apply linear fade-in and fade-out ramps
  const outLen = workingChannels[0]?.length ?? 0;
  const fadeInSamples = Math.min(
    Math.floor(Math.max(0, options.fadeInSec) * outputRate),
    Math.floor(outLen / 2)
  );
  const fadeOutSamples = Math.min(
    Math.floor(Math.max(0, options.fadeOutSec) * outputRate),
    Math.floor(outLen / 2)
  );

  for (let ch = 0; ch < workingChannels.length; ch++) {
    const buf = workingChannels[ch];
    for (let i = 0; i < fadeInSamples; i++) {
      buf[i] *= i / Math.max(1, fadeInSamples);
    }
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = outLen - 1 - i;
      if (idx >= 0) {
        buf[idx] *= i / Math.max(1, fadeOutSamples);
      }
    }
  }

  const blob = encodePcmWavBlob(workingChannels, outputRate);
  return {
    blob,
    durationSeconds: outLen / outputRate,
    sampleRate: outputRate,
    numberOfChannels: workingChannels.length,
  };
}

/**
 * Generates a clean 2.4-second 440Hz + 660Hz stereo WAV test file locally in memory.
 */
export function generateSampleWavFile(): File {
  const sampleRate = 44100;
  const durationSec = 2.4;
  const numFrames = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numFrames);
  const right = new Float32Array(numFrames);

  for (let i = 0; i < numFrames; i++) {
    const t = i / sampleRate;
    const envelope =
      Math.min(1, t / 0.08) *
      Math.min(1, (durationSec - t) / 0.25) *
      (0.65 + 0.35 * Math.sin(2 * Math.PI * 2.5 * t));
    left[i] = Math.sin(2 * Math.PI * 440 * t) * 0.45 * envelope;
    right[i] = Math.sin(2 * Math.PI * 659.25 * t) * 0.45 * envelope;
  }

  const blob = encodePcmWavBlob([left, right], sampleRate);
  return new File([blob], "weiber-chord-sample.wav", { type: "audio/wav" });
}

export async function decodeAudioBlob(file: Blob): Promise<AudioBuffer> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is unavailable in this browser");
  }
  const ctx = new AudioCtx();
  try {
    const ab = await file.arrayBuffer();
    return await ctx.decodeAudioData(ab);
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function generateSecondSampleWavFile(): File {
  const sampleRate = 44100;
  const durationSec = 1.8;
  const numFrames = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numFrames);
  const right = new Float32Array(numFrames);

  for (let i = 0; i < numFrames; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t / 0.06) * Math.min(1, (durationSec - t) / 0.25);
    left[i] = Math.sin(2 * Math.PI * 523.25 * t) * 0.42 * envelope; // C5
    right[i] = Math.sin(2 * Math.PI * 783.99 * t) * 0.42 * envelope; // G5
  }

  const blob = encodePcmWavBlob([left, right], sampleRate);
  return new File([blob], "weiber-chime-sample.wav", { type: "audio/wav" });
}

export async function mergeAudioFilesToWav(
  files: Blob[],
  gapSeconds = 0
): Promise<AudioTrimResult> {
  if (files.length === 0) throw new Error("Add at least one audio track");
  const decodedList = await Promise.all(files.map((f) => decodeAudioBlob(f)));
  const targetRate = decodedList[0].sampleRate;
  const targetChannels = Math.min(
    2,
    Math.max(...decodedList.map((b) => b.numberOfChannels))
  );

  // Resample each track to targetRate if mismatched
  const normalizedBuffers: AudioBuffer[] = [];
  for (const buf of decodedList) {
    if (
      buf.sampleRate === targetRate &&
      buf.numberOfChannels === targetChannels
    ) {
      normalizedBuffers.push(buf);
      continue;
    }
    const targetLen = Math.max(1, Math.round((buf.length / buf.sampleRate) * targetRate));
    const offline = new OfflineAudioContext(targetChannels, targetLen, targetRate);
    const src = offline.createBufferSource();
    src.buffer = buf;
    src.connect(offline.destination);
    src.start(0);
    normalizedBuffers.push(await offline.startRendering());
  }

  const gapFrames = Math.max(0, Math.round(gapSeconds * targetRate));
  const totalFrames =
    normalizedBuffers.reduce((acc, b) => acc + b.length, 0) +
    gapFrames * Math.max(0, normalizedBuffers.length - 1);

  const outChannels = Array.from(
    { length: targetChannels },
    () => new Float32Array(totalFrames)
  );

  let writeOffset = 0;
  normalizedBuffers.forEach((buf, idx) => {
    for (let ch = 0; ch < targetChannels; ch++) {
      const srcData = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
      outChannels[ch].set(srcData, writeOffset);
    }
    writeOffset += buf.length;
    if (idx < normalizedBuffers.length - 1) writeOffset += gapFrames;
  });

  const blob = encodePcmWavBlob(outChannels, targetRate);
  return {
    blob,
    durationSeconds: totalFrames / targetRate,
    sampleRate: targetRate,
    numberOfChannels: targetChannels,
  };
}

export async function convertAudioFileToWav(
  file: Blob,
  options: {
    targetSampleRate: 48000 | 44100 | 22050 | 16000;
    mono: boolean;
    normalizePeak: boolean;
  }
): Promise<AudioTrimResult> {
  const decoded = await decodeAudioBlob(file);
  const outChannelsCount = options.mono ? 1 : Math.min(2, decoded.numberOfChannels);
  const targetLen = Math.max(
    1,
    Math.round((decoded.length / decoded.sampleRate) * options.targetSampleRate)
  );

  const offline = new OfflineAudioContext(
    outChannelsCount,
    targetLen,
    options.targetSampleRate
  );
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();

  const channels: Float32Array[] = [];
  let maxAbs = 0;
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    const data = rendered.getChannelData(ch).slice();
    if (options.normalizePeak) {
      for (let i = 0; i < data.length; i++) {
        const a = Math.abs(data[i]);
        if (a > maxAbs) maxAbs = a;
      }
    }
    channels.push(data);
  }

  if (options.normalizePeak && maxAbs > 1e-5) {
    const gain = 0.891 / maxAbs; // -1 dBFS target
    for (const ch of channels) {
      for (let i = 0; i < ch.length; i++) {
        ch[i] = Math.max(-1, Math.min(1, ch[i] * gain));
      }
    }
  }

  const blob = encodePcmWavBlob(channels, options.targetSampleRate);
  return {
    blob,
    durationSeconds: rendered.length / options.targetSampleRate,
    sampleRate: options.targetSampleRate,
    numberOfChannels: outChannelsCount,
  };
}

export async function transformAudioSpeedReverse(
  file: Blob,
  options: { speed: number; reverse: boolean }
): Promise<AudioTrimResult> {
  const decoded = await decodeAudioBlob(file);
  const safeSpeed = Math.max(0.5, Math.min(2.0, options.speed));
  const channels: Float32Array[] = [];

  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const data = decoded.getChannelData(ch).slice();
    if (options.reverse) data.reverse();
    channels.push(data);
  }

  // Resample by speed factor using OfflineAudioContext playbackRate
  const targetLen = Math.max(1, Math.round(decoded.length / safeSpeed));
  const offline = new OfflineAudioContext(
    decoded.numberOfChannels,
    targetLen,
    decoded.sampleRate
  );
  const srcBuffer = offline.createBuffer(
    decoded.numberOfChannels,
    decoded.length,
    decoded.sampleRate
  );
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    srcBuffer.getChannelData(ch).set(channels[ch]);
  }
  const src = offline.createBufferSource();
  src.buffer = srcBuffer;
  src.playbackRate.value = safeSpeed;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();

  const outChannels: Float32Array[] = [];
  for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
    outChannels.push(rendered.getChannelData(ch).slice());
  }

  const blob = encodePcmWavBlob(outChannels, rendered.sampleRate);
  return {
    blob,
    durationSeconds: rendered.length / rendered.sampleRate,
    sampleRate: rendered.sampleRate,
    numberOfChannels: outChannels.length,
  };
}

export function synthesizeToneOrNoiseWav(options: {
  kind: "sine" | "square" | "triangle" | "sawtooth" | "white-noise" | "pink-noise";
  frequencyHz: number;
  durationSec: number;
  volume: number; // 0.05..1
}): Blob {
  const sampleRate = 44100;
  const duration = Math.max(0.5, Math.min(15, options.durationSec));
  const numFrames = Math.floor(sampleRate * duration);
  const out = new Float32Array(numFrames);
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.02), Math.floor(numFrames / 4));

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;

  for (let i = 0; i < numFrames; i++) {
    const t = i / sampleRate;
    const phase = (t * options.frequencyHz) % 1;
    let sample = 0;

    switch (options.kind) {
      case "sine":
        sample = Math.sin(2 * Math.PI * options.frequencyHz * t);
        break;
      case "square":
        sample = phase < 0.5 ? 1 : -1;
        break;
      case "triangle":
        sample = 4 * Math.abs(phase - 0.5) - 1;
        break;
      case "sawtooth":
        sample = 2 * phase - 1;
        break;
      case "white-noise":
        sample = Math.random() * 2 - 1;
        break;
      case "pink-noise": {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        sample = (b0 + b1 + b2 + white * 0.1848) * 0.22;
        break;
      }
    }

    let env = 1;
    if (i < fadeSamples) env = i / Math.max(1, fadeSamples);
    else if (i > numFrames - fadeSamples) env = (numFrames - i) / Math.max(1, fadeSamples);

    out[i] = Math.max(-1, Math.min(1, sample * options.volume * env));
  }

  return encodePcmWavBlob([out], sampleRate);
}
