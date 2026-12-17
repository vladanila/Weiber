"use client";

import { Check, LayoutGrid, List, Palette } from "lucide-react";
import { palettes } from "@/lib/palettes";
import { accentPalette } from "@/lib/personalisation";
import { useApp } from "./AppContext";
import { readPrefs, writePrefs, type WeiberPrefs } from "@/lib/storage";

function useAppearance() {
  const { prefs, notify, resolvedTheme } = useApp();
  function save(changes: Partial<Pick<WeiberPrefs, "compact" | "minimalHome" | "accent" | "listView" | "rotateArt" | "palette" | "theme">>) {
    if (!writePrefs({ ...readPrefs(), ...changes })) {
      notify("Could not save this preference in your browser", "warn");
    }
  }
  return { prefs, save, resolvedTheme };
}

export function ViewSwitch() {
  const { prefs, save } = useAppearance();
  function switchView(listView: boolean) {
    if (!!prefs.listView === listView) return;
    const update = () => save({ listView });
    if (!document.startViewTransition || prefs.reduceMotion ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !document.querySelector(".wb-tool-grid")) {
      update();
      return;
    }
    document.startViewTransition(update);
  }
  return <div className="wb-density" role="group" aria-label="Directory view">
    <button aria-pressed={!prefs.listView} onClick={() => switchView(false)}><LayoutGrid /> Grid</button>
    <button aria-pressed={!!prefs.listView} onClick={() => switchView(true)}><List /> List</button>
  </div>;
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
        <strong>Colour presets</strong>
        <p>Choose a background, accent and light or dark mode together.</p>
        <div className="wb-presets" role="group" aria-label="Colour presets">
          {palettes.map(preset => {
            const accent = preset.name === "Classic" ? undefined : preset.accent;
            const selected = (prefs.palette ?? "Classic") === preset.name && prefs.accent === accent && preset.mode === resolvedTheme;
            return <button key={preset.name} aria-pressed={selected} onClick={() =>
              save({ theme: preset.mode, palette: preset.name, accent })}>
              <span aria-hidden="true" className="wb-swatch-screen" style={{ background: preset.canvas }}>
                <span style={{ background: preset.surface }}/><i style={{ background: preset.accent }}/>
              </span>
              {preset.name}{selected && <Check size={14}/>}
            </button>;
          })}
        </div>
      </div>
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
        <strong>Workspace layout</strong>
        <div className="wb-layout-demo" data-dense={!!prefs.compact} data-list={!!prefs.listView} aria-hidden="true">
          {Array.from({length: 6}, (_, i) => <i key={i}/>)}
        </div>
        <ViewSwitch />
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
      <label className="wb-home-setting">
        <span><strong>Rotate featured artwork</strong>
          <span>Change the featured category every 12 seconds. Pauses on hover or focus and respects reduced motion.</span>
        </span>
        <input type="checkbox" checked={!!prefs.rotateArt} onChange={e => save({ rotateArt: e.target.checked })}/>
      </label>
      <button type="button" className="wb-textlink" disabled={!prefs.accent && !prefs.palette && !prefs.listView && !prefs.rotateArt && !prefs.compact && !prefs.minimalHome}
        onClick={() => save({ palette: undefined, accent: undefined, compact: false, minimalHome: false, listView: false, rotateArt: false })}>
        Reset colour, density and homepage
      </button>
    </div>
  );
}
