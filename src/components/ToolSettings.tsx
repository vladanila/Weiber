"use client";

import { useCallback } from "react";
import { DraftBar } from "./DraftRecovery";
import { HistoryButtons, PresetControls, useEditHistory } from "./EditControls";

type Setting = string | number | boolean;
type Settings = Record<string, Setting>;
type Rule = readonly Setting[] | ((value: string) => boolean);

export const between = (low: number, high: number) =>
  (value: string) => value.trim() !== "" && Number.isFinite(+value) && +value >= low && +value <= high;
export const formats = ["image/webp", "image/jpeg", "image/png", "image/avif"];

// Keep only declared, validated scalar fields. File objects and render results
// live separately, so the history never retains a bitmap or decoded audio.
export function parseSettings<T extends Settings>(initial: T, rules: Partial<Record<keyof T, Rule>>, raw: unknown) {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as T;
  const value = { ...initial };
  for (const key in initial) {
    const item = data[key];
    const rule = rules[key];
    if (typeof item !== typeof initial[key] ||
      (rule && !(typeof rule === "function" ? rule(String(item)) : rule.includes(item)))) return null;
    value[key] = item;
  }
  return value;
}

export function useToolSettings<T extends Settings>(
  scope: string, initial: T, rules: Partial<Record<keyof T, Rule>>,
  adapt?: (preset: T) => T,
) {
  const [settings, edit, history, reset] = useEditHistory(initial);
  const update = useCallback((patch: Partial<T>, group?: string) => {
    edit((prev) => ({ ...prev, ...patch }), group);
  }, [edit]);
  const parse = (value: unknown) => parseSettings(initial, rules, value);
  const controls = (
    <>
      <DraftBar scope={scope} value={settings} parse={parse} settingsOnly
        apply={(saved) => edit(adapt ? adapt(saved) : saved)} />
      <div className="wb-editor">
        <HistoryButtons history={history} />
        <PresetControls scope={scope} value={settings} parse={parse}
          onApply={(preset) => edit(adapt ? adapt(preset) : preset)} invalid={!parse(settings)} />
      </div>
    </>
  );
  return { settings, controls, update, reset };
}
