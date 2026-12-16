"use client";

import { useCallback, useEffect, useState, type SetStateAction } from "react";
import { Undo2, Redo2, Trash2, BookmarkPlus } from "lucide-react";
import { recordEdit, redoEdit, startHistory, undoEdit } from "@/lib/editHistory";
import { readPrefs, writePrefs } from "@/lib/storage";
import { useApp } from "@/components/AppContext";

export function useEditHistory<T>(initial: T) {
  const [state, setState] = useState(() => startHistory(initial));
  const edit = useCallback((action: SetStateAction<T>, group?: string) => {
    const now = Date.now();
    setState((old) => {
      const next = typeof action === "function" ? (action as (prev: T) => T)(old.current) : action;
      return recordEdit(old, next, group, now);
    });
  }, []);
  const reset = useCallback((next: SetStateAction<T>) => setState((old) =>
    startHistory(typeof next === "function" ? (next as (prev: T) => T)(old.current) : next)), []);
  const undo = useCallback(() => setState(undoEdit<T>), []);
  const redo = useCallback(() => setState(redoEdit<T>), []);
  const controls = { undo, redo, canUndo: !!state.past.length, canRedo: !!state.future.length };
  return [state.current, edit, controls, reset] as const;
}

export function HistoryButtons({ history, disabled = false }: {
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  disabled?: boolean;
}) {
  const { undo, redo, canUndo, canRedo } = history;
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (disabled || event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey ||
          document.querySelector('[role="dialog"],dialog[open]') ||
          (event.target instanceof HTMLElement && event.target.closest('textarea,input,select,[contenteditable="true"]'))) return;
      const k = event.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      event.preventDefault();
      if (k === "y" || event.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [undo, redo, disabled]);
  return (
    <div className="wb-edit-controls" role="group" aria-label="Edit history">
      <button type="button" disabled={disabled || !canUndo} onClick={undo} title="Undo (Ctrl or ⌘ Z)"><Undo2 /> Undo</button>
      <button type="button" disabled={disabled || !canRedo} onClick={redo} title="Redo (Ctrl or ⌘ Shift Z)"><Redo2 /> Redo</button>
    </div>
  );
}

export function PresetControls<T>({ scope, value, parse, onApply, disabled = false, invalid = false }: {
  scope: string; value: T; parse: (raw: unknown) => T | null; onApply: (data: T) => void;
  disabled?: boolean; invalid?: boolean;
}) {
  const { prefs, notify } = useApp();
  const presets = (prefs.presets ?? []).filter((p) => p.scope === scope);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"save" | "delete" | null>(null);
  const active = presets.find((p) => p.name === selected);

  function apply(label: string) {
    const preset = presets.find((p) => p.name === label);
    setSelected(label);
    setMode(null);
    if (!preset) return;
    try {
      const data = parse(JSON.parse(preset.value));
      if (data) return onApply(data);
    } catch { /* Corrupt or obsolete settings can still be removed. */ }
    notify("Could not load this preset. Choose another or delete it.", "warn");
  }

  function store(remove: boolean) {
    const label = remove ? selected : name.trim();
    const current = readPrefs();
    const list = current.presets ?? [];
    const filtered = list.filter((item) => item.scope !== scope || item.name !== label);
    if (!remove) {
      const data = parse(value);
      if (!label || !data) return notify("Check the name and settings.", "warn");
      if (list.length !== filtered.length) return notify("That preset already exists. Choose a different name.", "warn");
      filtered.push({ scope, name: label, value: JSON.stringify(data) });
    }
    if (!writePrefs({ ...current, presets: filtered })) return notify("Browser storage is unavailable or full.", "warn");
    setSelected(remove ? "" : label);
    setName("");
    setMode(null);
    notify(remove ? "Preset removed" : "Preset saved in this browser", "success");
  }

  return (
    <fieldset disabled={disabled} className="wb-edit-controls" aria-label="Presets">
      {mode === "save" ? (
        <>
          <input aria-label="Preset name" placeholder="Preset name" maxLength={48} value={name}
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); if (!invalid) store(false); }
              if (e.key === "Escape") setMode(null);
            }} />
          <button type="button" disabled={!name.trim() || invalid} onClick={() => store(false)}>Save</button>
          <button type="button" onClick={() => setMode(null)}>Cancel</button>
        </>
      ) : mode === "delete" && active ? (
        <>
          <span>Delete “{selected}”?</span>
          <button type="button" onClick={() => store(true)}>Delete</button>
          <button type="button" onClick={() => setMode(null)}>Cancel</button>
        </>
      ) : (
        <>
          {!!presets.length && <select aria-label="Load preset" value={active?.name ?? ""} onChange={(e) => apply(e.target.value)}>
            <option value="">Load preset</option>
            {presets.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>}
          {active && <button type="button" aria-label="Delete preset" onClick={() => setMode("delete")}><Trash2 /></button>}
          {active && active.value !== JSON.stringify(value) && <button type="button" onClick={() => apply(selected)}>Reapply</button>}
          <button type="button" disabled={invalid} onClick={() => setMode("save")}><BookmarkPlus /> Save preset</button>
        </>
      )}
    </fieldset>
  );
}
