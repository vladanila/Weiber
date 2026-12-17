"use client";

import { Check, LayoutGrid, List, Palette } from "lucide-react";
import { accentPalette } from "@/lib/personalisation";
import { useApp } from "./AppContext";
import { readPrefs, writePrefs, type WeiberPrefs } from "@/lib/storage";

function useAppearance() {
  const { prefs, notify, resolvedTheme } = useApp();
  function save(changes: Partial<Pick<WeiberPrefs, "compact" | "minimalHome" | "accent">>) {
    if (!writePrefs({ ...readPrefs(), ...changes })) {
      notify("Could not save this preference in your browser", "warn");
    }
  }
  return { prefs, save, resolvedTheme };
}

export function DensitySwitch() {
  const { prefs, save } = useAppearance();
  return (
    <div className="wb-density" role="group" aria-label="Tool density">
      <button type="button" aria-pressed={!prefs.compact} onClick={() => save({ compact: false })}>
        <LayoutGrid /> Comfortable
      </button>
      <button type="button" aria-pressed={!!prefs.compact} onClick={() => save({ compact: true })}>
        <List /> Compact
      </button>
    </div>
  );
}

const swatches = [
  ["Blue", "#103cff"], ["Violet", "#7142da"], ["Rose", "#be185d"],
  ["Rust", "#b3420a"], ["Teal", "#007568"],
] as const;

export function Appearance() {
  const { prefs, save, resolvedTheme } = useAppearance();
  const color = prefs.accent ?? swatches[0][1];
  return (
    <div className="wb-appearance" id="personalise">
      <div>
        <strong>Accent colour</strong>
        <div className="wb-swatches" role="group" aria-label="Accent colour">
          {swatches.map(([name, hex]) => (
            <button key={hex} type="button" aria-label={name} title={name} aria-pressed={color === hex}
              onClick={() => save({ accent: name === "Blue" ? undefined : hex })}>
              <span style={{ backgroundColor: name === "Blue"
                ? "var(--default-blue)" : accentPalette(hex, resolvedTheme === "dark") ?? hex }}>
                {color === hex && <Check size={16} />}
              </span>
            </button>
          ))}
          <label title="Custom colour" data-selected={!swatches.some(([, hex]) => hex === color)}>
            <Palette size={19} />
            <input type="color" value={color} aria-label="Custom accent colour"
              onChange={(e) => save({ accent: e.target.value === "#103cff" ? undefined : e.target.value })} />
          </label>
        </div>
        <p>Colours adjust for contrast in light and dark themes.</p>
      </div>
      <div>
        <strong>Tool density</strong>
        <DensitySwitch />
      </div>
      <label className="wb-home-setting">
        <span><strong id="minimal-title">Minimal homepage</strong>
          <span id="minimal-detail">Keep file opening, drafts and shortcuts. Hide the featured artwork and extra sections.</span>
        </span>
        <input type="checkbox" aria-labelledby="minimal-title" aria-describedby="minimal-detail"
          checked={!!prefs.minimalHome} onChange={(event) => save({ minimalHome: event.target.checked })} />
      </label>
      <button type="button" className="wb-textlink" disabled={!prefs.accent && !prefs.compact && !prefs.minimalHome}
        onClick={() => save({ accent: undefined, compact: false, minimalHome: false })}>
        Reset colour, density and homepage
      </button>
    </div>
  );
}
