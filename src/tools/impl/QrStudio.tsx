"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import type { QRCodeErrorCorrectionLevel } from "qrcode";
import {
  AlertCircle,
  Barcode as BarcodeIcon,
  Copy,
  Download,
  QrCode,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BitmapPreviewCanvas } from "@/components/BitmapPreviewCanvas";
import { copyToClipboard, downloadBlob, downloadText } from "@/lib/browser";
import {
  BARCODE_FORMATS,
  buildEmailQrPayload,
  buildWifiQrPayload,
  generateBarcodeSvgString,
  generateQrPngBlob,
  generateQrSvgString,
  rasterizeBarcodeSvgToPng,
  type BarcodeFormatId,
  type CodeStudioMode,
  type QrEmailFields,
  type QrPayloadKind,
  type QrWifiFields,
} from "@/lib/qrTools";
import type { ToolComponentProps } from "@/tools/types";

const COLOR_PAIR_PRESETS = [
  { id: "classic", label: "Classic Ink", dark: "#0b0d12", light: "#ffffff" },
  { id: "teal", label: "Weiber Teal", dark: "#0f766e", light: "#f7f6f2" },
  { id: "obsidian", label: "Inverted Neon", dark: "#2dd4bf", light: "#0b0d12" },
  { id: "indigo", label: "Studio Indigo", dark: "#312e81", light: "#eef2ff" },
];

