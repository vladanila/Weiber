"use client";

import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileUp,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatBytes } from "@/data/catalog";
import { copyToClipboard, downloadText } from "@/lib/browser";
import {
  HASH_ALGORITHMS,
  computeRawDigests,
  formatDigestMap,
  matchExpectedChecksum,
  type DigestFormat,
  type HashAlgorithm,
} from "@/lib/cryptoTools";
import type { ToolComponentProps } from "@/tools/types";

const SAMPLE_TEXT = "Weiber local-first browser studio";

export default function HashLab({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [inputMode, setInputMode] = useState<"text" | "file">(() =>
    stagedInput?.mode === "file" ? "file" : "text"
  );
  const [textValue, setTextValue] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_TEXT
  );
  const [activeFile, setActiveFile] = useState<File | null>(() =>
    stagedInput?.mode === "file" && stagedInput.file ? stagedInput.file : null
  );
  const [format, setFormat] = useState<DigestFormat>("hex-lower");
  const [expectedChecksum, setExpectedChecksum] = useState("");
  const [rawDigests, setRawDigests] = useState<Record<
    HashAlgorithm,
    ArrayBuffer
  > | null>(null);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;

    const runHash = async () => {
      try {
        let buffer: ArrayBuffer;
        if (inputMode === "file") {
          if (!activeFile) {
            if (active) {
              setRawDigests(null);
              setCryptoError(null);
            }
            return;
          }
          buffer = await activeFile.arrayBuffer();
        } else {
          buffer = new TextEncoder().encode(textValue).buffer;
        }
        const computed = await computeRawDigests(buffer);
        if (active) {
          setRawDigests(computed);
          setCryptoError(null);
        }
      } catch (err) {
        if (active) {
          setRawDigests(null);
          setCryptoError(
            err instanceof Error ? err.message : "Failed to compute digest"
          );
        }
      }
    };

    void runHash();
    return () => {
      active = false;
    };
  }, [activeFile, inputMode, textValue]);

  const formattedDigests = useMemo(
    () => (rawDigests ? formatDigestMap(rawDigests, format) : null),
    [rawDigests, format]
  );

  const matchedAlg = useMemo(
    () =>
      rawDigests && expectedChecksum.trim()
        ? matchExpectedChecksum(rawDigests, expectedChecksum)
        : null,
    [expectedChecksum, rawDigests]
  );

  const byteCount = useMemo(() => {
    if (inputMode === "file") return activeFile?.size ?? 0;
    return new Blob([textValue]).size;
  }, [activeFile, inputMode, textValue]);

  const handleSelectFile = (file: File) => {
    setActiveFile(file);
    setInputMode("file");
    onRecordFile(file, tool.slug);
    notify(`Hashing ${file.name} locally`, "success");
  };

  const handleCopyDigest = async (alg: HashAlgorithm, value: string) => {
    const ok = await copyToClipboard(value);
    notify(ok ? `Copied ${alg} digest` : "Copy failed", ok ? "success" : "warn");
  };

  const handleExportReport = () => {
    if (!formattedDigests) return;
    const sourceLabel =
      inputMode === "file"
        ? `${activeFile?.name ?? "file"} (${formatBytes(byteCount)})`
        : `Text input (${formatBytes(byteCount)})`;
    const report = [
      `Weiber Hash & Checksum Report`,
      `Source: ${sourceLabel}`,
      `Encoding: ${format}`,
      "",
      ...HASH_ALGORITHMS.map((alg) => `${alg}: ${formattedDigests[alg]}`),
    ].join("\n");
    downloadText(report, "checksums.txt");
    notify("Exported checksums.txt", "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectFile(f);
        }}
      />

      {/* Top Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Hash input mode"
          className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "text"}
            onClick={() => setInputMode("text")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              inputMode === "text"
                ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Text
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === "file"}
            onClick={() => setInputMode("file")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              inputMode === "file"
                ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Local File
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Digest encoding"
            className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs"
          >
            {(
              [
                { id: "hex-lower", label: "hex" },
                { id: "hex-upper", label: "HEX" },
                { id: "base64", label: "Base64" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={format === opt.id}
                onClick={() => setFormat(opt.id)}
                className={`rounded-lg px-2.5 py-1 font-[family-name:var(--font-mono)] font-medium transition ${
                  format === opt.id
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Open file</span>
          </button>

          <button
            type="button"
            disabled={!formattedDigests}
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Export .txt</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Left: Input + Checksum Verifier */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleSelectFile(f);
          }}
          className={`space-y-5 border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          {inputMode === "text" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Text payload (UTF-8)</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTextValue(SAMPLE_TEXT);
                      notify("Loaded sample text", "info");
                    }}
                    className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
                  >
                    <Sparkles className="size-3 text-[var(--amber)]" />
                    Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTextValue("");
                      onClearStagedInput();
                    }}
                    className="inline-flex items-center gap-1 hover:text-[var(--rose)]"
                  >
                    <Trash2 className="size-3" />
                    Clear
                  </button>
                </div>
              </div>
              <textarea
                aria-label="Text to hash"
                rows={7}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Type or paste text to hash via Web Crypto…"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 p-6 text-center">
              {activeFile ? (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                    <ShieldCheck className="size-3.5" />
                    Hashed locally in memory
                  </div>
                  <p className="font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
                    {activeFile.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {formatBytes(activeFile.size)} ·{" "}
                    {activeFile.type || "application/octet-stream"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFile(null);
                      onClearStagedInput();
                    }}
                    className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Clear file
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Drop any file to verify its checksum
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Processed strictly inside your browser using SubtleCrypto.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
                  >
                    <FileUp className="size-3.5" />
                    Choose local file
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Checksum Verifier */}
          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
            <label className="block text-xs font-semibold text-[var(--text-primary)]">
              Verify Expected Checksum
            </label>
            <input
              type="text"
              value={expectedChecksum}
              onChange={(e) => setExpectedChecksum(e.target.value)}
              placeholder="Paste expected SHA-256 / SHA-512 / Base64 hash…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {expectedChecksum.trim() && (
              <div className="pt-1 text-xs">
                {matchedAlg ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
                    <CheckCircle2 className="size-3.5" />
                    Verified match ({matchedAlg})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rose)]">
                    <AlertCircle className="size-3.5" />
                    Mismatch — does not match any computed digest
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Computed Digests */}
        <div className="space-y-3 bg-[var(--bg-elevated)]/30 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Computed Digests
            </h2>
            <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-muted)]">
              {formatBytes(byteCount)}
            </span>
          </div>

          {cryptoError ? (
            <div className="rounded-2xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-4 text-xs text-[var(--rose)]">
              {cryptoError}
            </div>
          ) : (
            <div className="space-y-2.5">
              {HASH_ALGORITHMS.map((alg) => {
                const digest = formattedDigests?.[alg] ?? "";
                const isMatched = matchedAlg === alg;
                return (
                  <div
                    key={alg}
                    className={`rounded-2xl border p-3.5 transition ${
                      isMatched
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-primary)]">
                          {alg}
                        </span>
                        {alg === "SHA-1" && (
                          <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                            legacy
                          </span>
                        )}
                        {isMatched && (
                          <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-contrast)]">
                            Match
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!digest}
                        onClick={() => void handleCopyDigest(alg, digest)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:opacity-40"
                      >
                        <Copy className="size-3" />
                        Copy
                      </button>
                    </div>
                    <p className="mt-2 break-all font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-secondary)]">
                      {digest || "Select a local file to compute digest…"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs text-[var(--text-muted)]">
        <span className="font-medium text-[var(--accent)]">
          Web Crypto SubtleCrypto · {formatBytes(byteCount)} digested
        </span>
        <span>Runs strictly in this browser · 0 bytes uploaded</span>
      </div>
    </div>
  );
}
