"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { movePages } from "@/lib/imageLayout";
import type { PageTile } from "@/lib/pdfTools";

type Drag = { ids: Set<string>; target: number; after: boolean; vertical: boolean };

export function usePageDrag(tiles: PageTile[], update: (next: PageTile[]) => void) {
  const grid = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const boxes = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const previous = boxes.current;
    boxes.current = new Map();
    if (!grid.current) return;
    const animate = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    for (const el of grid.current.querySelectorAll<HTMLElement>("[data-page-id]")) {
      const id = el.dataset.pageId!;
      const rect = { x: el.offsetLeft, y: el.offsetTop };
      boxes.current.set(id, rect);
      const from = previous.get(id);
      if (from && animate && el.animate) {
        const dx = from.x - rect.x, dy = from.y - rect.y;
        if (dx || dy) el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
          { duration: 190, easing: "ease-out" });
      }
    }
  }, [tiles]);

  useEffect(() => () => stop.current?.(), [tiles]);

  function start(event: PointerEvent<HTMLElement>, tile: PageTile) {
    if (event.button !== 0 || !event.isPrimary || !grid.current || tiles.length < 2) return;
    event.preventDefault();
    stop.current?.();
    const handle = event.currentTarget;
    const pointer = event.pointerId;
    handle.setPointerCapture(pointer);
    const selected = tiles.filter(t => t.selected);
    const group = tile.selected && selected.length < tiles.length && selected.length > 1;
    const ids = new Set((group ? selected : [tile]).map(t => t.uid));
    const cards = Array.from(grid.current.querySelectorAll<HTMLElement>("[data-page-id]"));
    const vertical = cards[0].offsetLeft === cards[1].offsetLeft;
    let x = event.clientX, y = event.clientY;
    let target = -1, after = false, frame = 0;
    const badge = document.createElement("div");
    badge.className = "fixed pointer-events-none z-[9999] rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-bold text-white shadow-xl";
    badge.textContent = group ? ids.size + " pages" : "Page " + (tiles.indexOf(tile) + 1);
    document.body.append(badge);

    function locate() {
      badge.style.left = Math.max(0, Math.min(x + 12, window.innerWidth - badge.offsetWidth)) + "px";
      badge.style.top = (y - 42) + "px";
      let best = Infinity, index = -1, end = false;
      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect();
        const dx = x - rect.left - rect.width / 2, dy = y - rect.top - rect.height / 2;
        const distance = Math.hypot(dx, dy);
        if (distance < best) {
          best = distance;
          index = i;
          end = vertical ? dy > 0 : dx > 0;
        }
      });
      if (index !== target || end !== after) {
        target = index;
        after = end;
        setDrag({ ids, target, after, vertical });
      }
    }
    function scroll() {
      const dy = y < 68 ? -14 : y > window.innerHeight - 68 ? 14 : 0;
      if (dy) { window.scrollBy(0, dy); locate(); }
      frame = requestAnimationFrame(scroll);
    }
    function move(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointer) return;
      x = e.clientX; y = e.clientY;
      locate();
    }
    function cancel() {
      stop.current = null;
      cancelAnimationFrame(frame);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", drop);
      handle.removeEventListener("lostpointercapture", cancel);
      handle.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
      if (handle.hasPointerCapture?.(pointer)) handle.releasePointerCapture(pointer);
      badge.remove();
      setDrag(null);
    }
    function escape(e: KeyboardEvent) { if (e.key === "Escape") cancel(); }
    function drop(e: globalThis.PointerEvent) {
      if (e.pointerId !== pointer) return;
      const moved = Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) > 5;
      move(e);
      cancel();
      const bounds = grid.current?.getBoundingClientRect();
      const inside = bounds && x >= bounds.left - 24 && x <= bounds.right + 24 && y >= bounds.top - 24 && y <= bounds.bottom + 24;
      if (moved && inside && !ids.has(tiles[target].uid)) update(movePages(tiles, ids, target + Number(after)));
    }
    stop.current = cancel;
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", drop);
    handle.addEventListener("lostpointercapture", cancel);
    handle.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    locate();
    frame = requestAnimationFrame(scroll);
  }

  function marker(i: number) {
    if (!drag) return "";
    if (drag.ids.has(tiles[i].uid)) return "opacity-40";
    if (drag.target !== i) return "";
    if (drag.vertical) return drag.after ? "shadow-[0_5px_var(--accent)]" : "shadow-[0_-5px_var(--accent)]";
    return drag.after ? "shadow-[5px_0_var(--accent)]" : "shadow-[-5px_0_var(--accent)]";
  }
  return { grid, start, marker: tiles.map((_, i) => marker(i)) };
}
