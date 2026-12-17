import { formatBytes } from "@/data/catalog";

export type ComparisonMode = "split" | "pair" | "output";
export interface PanelLayout {
  width?: number;
  collapsed?: boolean;
  comparison?: ComparisonMode;
}

// Persist only presentation values. File names, content and image URLs are transient.
export function parseLayouts(value: unknown): Record<string, PanelLayout> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const layouts: Record<string, PanelLayout> = {};
  for (const [id, entry] of Object.entries(value)) {
    if (!/^[a-z]+(?:-[a-z0-9]+)*$/.test(id) || !entry || typeof entry !== "object") continue;
    const { width, collapsed, comparison } = entry;
    const layout: PanelLayout = {};
    if (Number.isInteger(width) && width >= 25 && width <= 460) layout.width = width;
    if (collapsed === true) layout.collapsed = true;
    if (comparison === "split" || comparison === "pair" || comparison === "output") layout.comparison = comparison;
    layouts[id] = layout;
  }
  return layouts;
}

// Balanced panes (Markdown) use percentages. Settings panels use pixels.
export function panelBounds(initial: number) {
  return initial === 50 ? { min: 25, max: 75 } : { min: Math.max(260, initial - 40), max: 460 };
}

export function panelWidth(initial: number, value?: number) {
  const { min, max } = panelBounds(initial);
  return value == null || !Number.isFinite(value)
    ? initial : Math.round(Math.min(max, Math.max(min, value)));
}

export function dragWidth(initial: number, start: number, delta: number, left: boolean, available: number) {
  const shift = initial === 50 ? (available > 0 ? delta * 100 / available : 0) : delta;
  return panelWidth(initial, start + (left ? shift : -shift));
}

export function keyWidth(initial: number, width: number, key: string, left: boolean) {
  const { min, max } = panelBounds(initial);
  const step = (left ? 1 : -1) * (initial === 50 ? 2 : 12);
  switch (key) {
    case "Home": return min;
    case "End": return max;
    case "Enter": return initial;
    case "ArrowLeft": return panelWidth(initial, width - step);
    case "ArrowRight": return panelWidth(initial, width + step);
  }
}

export function sizeChange(before: number, after: number) {
  const delta = before - after;
  if (!delta) return "Same size";
  const pct = Math.abs(delta) * 100 / before;
  const percent = pct < 1 ? "<1" : pct > 99 && pct < 100 ? ">99" : Math.round(pct);
  const direction = delta > 0 ? "smaller" : "larger";
  const amount = formatBytes(Math.abs(delta));
  return before > 0 ? `${percent}% ${direction} · ${amount}` : `${amount} ${direction}`;
}
