"use client";

import { CheckCircle2, Cpu, Lock, ShieldCheck, XCircle } from "lucide-react";
import { useSyncExternalStore } from "react";
import { StudioLink } from "@/components/StudioLink";

interface CapabilityCheck {
  name: string;
  purpose: string;
  supported: boolean;
}

const NOOP_SUBSCRIBE = () => () => {};
let cachedClientCaps: CapabilityCheck[] | null = null;

function getClientCaps(): CapabilityCheck[] | null {
  if (typeof window === "undefined") return null;
  if (cachedClientCaps) return cachedClientCaps;
  cachedClientCaps = [
    {
      name: "Web Workers",
      purpose: "Off-thread CSV parsing, ZIP processing, text comparisons and regular expressions",
      supported: typeof Worker !== "undefined",
    },
    {
      name: "OffscreenCanvas",
      purpose: "Non-blocking image resizing, filters, and PDF page rasterization",
      supported: typeof OffscreenCanvas !== "undefined",
    },
    {
      name: "Web Crypto (SubtleCrypto)",
      purpose: "SHA-256/512 hashing, HMAC verification, and AES-GCM encryption",
      supported: typeof crypto !== "undefined" && Boolean(crypto.subtle),
    },
    {
      name: "WebAssembly",
      purpose: "Support for locally loaded processing modules",
      supported: typeof WebAssembly === "object",
    },
    {
      name: "IndexedDB",
      purpose: "Recent file metadata and optional file copies",
      supported: typeof indexedDB !== "undefined",
    },
    {
      name: "File System Access",
      purpose: "Optional native open/save file picker dialogs",
      supported: "showOpenFilePicker" in window,
    },
  ];
  return cachedClientCaps;
}

function getServerCaps(): CapabilityCheck[] | null {
  return null;
}

export default function PrivacyPage() {
  const capabilities = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    getClientCaps,
    getServerCaps
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <ShieldCheck className="size-3.5" />
          <span>Local processing</span>
        </div>
        <h1 className="wb-title wb-tool-heading">
          Privacy &amp; browser features
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Weiber is engineered as a static Next.js application with no backend file-processing endpoints. Files are processed in this browser. With recent history enabled, names, sizes, file types and opening times can be stored on this device. Saving file contents in IndexedDB is optional and off by default.
        </p>
      </div>

      {/* Principles */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Lock className="size-4 text-[var(--accent)]" />
            Zero Backend Endpoints
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            The entire site builds to static HTML, CSS, and JS bundles (
            <code className="rounded bg-[var(--bg-elevated)] px-1 py-0.5 font-[family-name:var(--font-mono)] text-[var(--text-primary)]">
              output: &quot;export&quot;
            </code>
            ). There are no upload APIs, server queues, or user accounts.
          </p>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Cpu className="size-4 text-[var(--sky)]" />
            Isolated Client Execution
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            Selected tools use dedicated Web Workers. Others run directly in this tab. These checks show which features your browser supports.
          </p>
        </div>
      </div>

      <section className="studio-card space-y-3 rounded-2xl p-5">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">What stays on this device</h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          History can remember up to 20 tools and 15 files. If file copies are enabled, each saved
          file can be up to 25 MiB. Turning copies off stops future saves. Existing copies remain
          until you clear the vault, disable history or the files age out of the recent list.
          Optional draft recovery keeps supported editor text, including imported CSV, JSON and Markdown,
          and editing settings in this browser. Drafts are readable by other users of the same profile.
          Disable recovery or clear history in Settings to delete them.
        </p>
        <StudioLink href="/settings/" className="inline-block text-sm font-semibold text-[var(--accent)]">
          Manage history and local copies
        </StudioLink>
      </section>

      {/* Live Capability Probe */}
      <section className="studio-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text-primary)]">
              Live Browser Capability Probe
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Detected directly in your current browser tab right now:
            </p>
          </div>
          <StudioLink
            href="/settings/"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Manage local storage →
          </StudioLink>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {(capabilities ?? []).map((cap) => (
            <div
              key={cap.name}
              className="studio-card-elevated flex items-start justify-between gap-3 rounded-2xl p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {cap.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {cap.purpose}
                </p>
              </div>
              {cap.supported ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">
                  <CheckCircle2 className="size-3.5" />
                  Ready
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--amber-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--amber)]">
                  <XCircle className="size-3.5" />
                  Fallback
                </span>
              )}
            </div>
          ))}

          {capabilities === null && (
            <div className="col-span-full py-6 text-center text-xs text-[var(--text-muted)]">
              Probing browser runtime APIs…
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
