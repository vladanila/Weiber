"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { generateSamplePdfFile } from "@/lib/pdfTools";
import type { StagedInputPayload, ToastTone } from "@/tools/types";

interface UsePdfSourceOptions {
  toolSlug: string;
  stagedInput: StagedInputPayload | null;
  onClearStagedInput: () => void;
  onRecordFile: (file: File, toolSlug?: string) => void;
  notify: (message: string, tone?: ToastTone) => void;
  onLoaded?: (bytes: Uint8Array, file: File) => Promise<void> | void;
  onReset?: () => void;
}

export function usePdfSource({
  toolSlug,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
  onLoaded,
  onReset,
}: UsePdfSourceOptions) {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handoffLoadedRef = useRef<string | null>(null);

  const loadFile = useCallback(
    async (incoming: File) => {
      if (
        incoming.type !== "application/pdf" &&
        !incoming.name.toLowerCase().endsWith(".pdf")
      ) {
        notify("Please select a .pdf document", "warn");
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const nextBytes = new Uint8Array(await incoming.arrayBuffer());
        await onLoaded?.(nextBytes, incoming);
        setFile(incoming);
        setBytes(nextBytes);
        onRecordFile(incoming, toolSlug);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Unable to read PDF document";
        setError(msg);
        notify(msg, "warn");
      } finally {
        setBusy(false);
      }
    },
    [notify, onLoaded, onRecordFile, toolSlug]
  );

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    if (handoffLoadedRef.current === stagedInput.id) return;
    const isPdf =
      stagedInput.mime === "application/pdf" ||
      stagedInput.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) return;
    const stagedFile = stagedInput.file;
    const timer = window.setTimeout(() => {
      handoffLoadedRef.current = stagedInput.id;
      onClearStagedInput();
      void loadFile(stagedFile);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [loadFile, onClearStagedInput, stagedInput]);

  const loadSample = useCallback(async () => {
    setBusy(true);
    try {
      const sample = await generateSamplePdfFile();
      await loadFile(sample);
    } finally {
      setBusy(false);
    }
  }, [loadFile]);

  const clear = useCallback(() => {
    setFile(null);
    setBytes(null);
    setError(null);
    onReset?.();
    onClearStagedInput();
  }, [onClearStagedInput, onReset]);

  const dragHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped) void loadFile(dropped);
    },
  };

  return {
    file,
    bytes,
    setBytes,
    busy,
    setBusy,
    error,
    setError,
    isDragging,
    dragHandlers,
    loadFile,
    loadSample,
    clear,
  };
}
