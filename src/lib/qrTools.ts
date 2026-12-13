import JsBarcode from "jsbarcode";
import QRCode, { type QRCodeErrorCorrectionLevel } from "qrcode";
import { convertImageAsset } from "@/lib/imageTools";

export type CodeStudioMode = "qr" | "barcode";
export type QrPayloadKind = "text" | "wifi" | "email";
export type BarcodeFormatId = "CODE128" | "CODE39" | "EAN13" | "UPC" | "ITF14";

export interface QrWifiFields {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

export interface QrEmailFields {
  to: string;
  subject: string;
  body: string;
}

export const BARCODE_FORMATS: Array<{
  id: BarcodeFormatId;
  label: string;
  hint: string;
  sample: string;
}> = [
  {
    id: "CODE128",
    label: "Code 128",
    hint: "Any ASCII text, IDs, SKUs, or serial numbers",
    sample: "WEIBER-2026-LOCAL",
  },
  {
    id: "CODE39",
    label: "Code 39",
    hint: "Uppercase A-Z, 0-9, and - . $ / + % space",
    sample: "WEIBER-01",
  },
  {
    id: "EAN13",
    label: "EAN-13",
    hint: "12 digits (auto check digit) or valid 13 digits",
    sample: "590123412345",
  },
  {
    id: "UPC",
    label: "UPC-A",
    hint: "11 digits (auto check digit) or valid 12 digits",
    sample: "01234567890",
  },
  {
    id: "ITF14",
    label: "ITF-14",
    hint: "13 digits (auto check digit) or valid 14 digits",
    sample: "1234567890123",
  },
];

function escapeWifiValue(raw: string): string {
  return raw.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiQrPayload(fields: QrWifiFields): string {
  const ssid = escapeWifiValue(fields.ssid.trim());
  const pass =
    fields.encryption === "nopass" ? "" : escapeWifiValue(fields.password);
  return `WIFI:T:${fields.encryption};S:${ssid};P:${pass};H:${
    fields.hidden ? "true" : "false"
  };;`;
}

export function buildEmailQrPayload(fields: QrEmailFields): string {
  const to = fields.to.trim();
  const params = new URLSearchParams();
  if (fields.subject.trim()) params.set("subject", fields.subject.trim());
  if (fields.body.trim()) params.set("body", fields.body.trim());
  const query = params.toString();
  return `mailto:${to}${query ? `?${query}` : ""}`;
}

export async function generateQrSvgString(
  payload: string,
  options: {
    errorCorrectionLevel: QRCodeErrorCorrectionLevel;
    margin: number;
    darkColor: string;
    lightColor: string;
  }
): Promise<string> {
  if (!payload.trim()) {
    throw new Error("Enter content to encode in the QR code.");
  }
  return QRCode.toString(payload, {
    type: "svg",
    errorCorrectionLevel: options.errorCorrectionLevel,
    margin: options.margin,
    color: {
      dark: options.darkColor,
      light: options.lightColor,
    },
  });
}

export async function generateQrPngBlob(
  payload: string,
  options: {
    width: number;
    errorCorrectionLevel: QRCodeErrorCorrectionLevel;
    margin: number;
    darkColor: string;
    lightColor: string;
    logoFile?: File | null;
  }
): Promise<Blob> {
  if (!payload.trim()) {
    throw new Error("Enter content to encode in the QR code.");
  }
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, payload, {
    width: options.width,
    errorCorrectionLevel: options.errorCorrectionLevel,
    margin: options.margin,
    color: {
      dark: options.darkColor,
      light: options.lightColor,
    },
  });

  if (options.logoFile) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const bmp = await createImageBitmap(options.logoFile);
      const badgeSize = Math.round(canvas.width * 0.22);
      const pad = Math.max(6, Math.round(badgeSize * 0.14));
      const x = Math.round((canvas.width - badgeSize) / 2);
      const y = Math.round((canvas.height - badgeSize) / 2);

      ctx.fillStyle = options.lightColor;
      ctx.beginPath();
      ctx.roundRect(x, y, badgeSize, badgeSize, Math.round(badgeSize * 0.22));
      ctx.fill();

      ctx.drawImage(
        bmp,
        x + pad,
        y + pad,
        badgeSize - pad * 2,
        badgeSize - pad * 2
      );
      bmp.close();
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("QR PNG export failed"))),
      "image/png"
    );
  });
}

export function generateBarcodeSvgString(
  value: string,
  options: {
    format: BarcodeFormatId;
    barWidth: number;
    barHeight: number;
    margin: number;
    displayValue: boolean;
    lineColor: string;
    background: string;
  }
): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Enter a value to encode into the barcode.");
  }

  const svgNode = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  let isValid = true;
  try {
    JsBarcode(svgNode, trimmed, {
      format: options.format,
      width: options.barWidth,
      height: options.barHeight,
      margin: options.margin,
      displayValue: options.displayValue,
      lineColor: options.lineColor,
      background: options.background,
      font: "monospace",
      fontSize: 15,
      valid: (ok) => {
        isValid = ok;
      },
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? err.message
        : `Input does not satisfy ${options.format} symbology rules.`
    );
  }

  if (!isValid) {
    const spec = BARCODE_FORMATS.find((f) => f.id === options.format);
    throw new Error(
      `Invalid ${options.format} value${spec ? `: expects ${spec.hint.toLowerCase()}` : ""}.`
    );
  }

  return new XMLSerializer().serializeToString(svgNode);
}

export async function rasterizeBarcodeSvgToPng(
  svgMarkup: string,
  background: string
): Promise<Blob> {
  const res = await convertImageAsset(svgMarkup, {
    format: "image/png",
    quality: 100,
    scale: 2,
    backgroundColor: background,
  });
  return res.blob;
}
