"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(
  text: string,
  filename: string,
  mime = "text/plain;charset=utf-8"
): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export interface WorkerTaskState<TOutput> {
  status: "idle" | "running" | "success" | "error";
  result: TOutput | null;
  error: string | null;
  durationMs: number | null;
}

/**
 * Reusable Web Worker lifecycle hook for Tier 2+ tools.
 * Automatically terminates active workers on unmount or cancellation.
 */
export function useWorkerTask<TInput, TOutput>(
  createWorker: () => Worker
) {
  const workerRef = useRef<Worker | null>(null);
  const [state, setState] = useState<WorkerTaskState<TOutput>>({
    status: "idle",
    result: null,
    error: null,
    durationMs: null,
  });

  const cancel = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setState((prev) =>
      prev.status === "running"
        ? { ...prev, status: "idle", error: null }
        : prev
    );
  }, []);

  useEffect(() => cancel, [cancel]);

  const run = useCallback(
    (payload: TInput): Promise<TOutput> => {
      cancel();
      const startedAt = performance.now();
      setState({
        status: "running",
        result: null,
        error: null,
        durationMs: null,
      });

      return new Promise<TOutput>((resolve, reject) => {
        try {
          const worker = createWorker();
          workerRef.current = worker;

          worker.onmessage = (event: MessageEvent<TOutput>) => {
            const elapsed = Math.round(performance.now() - startedAt);
            worker.terminate();
            workerRef.current = null;
            setState({
              status: "success",
              result: event.data,
              error: null,
              durationMs: elapsed,
            });
            resolve(event.data);
          };

          worker.onerror = (err) => {
            const msg = err.message || "Worker execution failed";
            worker.terminate();
            workerRef.current = null;
            setState({
              status: "error",
              result: null,
              error: msg,
              durationMs: null,
            });
            reject(new Error(msg));
          };

          worker.postMessage(payload);
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to initialize worker";
          setState({
            status: "error",
            result: null,
            error: msg,
            durationMs: null,
          });
          reject(new Error(msg));
        }
      });
    },
    [cancel, createWorker]
  );

  return { ...state, run, cancel };
}
