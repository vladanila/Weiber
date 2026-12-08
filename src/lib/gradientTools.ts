export type GradientType = "linear" | "radial" | "conic";

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export interface GradientConfig {
  type: GradientType;
  angle: number;
  centerX: number;
  centerY: number;
  stops: GradientStop[];
}

export interface GradientPreset {
  name: string;
  config: Omit<GradientConfig, "stops"> & {
    stops: Array<{ color: string; position: number }>;
  };
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    name: "Aurora",
    config: {
      type: "linear",
      angle: 135,
      centerX: 50,
      centerY: 50,
      stops: [
        { color: "#2dd4bf", position: 0 },
        { color: "#38bdf8", position: 50 },
        { color: "#818cf8", position: 100 },
      ],
    },
  },
  {
    name: "Ocean",
    config: {
      type: "linear",
      angle: 160,
      centerX: 50,
      centerY: 50,
      stops: [
        { color: "#0f172a", position: 0 },
        { color: "#0284c7", position: 55 },
        { color: "#5eead4", position: 100 },
      ],
    },
  },
  {
    name: "Ember",
    config: {
      type: "linear",
      angle: 125,
      centerX: 50,
      centerY: 50,
      stops: [
        { color: "#7c2d12", position: 0 },
        { color: "#ea580c", position: 50 },
        { color: "#fbbf24", position: 100 },
      ],
    },
  },
  {
    name: "Velvet",
    config: {
      type: "radial",
      angle: 45,
      centerX: 35,
      centerY: 35,
      stops: [
        { color: "#f472b6", position: 0 },
        { color: "#7c3aed", position: 55 },
        { color: "#1e1b4b", position: 100 },
      ],
    },
  },
  {
    name: "Prism",
    config: {
      type: "conic",
      angle: 45,
      centerX: 50,
      centerY: 50,
      stops: [
        { color: "#22d3ee", position: 0 },
        { color: "#818cf8", position: 50 },
        { color: "#e879f9", position: 100 },
      ],
    },
  },
  {
    name: "Obsidian",
    config: {
      type: "linear",
      angle: 145,
      centerX: 50,
      centerY: 50,
      stops: [
        { color: "#0b0d12", position: 0 },
        { color: "#1e293b", position: 60 },
        { color: "#0d9488", position: 100 },
      ],
    },
  },
];

export function buildGradientExpression(config: GradientConfig): string {
  const sortedStops = [...config.stops].sort((a, b) => a.position - b.position);
  const stopList = sortedStops
    .map((s) => `${s.color.toLowerCase()} ${Math.round(s.position)}%`)
    .join(", ");

  if (config.type === "radial") {
    return `radial-gradient(circle at ${config.centerX}% ${config.centerY}%, ${stopList})`;
  }
  if (config.type === "conic") {
    return `conic-gradient(from ${config.angle}deg at ${config.centerX}% ${config.centerY}%, ${stopList})`;
  }
  return `linear-gradient(${config.angle}deg, ${stopList})`;
}

export function buildGradientCssRule(config: GradientConfig): string {
  return `background: ${buildGradientExpression(config)};`;
}

export function renderGradientToPngBlob(
  config: GradientConfig,
  width: number,
  height: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const w = Math.max(16, Math.min(width, 4096));
    const h = Math.max(16, Math.min(height, 4096));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas 2D context unavailable"));
      return;
    }

    const sortedStops = [...config.stops].sort((a, b) => a.position - b.position);
    let grad: CanvasGradient;

    if (config.type === "radial") {
      const cx = (config.centerX / 100) * w;
      const cy = (config.centerY / 100) * h;
      const radius = Math.hypot(
        Math.max(cx, w - cx),
        Math.max(cy, h - cy)
      );
      grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    } else if (config.type === "conic" && typeof ctx.createConicGradient === "function") {
      const cx = (config.centerX / 100) * w;
      const cy = (config.centerY / 100) * h;
      // CSS 0deg points up (12 o'clock), Canvas 0rad points right (3 o'clock).
      const startRad = ((config.angle - 90) * Math.PI) / 180;
      grad = ctx.createConicGradient(startRad, cx, cy);
    } else {
      const rad = ((config.angle - 90) * Math.PI) / 180;
      const halfDiag = Math.hypot(w, h) / 2;
      const cx = w / 2;
      const cy = h / 2;
      const dx = Math.cos(rad) * halfDiag;
      const dy = Math.sin(rad) * halfDiag;
      grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    }

    for (const stop of sortedStops) {
      const offset = Math.max(0, Math.min(1, stop.position / 100));
      grad.addColorStop(offset, stop.color);
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to encode PNG"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

const PALETTE_POOL = [
  "#2dd4bf",
  "#38bdf8",
  "#818cf8",
  "#f472b6",
  "#fb7185",
  "#f59e0b",
  "#34d399",
  "#a78bfa",
  "#0f172a",
  "#22d3ee",
];

export function randomGradientConfig(currentType: GradientType): GradientConfig {
  const pick = () =>
    PALETTE_POOL[Math.floor(Math.random() * PALETTE_POOL.length)];
  const c1 = pick();
  let c2 = pick();
  let c3 = pick();
  if (c2 === c1) c2 = "#38bdf8";
  if (c3 === c2) c3 = "#f472b6";

  return {
    type: currentType,
    angle: Math.floor(Math.random() * 24) * 15,
    centerX: 50,
    centerY: 50,
    stops: [
      { id: "s1", color: c1, position: 0 },
      { id: "s2", color: c2, position: 50 },
      { id: "s3", color: c3, position: 100 },
    ],
  };
}
