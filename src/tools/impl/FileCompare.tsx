"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import {
  compareBinaryFiles,
  type FileComparisonReport,
} from "@/lib/fileTools";
import type { ToolComponentProps } from "@/tools/types";

export default function FileCompare({
  tool,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [report, setReport] = useState<FileComparisonReport | null>(null);

  const refA = useRef<HTMLInputElement | null>(null);
  const refB = useRef<HTMLInputElement | null>(null);

  const runComparison = async (nextA: File | null, nextB: File | null) => {
    if (!nextA || !nextB) {
      setReport(null);
      return;
    }
    const res = await compareBinaryFiles(nextA, nextB);
    setReport(res);
    notify(
      res.identical ? "Files are byte-for-byte identical" : "Files differ",
      res.identical ? "success" : "info"
    );
  };

  const handleLoadSample = async (same: boolean) => {
    const a = new File(["Weiber binary verify payload v1.0\nchecksum=ok"], "build-a.bin", {
      type: "application/octet-stream",
    });
    const b = same
      ? new File(["Weiber binary verify payload v1.0\nchecksum=ok"], "build-b.bin", {
          type: "application/octet-stream",
        })
      : new File(["Weiber binary verify payload v2.0\nchecksum=ok"], "build-b.bin", {
          type: "application/octet-stream",
        });
    setFileA(a);
    setFileB(b);
    onRecordFile(a, tool.slug);
    await runComparison(a, b);
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={refA}
        type="file"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (f) {
            setFileA(f);
            onRecordFile(f, tool.slug);
            void runComparison(f, fileB);
          }
          e.target.value = "";
        }}
      />
      <input
        ref={refB}
        type="file"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (f) {
            setFileB(f);
            onRecordFile(f, tool.slug);
            void runComparison(fileA, f);
          }
          e.target.value = "";
        }}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleLoadSample(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--accent)]" />
            <span>Sample Identical Pair</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLoadSample(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample Modified Pair</span>
          </button>
        </div>

        {(fileA || fileB) && (
          <button
            type="button"
            onClick={() => {
              setFileA(null);
              setFileB(null);
              setReport(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--rose)]"
          >
            <Trash2 className="size-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="space-y-6 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "File A", file: fileA, picker: refA, isA: true },
            { label: "File B", file: fileB, picker: refB, isA: false },
          ].map((slot) => (
            <div
              key={slot.label}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0];
                if (!dropped) return;
                if (slot.isA) {
                  setFileA(dropped);
                  void runComparison(dropped, fileB);
                } else {
                  setFileB(dropped);
                  void runComparison(fileA, dropped);
                }
              }}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-5"
            >
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {slot.label}
                </p>
                {slot.file ? (
                  <div className="mt-2">
                    <p className="truncate font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--text-primary)]">
                      {slot.file.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {formatBytes(slot.file.size)} ({slot.file.size.toLocaleString()} bytes)
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Drop a file here or pick below to compare.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => slot.picker.current?.click()}
                className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <FileUp className="size-3.5 text-[var(--accent)]" />
                <span>{slot.file ? "Replace File" : `Choose ${slot.label}`}</span>
              </button>
            </div>
          ))}
        </div>

        {report && (
          <div className="space-y-4">
            <div
              className={`flex items-center gap-3 rounded-2xl border p-4 text-sm font-semibold ${
                report.identical
                  ? "border-[var(--emerald)]/40 bg-[var(--emerald)]/10 text-[var(--emerald)]"
                  : "border-[var(--amber)]/40 bg-[var(--amber-soft)] text-[var(--amber)]"
              }`}
            >
              {report.identical ? (
                <CheckCircle2 className="size-5 shrink-0" />
              ) : (
                <AlertTriangle className="size-5 shrink-0" />
              )}
              <span>
                {report.identical
                  ? "Exact match: File A and File B are 100% byte-for-byte identical."
                  : `Mismatch detected at byte offset ${report.firstDiffOffset} (0x${report.firstDiffOffset?.toString(16).toUpperCase()}).`}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--text-muted)]">File A SHA-256</p>
                <p className="mt-1 break-all font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                  {report.shaA}
                </p>
                {report.byteHexA && (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Byte at offset: <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">{report.byteHexA}</span>
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                <p className="text-xs font-semibold text-[var(--text-muted)]">File B SHA-256</p>
                <p className="mt-1 break-all font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)]">
                  {report.shaB}
                </p>
                {report.byteHexB && (
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Byte at offset: <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">{report.byteHexB}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-medium text-[var(--accent)]">
          {report
            ? `${report.matchingBytesPrefix.toLocaleString()} matching leading bytes`
            : "Load two files to compare byte-for-byte"}
        </span>
        <span className="text-[var(--text-muted)]">
          Verified via Web Crypto SHA-256 · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