export default function QrStudio({
  stagedInput,
  onClearStagedInput,
  notify,
}: ToolComponentProps) {
  const [studioMode, setStudioMode] = useState<CodeStudioMode>("qr");

  // QR state
  const [payloadKind, setPayloadKind] = useState<QrPayloadKind>("text");
  const [qrText, setQrText] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : "https://weiber.local/studio"
  );
  const [wifi, setWifi] = useState<QrWifiFields>({
    ssid: "WeiberStudio",
    password: "local-only-password",
    encryption: "WPA",
    hidden: false,
  });
  const [email, setEmail] = useState<QrEmailFields>({
    to: "hello@example.com",
    subject: "Local QR Payload",
    body: "Generated offline inside Weiber.",
  });
  const [ecLevel, setEcLevel] = useState<QRCodeErrorCorrectionLevel>("M");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [qrMargin, setQrMargin] = useState(3);
  const [qrPngWidth, setQrPngWidth] = useState(512);

  // Barcode state
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormatId>("CODE128");
  const [barcodeValue, setBarcodeValue] = useState("WEIBER-2026-LOCAL");
  const [barWidth, setBarWidth] = useState(2);
  const [barHeight, setBarHeight] = useState(96);
  const [barcodeMargin, setBarcodeMargin] = useState(14);
  const [showText, setShowText] = useState(true);

  // Shared colors
  const [darkColor, setDarkColor] = useState("#0b0d12");
  const [lightColor, setLightColor] = useState("#ffffff");

  // Rendered outputs
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (stagedInput?.mode !== "text" || !stagedInput.text) return;
    const timer = window.setTimeout(onClearStagedInput, 0);
    return () => window.clearTimeout(timer);
  }, [onClearStagedInput, stagedInput]);

  const effectiveQrPayload = useMemo(() => {
    if (payloadKind === "wifi") return buildWifiQrPayload(wifi);
    if (payloadKind === "email") return buildEmailQrPayload(email);
    return qrText;
  }, [payloadKind, qrText, wifi, email]);

  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(() => {
      if (studioMode === "qr") {
        void generateQrSvgString(effectiveQrPayload, {
          errorCorrectionLevel: ecLevel,
          margin: qrMargin,
          darkColor,
          lightColor,
        })
          .then((svg) => {
            if (!active) return;
            setSvgMarkup(svg);
            setPreviewBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
            setError(null);
          })
          .catch((err) => {
            if (!active) return;
            setSvgMarkup("");
            setPreviewBlob(null);
            setError(
              err instanceof Error ? err.message : "Failed to generate QR code"
            );
          });
      } else {
        try {
          const svg = generateBarcodeSvgString(barcodeValue, {
            format: barcodeFormat,
            barWidth,
            barHeight,
            margin: barcodeMargin,
            displayValue: showText,
            lineColor: darkColor,
            background: lightColor,
          });
          if (!active) return;
          setSvgMarkup(svg);
          setPreviewBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
          setError(null);
        } catch (err) {
          if (!active) return;
          setSvgMarkup("");
          setPreviewBlob(null);
          setError(
            err instanceof Error ? err.message : "Failed to generate barcode"
          );
        }
      }
    }, 30);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    studioMode,
    effectiveQrPayload,
    ecLevel,
    logoFile,
    qrMargin,
    barcodeValue,
    barcodeFormat,
    barWidth,
    barHeight,
    barcodeMargin,
    showText,
    darkColor,
    lightColor,
  ]);

  const handleCopySvg = async () => {
    if (!svgMarkup) return;
    const ok = await copyToClipboard(svgMarkup);
    notify(ok ? "Copied SVG markup" : "Copy failed", ok ? "success" : "warn");
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const filename =
      studioMode === "qr" ? "weiber-qr-code.svg" : `weiber-${barcodeFormat.toLowerCase()}.svg`;
    downloadText(svgMarkup, filename, "image/svg+xml;charset=utf-8");
    notify(`Exported ${filename}`, "success");
  };

  const handleDownloadPng = async () => {
    if (!svgMarkup) return;
    try {
      if (studioMode === "qr") {
        const blob = await generateQrPngBlob(effectiveQrPayload, {
          width: qrPngWidth,
          errorCorrectionLevel: ecLevel,
          margin: qrMargin,
          darkColor,
          lightColor,
          logoFile,
        });
        downloadBlob(blob, "weiber-qr-code.png");
        notify(`Exported weiber-qr-code.png (${qrPngWidth}×${qrPngWidth})`, "success");
      } else {
        const blob = await rasterizeBarcodeSvgToPng(svgMarkup, lightColor);
        const filename = `weiber-${barcodeFormat.toLowerCase()}.png`;
        downloadBlob(blob, filename);
        notify(`Exported ${filename}`, "success");
      }
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "PNG export failed",
        "warn"
      );
    }
  };

  const activeBarcodeSpec =
    BARCODE_FORMATS.find((f) => f.id === barcodeFormat) ?? BARCODE_FORMATS[0];

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      {/* Top Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Code generator mode"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioMode === "qr"}
            onClick={() => setStudioMode("qr")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold transition ${
              studioMode === "qr"
                ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <QrCode className="size-3.5" />
            <span>QR Code</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioMode === "barcode"}
            onClick={() => setStudioMode("barcode")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold transition ${
              studioMode === "barcode"
                ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BarcodeIcon className="size-3.5" />
            <span>Barcode</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!svgMarkup}
            onClick={() => void handleCopySvg()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Copy className="size-3.5" />
            <span>Copy SVG</span>
          </button>

          <button
            type="button"
            disabled={!svgMarkup}
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>.svg</span>
          </button>

          <button
            type="button"
            disabled={!svgMarkup}
            onClick={() => void handleDownloadPng()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Download className="size-3.5" />
            <span>Export PNG</span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <WorkspaceSplit initial={340}>
        {/* Left: Input + Live Vector Preview */}
        <div className="grid gap-6 border-b border-[var(--border-subtle)] p-4 sm:p-6 md:grid-cols-2 lg:border-b-0 lg:border-r">
          {/* Input Pane */}
          <div className="space-y-4">
            {studioMode === "qr" ? (
              <>
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Payload Template
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "text", label: "URL / Text" },
                        { id: "wifi", label: "Wi-Fi" },
                        { id: "email", label: "Email" },
                      ] as const
                    ).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setPayloadKind(tpl.id)}
                        className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                          payloadKind === tpl.id
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Center Logo (PNG/SVG)
                    </span>
                    {logoFile && (
                      <button
                        type="button"
                        onClick={() => setLogoFile(null)}
                        className="text-[11px] font-medium text-[var(--rose)] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]">
                    <span>{logoFile ? logoFile.name : "Upload center badge…"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setLogoFile(file);
                        if (file) setEcLevel("H");
                      }}
                    />
                  </label>
                </div>

                {payloadKind === "text" && (
                  <div>
                    <label
                      htmlFor="qr-text-input"
                      className="block text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Content or URL
                    </label>
                    <textarea
                      id="qr-text-input"
                      rows={5}
                      value={qrText}
                      onChange={(e) => setQrText(e.target.value)}
                      placeholder="https://example.com or plain text…"
                      className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                )}

                {payloadKind === "wifi" && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="wifi-ssid" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Network Name (SSID)
                      </label>
                      <input
                        id="wifi-ssid"
                        type="text"
                        value={wifi.ssid}
                        onChange={(e) => setWifi((w) => ({ ...w, ssid: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="wifi-enc" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Encryption
                      </label>
                      <select
                        id="wifi-enc"
                        value={wifi.encryption}
                        onChange={(e) =>
                          setWifi((w) => ({
                            ...w,
                            encryption: e.target.value as QrWifiFields["encryption"],
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">Open (No Password)</option>
                      </select>
                    </div>

                    {wifi.encryption !== "nopass" && (
                      <div>
                        <label htmlFor="wifi-pass" className="block text-xs font-semibold text-[var(--text-primary)]">
                          Password
                        </label>
                        <input
                          id="wifi-pass"
                          type="text"
                          value={wifi.password}
                          onChange={(e) =>
                            setWifi((w) => ({ ...w, password: e.target.value }))
                          }
                          className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={wifi.hidden}
                        onChange={(e) =>
                          setWifi((w) => ({ ...w, hidden: e.target.checked }))
                        }
                        className="accent-[var(--accent)]"
                      />
                      Hidden SSID
                    </label>
                  </div>
                )}

                {payloadKind === "email" && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="email-to" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Recipient Email
                      </label>
                      <input
                        id="email-to"
                        type="email"
                        value={email.to}
                        onChange={(e) => setEmail((m) => ({ ...m, to: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="email-subject" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Subject
                      </label>
                      <input
                        id="email-subject"
                        type="text"
                        value={email.subject}
                        onChange={(e) =>
                          setEmail((m) => ({ ...m, subject: e.target.value }))
                        }
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="email-body" className="block text-xs font-semibold text-[var(--text-primary)]">
                        Message Body
                      </label>
                      <textarea
                        id="email-body"
                        rows={3}
                        value={email.body}
                        onChange={(e) => setEmail((m) => ({ ...m, body: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Encoded String ({effectiveQrPayload.length} chars)
                  </p>
                  <p className="mt-1 break-all font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
                    {effectiveQrPayload || "—"}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Barcode Symbology
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {BARCODE_FORMATS.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setBarcodeFormat(fmt.id);
                          setBarcodeValue(fmt.sample);
                        }}
                        className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                          barcodeFormat === fmt.id
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Center Logo (PNG/SVG)
                    </span>
                    {logoFile && (
                      <button
                        type="button"
                        onClick={() => setLogoFile(null)}
                        className="text-[11px] font-medium text-[var(--rose)] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]">
                    <span>{logoFile ? logoFile.name : "Upload center badge…"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setLogoFile(file);
                        if (file) setEcLevel("H");
                      }}
                    />
                  </label>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="barcode-value-input"
                      className="text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Barcode Value
                    </label>
                    <button
                      type="button"
                      onClick={() => setBarcodeValue(activeBarcodeSpec.sample)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                    >
                      <Sparkles className="size-3" />
                      Sample
                    </button>
                  </div>
                  <input
                    id="barcode-value-input"
                    type="text"
                    value={barcodeValue}
                    onChange={(e) => setBarcodeValue(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 font-[family-name:var(--font-mono)] text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                    {activeBarcodeSpec.hint}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Preview Pane */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-6">
            {error ? (
              <div className="flex items-start gap-2 rounded-xl border border-[var(--rose)]/40 bg-[var(--rose)]/10 p-3 text-xs text-[var(--rose)]">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : previewBlob ? (
              <BitmapPreviewCanvas
                source={previewBlob}
                label={studioMode === "qr" ? "Generated QR code preview" : "Generated barcode preview"}
                className="max-h-[280px] max-w-full rounded-xl border border-[var(--border-subtle)] object-contain shadow-sm"
              />
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                Waiting for payload…
              </span>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <aside className="space-y-5 bg-[var(--bg-elevated)]/40 p-5">
          {studioMode === "qr" ? (
            <>
              <div>
                <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Error Correction
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: "L", label: "L (7%)" },
                      { id: "M", label: "M (15%)" },
                      { id: "Q", label: "Q (25%)" },
                      { id: "H", label: "H (30%)" },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setEcLevel(lvl.id)}
                      className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                        ecLevel === lvl.id
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="qr-margin-slider"
                  className="flex justify-between text-xs font-semibold text-[var(--text-primary)]"
                >
                  <span>Quiet Zone ({qrMargin} modules)</span>
                </label>
                <input
                  id="qr-margin-slider"
                  type="range"
                  min={0}
                  max={8}
                  value={qrMargin}
                  onChange={(e) => setQrMargin(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  PNG Export Size
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[256, 512, 1024, 2048].map((px) => (
                    <button
                      key={px}
                      type="button"
                      onClick={() => setQrPngWidth(px)}
                      className={`rounded-xl border py-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold transition ${
                        qrPngWidth === px
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {px}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor="barcode-width"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  Bar Thickness ({barWidth}px)
                </label>
                <input
                  id="barcode-width"
                  type="range"
                  min={1}
                  max={4}
                  step={0.5}
                  value={barWidth}
                  onChange={(e) => setBarWidth(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="barcode-height"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  Bar Height ({barHeight}px)
                </label>
                <input
                  id="barcode-height"
                  type="range"
                  min={48}
                  max={160}
                  value={barHeight}
                  onChange={(e) => setBarHeight(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="barcode-margin"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  Quiet Margin ({barcodeMargin}px)
                </label>
                <input
                  id="barcode-margin"
                  type="range"
                  min={0}
                  max={32}
                  value={barcodeMargin}
                  onChange={(e) => setBarcodeMargin(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={showText}
                  onChange={(e) => setShowText(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Show human-readable digits/text
              </label>
            </>
          )}

          {/* Colors */}
          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Foreground / Background
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {COLOR_PAIR_PRESETS.map((pair) => (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => {
                    setDarkColor(pair.dark);
                    setLightColor(pair.light);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                >
                  <span
                    className="size-3.5 shrink-0 rounded-full border border-black/20"
                    style={{
                      background: `linear-gradient(135deg, ${pair.dark} 50%, ${pair.light} 50%)`,
                    }}
                  />
                  <span className="truncate">{pair.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                <span>Foreground</span>
                <input
                  type="color"
                  aria-label="Foreground color"
                  value={darkColor}
                  onChange={(e) => setDarkColor(e.target.value)}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                <span>Background</span>
                <input
                  type="color"
                  aria-label="Background color"
                  value={lightColor}
                  onChange={(e) => setLightColor(e.target.value)}
                  className="h-6 w-7 cursor-pointer border-0 bg-transparent"
                />
              </label>
            </div>
          </div>
        </aside>
      </WorkspaceSplit>
    </div>
  );
}
