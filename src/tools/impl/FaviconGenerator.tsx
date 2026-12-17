"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { zipSync } from "fflate";
import { Archive, Copy, Download, FileUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { copyToClipboard, downloadBlob } from "@/lib/browser";
import { decodeImageAsset, resizeImageAsset } from "@/lib/imageTools";
import type { ToolComponentProps } from "@/tools/types";

const ICON_SIZES = [16, 32, 64, 180, 192, 512] as const;

interface GeneratedIconSize {
  size: number;
  filename: string;
  blob: Blob;
  url: string;
}

function makeBadgeSvg(initials: string, bgHex: string, radiusPct: number): string {
  const clean = initials.trim().slice(0, 3) || "W";
  const r = Math.round((radiusPct / 100) * 256);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="${bgHex}"/><text x="256" y="278" text-anchor="middle" dominant-baseline="middle" fill="#ffffff" font-family="sans-serif" font-weight="700" font-size="220">${clean}</text></svg>`;
}

export default function FaviconGenerator({ notify }: ToolComponentProps) {
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null);
  const [badgeText, setBadgeText] = useState("W");
  const [badgeColor, setBadgeColor] = useState("#0F766E");
  const [badgeRadius, setBadgeRadius] = useState(24);
  const [icons, setIcons] = useState<GeneratedIconSize[]>([]);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    const urlsToRevoke: string[] = [];

    const buildPack = async () => {
      const source =
        sourceBlob ??
        new Blob([makeBadgeSvg(badgeText, badgeColor, badgeRadius)], {
          type: "image/svg+xml",
        });

      const next: GeneratedIconSize[] = [];
      const asset = await decodeImageAsset(source);
      try {
        // Render base 512 raster blob once from SVG or bitmap, then resize cleanly
        const baseRes = await resizeImageAsset(source, {
          targetWidth: 512,
          targetHeight: 512,
          format: "image/png",
          quality: 100,
        });
        for (const size of ICON_SIZES) {
          const sized = await resizeImageAsset(baseRes.blob, {
            targetWidth: size,
            targetHeight: size,
            format: "image/png",
            quality: 100,
          });
          const url = URL.createObjectURL(sized.blob);
          urlsToRevoke.push(url);
          const filename =
            size === 180
              ? "apple-touch-icon.png"
              : size >= 192
                ? `android-chrome-${size}x${size}.png`
                : `favicon-${size}x${size}.png`;
          next.push({ size, filename, blob: sized.blob, url });
        }
      } finally {
        asset.release();
      }

      if (active) setIcons(next);
    };

    const t = window.setTimeout(() => {
      void buildPack().catch(() => {});
    }, 35);

    return () => {
      active = false;
      window.clearTimeout(t);
      urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [sourceBlob, badgeText, badgeColor, badgeRadius]);

  const handleDownloadZip = async () => {
    if (icons.length === 0) return;
    const entries: Record<string, Uint8Array> = {};
    for (const item of icons) {
      entries[item.filename] = new Uint8Array(await item.blob.arrayBuffer());
    }
    const zipped = zipSync(entries, { level: 6 });
    downloadBlob(
      new Blob([zipped.slice()], { type: "application/zip" }),
      "weiber-favicons.zip"
    );
    notify("Downloaded favicon PNG pack ZIP", "success");
  };

  const htmlSnippet = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`;

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setSourceBlob(f);
            notify(`Loaded ${f.name}`, "success");
          }
          e.target.value = "";
        }}
      />

      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Upload Logo (PNG / SVG)</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceBlob(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Use Vector Badge</span>
          </button>
        </div>

        <button
          type="button"
          disabled={icons.length === 0}
          onClick={() => void handleDownloadZip()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Archive className="size-3.5" />
          <span>Download All ZIP ({icons.length})</span>
        </button>
      </div>

      <WorkspaceSplit initial={300}>
        <div className="space-y-5 border-b border-[var(--border-subtle)] p-5 sm:p-6 lg:border-b-0 lg:border-r">
          <div className="grid gap-3 sm:grid-cols-3">
            {icons.map((item) => (
              <div
                key={item.size}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={`${item.size}x${item.size}`}
                      className="max-h-9 max-w-9 rounded"
                    />
                  </div>
                  <div className="min-w-0 text-xs">
                    <p className="font-[family-name:var(--font-mono)] font-bold text-[var(--text-primary)]">
                      {item.size}×{item.size}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{item.filename}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.filename)}
                  aria-label={`Download ${item.filename}`}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:text-[var(--accent)]"
                >
                  <Download className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">HTML &lt;head&gt; Tags</span>
              <button
                type="button"
                onClick={() => {
                  void copyToClipboard(htmlSnippet).then((ok) =>
                    notify(ok ? "Copied HTML link tags" : "Clipboard unavailable", ok ? "success" : "warn")
                  );
                }}
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]"
              >
                <Copy className="size-3" />
                Copy Tags
              </button>
            </div>
            <pre className="overflow-x-auto font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
              {htmlSnippet}
            </pre>
          </div>
        </div>

        <aside className="space-y-4 bg-[var(--bg-elevated)]/40 p-5 text-xs">
          <p className="font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Vector Badge Builder
          </p>

          <div className="space-y-1">
            <label htmlFor="fav-initials" className="block font-semibold text-[var(--text-primary)]">
              Badge Letters
            </label>
            <input
              id="fav-initials"
              type="text"
              maxLength={3}
              value={badgeText}
              onChange={(e) => {
                setSourceBlob(null);
                setBadgeText(e.target.value);
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-bold text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--text-primary)]">Backdrop Color</span>
            <input
              type="color"
              value={badgeColor}
              onChange={(e) => {
                setSourceBlob(null);
                setBadgeColor(e.target.value);
              }}
              className="h-9 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent p-0.5"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-semibold">
              <span className="text-[var(--text-primary)]">Corner Radius</span>
              <span className="font-[family-name:var(--font-mono)] text-[var(--accent)]">
                {badgeRadius}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              value={badgeRadius}
              onChange={(e) => {
                setSourceBlob(null);
                setBadgeRadius(Number(e.target.value));
              }}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
