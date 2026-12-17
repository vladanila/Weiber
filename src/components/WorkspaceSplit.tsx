"use client";

import { createContext, useContext, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GripVertical, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, RotateCcw } from "lucide-react";
import { useApp } from "./AppContext";
import { readPrefs, writePrefs } from "@/lib/storage";
import { dragWidth, keyWidth, panelBounds, panelWidth, type PanelLayout } from "@/lib/workspace";
import styles from "./WorkspaceSplit.module.css";

export const ImageDock = createContext<HTMLDivElement | null>(null);
export const WorkspaceScope = createContext("");

export function usePanelLayout() {
  const slug = useContext(WorkspaceScope);
  const { prefs, notify } = useApp();
  const [temporary, setTemporary] = useState<PanelLayout>();
  const layout = temporary ?? prefs.layouts?.[slug] ?? {};
  function save(change: PanelLayout) {
    const current = readPrefs();
    const next = { ...(temporary ?? current.layouts?.[slug]), ...change };
    if (!slug || !writePrefs({ ...current, layouts: { ...current.layouts, [slug]: next } })) {
      setTemporary(next);
      if (slug) notify("Layout changed for this session only. Browser storage is unavailable.", "warn");
    } else {
      setTemporary(undefined);
    }
  }
  return { layout, save };
}

type SplitProps = {
  initial: number;
  left?: boolean;
  className?: string;
  single?: boolean;
  children: [ReactNode, ReactNode];
};

export function WorkspaceSplit({ initial, left = false, single = false, className = "", children }: SplitProps) {
  const { layout, save } = usePanelLayout();
  const [activeWidth, setActiveWidth] = useState<number>();
  const grid = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; x: number; start: number; available: number } | null>(null);
  const preview = initial === 50;
  const label = preview ? "preview" : "controls";
  const collapsed = !preview && !!layout.collapsed;
  const width = activeWidth ?? panelWidth(initial, layout.width);
  const { min, max } = panelBounds(initial);
  const Icon = left ? (collapsed ? PanelLeftOpen : PanelLeftClose) : (collapsed ? PanelRightOpen : PanelRightClose);
  const toggleLabel = collapsed ? "Show controls" : "Hide controls";
  const reset = () => save({ width: undefined });
  function cancel() {
    drag.current = null;
    setActiveWidth(undefined);
  }
  function resized(pointer: number, x: number) {
    const state = drag.current;
    if (!state || state.pointer !== pointer) return;
    return dragWidth(initial, state.start, x - state.x, left, state.available);
  }
  if (single) return <div className={className}>{children}</div>;
  return (
    <div ref={grid} className={`${styles.panes} ${className}`} data-left={left} data-collapsed={collapsed}
      style={{ "--panel-width": preview ? `calc((100% - 28px) * ${width / 100})` : `${width}px` } as CSSProperties}>
      {children[0]}
      <div className={styles.divider}>
        {!preview && <button type="button" onClick={() => save({ collapsed: !collapsed })}
          aria-expanded={!collapsed} aria-label={toggleLabel} title={toggleLabel}>
          <Icon />
        </button>}
        {!collapsed && <>
          <div role="separator" tabIndex={0} aria-label={`Resize ${label}`} aria-orientation="vertical"
            aria-valuenow={width} aria-valuemin={min} aria-valuemax={max}
            aria-valuetext={preview ? `${width}% preview` : `${width} pixels`}
            title="Drag or use the arrow keys. Double-click or press Enter to reset."
            className={styles.grip}
            onDoubleClick={reset}
            onPointerDown={(e) => {
              if (e.button !== 0 || drag.current) return;
              const target = e.currentTarget;
              target.setPointerCapture(e.pointerId);
              drag.current = { pointer: e.pointerId, start: width, x: e.clientX,
                available: (grid.current?.clientWidth ?? 28) - 28 };
            }}
            onPointerMove={(e) => {
              const value = resized(e.pointerId, e.clientX);
              if (value !== undefined) setActiveWidth(value);
            }}
            onPointerUp={(e) => {
              const value = resized(e.pointerId, e.clientX);
              if (value === undefined) return;
              cancel();
              if (value !== layout.width) save({ width: value });
            }}
            onLostPointerCapture={(e) => { if (drag.current?.pointer === e.pointerId) cancel(); }}
            onPointerCancel={(e) => { if (drag.current?.pointer === e.pointerId) cancel(); }}
            onKeyDown={(e) => {
              if (e.key === "Escape") { cancel(); return; }
              const value = keyWidth(initial, width, e.key, left);
              if (value === undefined || drag.current) return;
              e.preventDefault();
              save({ width: value });
            }}>
            <GripVertical />
          </div>
          <button type="button" onClick={reset} aria-label="Reset panel width" title="Reset panel width"
            disabled={width === initial}><RotateCcw /></button>
        </>}
      </div>
      {children[1]}
    </div>
  );
}
