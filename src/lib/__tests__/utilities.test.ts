import { describe, expect, it } from "vitest";
import { generateSampleWavFile, recordingExtension } from "@/lib/audioTools";
import { computeRawDigests, formatDigestMap, matchExpectedChecksum } from "@/lib/cryptoTools";
import { fitImageBox, printDimensions } from "@/lib/imageTools";
import { analyzeTextMetrics } from "@/lib/textTools";
import { UNIT_DIMENSIONS } from "@/lib/unitEngine";
import { buildEmailQrPayload, buildWifiQrPayload, generateQrSvgString } from "@/lib/qrTools";

it("matches the recorded MIME type for handoff and local download", async () => {
  expect(recordingExtension("audio/mp4;codecs=mp4a.40.2")).toBe("m4a");
  expect(recordingExtension("audio/ogg;codecs=opus")).toBe("ogg");
  expect(recordingExtension("audio/webm;codecs=opus")).toBe("webm");
  const sample = generateSampleWavFile();
  expect(recordingExtension(sample.type)).toBe("wav");
  expect(await sample.slice(8, 12).text()).toBe("WAVE");
});

describe("Image resize", () => {
  it("preserves individual batch proportions and never rounds an edge to zero", () => {
    expect(fitImageBox(800, 400, 300, 300)).toEqual({ w: 300, h: 150 });
    expect(fitImageBox(400, 800, 300, 300)).toEqual({ w: 150, h: 300 });
    expect(fitImageBox(1, 12000, 15, 10)).toEqual({ w: 1, h: 10 });
  });
  it("reduces aspect ratios and rejects invalid print resolutions", () => {
    expect(printDimensions(1800, 1200, 300)).toEqual({ aspect: "3:2", widthIn: 6, heightIn: 4 });
    expect(printDimensions(1, 8, 0)).toBeNull();
    expect(printDimensions(0, 8, 72)).toBeNull();
    expect(printDimensions(1, 8, NaN)).toBeNull();
  });
});

it("matches the known SHA-256 digest of abc and rejects a mismatch", async () => {
  const raw = await computeRawDigests(new TextEncoder().encode("abc").buffer);
  const hex = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  expect(formatDigestMap(raw, "hex-lower")["SHA-256"]).toBe(hex);
  expect(matchExpectedChecksum(raw, hex.toUpperCase())).toBe("SHA-256");
  expect(matchExpectedChecksum(raw, "0".repeat(64))).toBeNull();
});

it("counts words across line and paragraph boundaries", () => {
  expect(analyzeTextMetrics("  ").words).toBe(0);
  expect(analyzeTextMetrics("One two.\n\nThree four.")).toMatchObject({ words: 4, paragraphs: 2 });
});

it("round trips each unit with nonzero CSS context", () => {
  const context = { rootFontPx: 16, viewportWidthPx: 960, viewportHeightPx: 540 };
  for (const group of UNIT_DIMENSIONS) {
    for (const unit of group.units) {
      const base = unit.toBase(42, context);
      expect(unit.fromBase(base, context), unit.id).toBeCloseTo(42, 6);
    }
  }
});

it("escapes reserved WiFi QR characters and omits open-network passwords", () => {
  const input = { ssid: "dry;run", password: "x:y", hidden: false, encryption: "WPA" } as const;
  expect(buildWifiQrPayload(input)).toBe("WIFI:T:WPA;S:dry\\;run;P:x\\:y;H:false;;");
  expect(buildWifiQrPayload({ ...input, encryption: "nopass" })).toContain("P:;H:false");
});

it("encodes mailto fields in a real SVG QR and rejects an empty payload", async () => {
  const payload = buildEmailQrPayload({ to: "demo@example.org", subject: "A&B", body: "a\nb" });
  expect(new URL(payload).searchParams.get("subject")).toBe("A&B");
  const options = { errorCorrectionLevel: "M", margin: 2, darkColor: "#000000", lightColor: "#ffffff" } as const;
  expect(await generateQrSvgString(payload, options)).toContain("<svg");
  await expect(generateQrSvgString("", options)).rejects.toThrow();
});
