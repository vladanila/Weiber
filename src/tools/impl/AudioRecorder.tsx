"use client";

import {
  AlertCircle,
  Download,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { convertAudioFileToWav } from "@/lib/audioTools";
import { downloadBlob } from "@/lib/browser";
import { useObjectUrl } from "@/lib/useObjectUrl";
import type { ToolComponentProps } from "@/tools/types";

export default function AudioRecorder({ notify }: ToolComponentProps) {
  const [status, setStatus] = useState<"idle" | "recording" | "paused">("idle");
  const [elapsedSecs, setElapsedSecs] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const previewUrl = useObjectUrl(recordedBlob);
  const [convertingWav, setConvertingWav] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const meterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (status !== "recording") return;
    const id = window.setInterval(() => setElapsedSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const stopMeterAndStream = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  };

  const startRecording = async () => {
    setError(null);
    setRecordedBlob(null);
    setElapsedSecs(0);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Microphone recording is unavailable in this browser context.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setRecordedBlob(blob);
        stopMeterAndStream();
        setStatus("idle");
        notify("Recording saved in browser memory", "success");
      };

      // Live meter via Web Audio AnalyserNode
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const drawMeter = () => {
        const canvas = meterCanvasRef.current;
        if (canvas) {
          const c = canvas.getContext("2d");
          if (c) {
            analyser.getByteFrequencyData(data);
            c.clearRect(0, 0, canvas.width, canvas.height);
            const barW = canvas.width / data.length;
            for (let i = 0; i < data.length; i++) {
              const h = Math.max(4, (data[i] / 255) * canvas.height);
              c.fillStyle = "#0f766e";
              c.fillRect(i * barW, (canvas.height - h) / 2, Math.max(2, barW - 2), h);
            }
          }
        }
        rafRef.current = requestAnimationFrame(drawMeter);
      };
      drawMeter();

      recorderRef.current = recorder;
      recorder.start(200);
      setStatus("recording");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Microphone permission was denied or unavailable."
      );
      stopMeterAndStream();
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (status === "recording") {
      rec.pause();
      setStatus("paused");
    } else if (status === "paused") {
      rec.resume();
      setStatus("recording");
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
  };

  const handleExportWav = async () => {
    if (!recordedBlob) return;
    setConvertingWav(true);
    try {
      const res = await convertAudioFileToWav(recordedBlob, {
        targetSampleRate: 44100,
        mono: false,
        normalizePeak: false,
      });
      downloadBlob(res.blob, "weiber-recording.wav");
      notify("Exported uncompressed WAV", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "WAV export failed", "warn");
    } finally {
      setConvertingWav(false);
    }
  };

  const clock = `${String(Math.floor(elapsedSecs / 60)).padStart(2, "0")}:${String(
    elapsedSecs % 60
  ).padStart(2, "0")}`;

  return (
    <div className="studio-card overflow-hidden rounded-3xl p-6 sm:p-8">
      <div className="mx-auto max-w-2xl space-y-6 text-center">
        {error && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {status === "recording"
              ? "Recording Microphone"
              : status === "paused"
                ? "Recording Paused"
                : "Microphone Ready"}
          </p>
          <p className="mt-2 font-[family-name:var(--font-mono)] text-5xl font-bold text-[var(--text-primary)]">
            {clock}
          </p>
        </div>

        <canvas
          ref={meterCanvasRef}
          width={560}
          height={84}
          className="mx-auto h-20 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60"
        />

        <div className="flex flex-wrap justify-center gap-3">
          {status === "idle" ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              <Mic className="size-4" />
              <span>Start Recording</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
              >
                {status === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
                <span>{status === "paused" ? "Resume" : "Pause"}</span>
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--rose)] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Square className="size-4" />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>

        {recordedBlob && previewUrl && (
          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                Recorded Clip ({formatBytes(recordedBlob.size)})
              </span>
              <button
                type="button"
                onClick={() => setRecordedBlob(null)}
                className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--rose)]"
              >
                <Trash2 className="size-3.5" />
                Discard
              </button>
            </div>
            <audio controls src={previewUrl} className="w-full" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadBlob(recordedBlob, "weiber-recording.webm")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Download className="size-3.5" />
                Download WebM
              </button>
              <button
                type="button"
                disabled={convertingWav}
                onClick={() => void handleExportWav()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
              >
                <Download className="size-3.5" />
                <span>{convertingWav ? "Encoding WAV…" : "Export WAV"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
