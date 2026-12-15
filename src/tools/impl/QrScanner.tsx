"use client";

import jsQR from "jsqr";
import { Copy, FileUp, QrCode, Sparkles } from "lucide-react";
import { useRef, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import { generateQrPngBlob } from "@/lib/qrTools";
import type { ToolComponentProps } from "@/tools/types";

export default function QrScanner({
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [decoded, setDecoded] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const scanFile = async (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    onRecordFile(file, "qr-scanner");
    try {
      const bmp = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      const ctx = c.getContext("2d");
      if (!ctx) {
        bmp.close();
        return;
      }
      ctx.drawImage(bmp, 0, 0);
      bmp.close();
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const code = jsQR(img.data, c.width, c.height);
      if (code) {
        setDecoded(code.data);
        notify("Decoded QR payload locally", "success");
      } else {
        setDecoded(null);
        notify("No QR code found in image", "warn");
      }
    } catch {
      notify("Could not decode image", "warn");
    }
  };

  const handleSample = async () => {
    const blob = await generateQrPngBlob("https://weiber.geetarthasarma1.workers.dev", {
      width: 320,
      errorCorrectionLevel: "M",
      margin: 3,
      darkColor: "#0b0d12",
      lightColor: "#ffffff",
    });
    const file = new File([blob], "sample-qr.png", { type: "image/png" });
    await scanFile(file);
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void scanFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <FileUp className="size-3.5 text-[var(--accent)]" />
            <span>Scan QR Image</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSample()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample QR</span>
          </button>
        </div>

        <button
          type="button"
          disabled={!decoded}
          onClick={async () => {
            if (!decoded) return;
            const ok = await copyToClipboard(decoded);
            notify(ok ? "Copied decoded payload" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy Result</span>
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {!decoded ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-8 text-center">
            <QrCode className="size-8 text-[var(--accent)]" />
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              {fileName
                ? `No QR payload detected in ${fileName}.`
                : "Upload a QR code image or click Sample QR to decode it completely offline."}
            </p>
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase text-[var(--accent)]">
              Decoded Payload ({fileName})
            </p>
            <p className="break-all font-[family-name:var(--font-mono)] text-sm font-semibold text-[var(--text-primary)]">
              {decoded}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
