"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { motionAllowed } from "./MotionControls";
import { movePages } from "@/lib/imageLayout";
import type { PageTile } from "@/lib/pdfTools";

type Drag = { ids: Set<string>; target: number; after: boolean; vertical: boolean };

export type CardType = "PDF" | "Image" | "Page";

export function usePageDrag(tiles: PageTile[], update: (next: PageTile[]) => void, cardType: CardType) {
  const horizontal = cardType !== "Page";
  const grid = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const reveal = useRef<string | null>(null);
  function revealFile(uid: string) { reveal.current = uid; }
  const boxes = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const previous = boxes.current;
    boxes.current = new Map();
    if (!grid.current) return;
    const animate = motionAllowed();
    for (const el of grid.current.querySelectorAll<HTMLElement>("[data-page-id]")) {
      const id = el.dataset.pageId!;
      const rect = { x: el.offsetLeft, y: el.offsetTop };
      boxes.current.set(id, rect);
      if (reveal.current === id) {
        const strip = grid.current;
        const min = rect.x + el.offsetWidth + 4 - strip.clientWidth;
        strip.scrollLeft = Math.max(min, Math.min(strip.scrollLeft, rect.x - 4));
        reveal.current = null;
      }
      const from = previous.get(id);
      if (from && animate && el.animate) {
        const dx = from.x - rect.x, dy = from.y - rect.y;
        if (dx || dy) el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
          { duration: 190, easing: "ease-out" });
      }
    }
  }, [tiles]);

  useEffect(() => () => stop.current?.(), [tiles]);

  function start(event: PointerEvent<HTMLElement>, tile: PageTile, fromGrip = false) {
    if (event.button !== 0 || !event.isPrimary || !grid.current || tiles.length < 2) return;
    event.preventDefault();
    stop.current?.();
    const handle = event.currentTarget;
    const pointer = event.pointerId;
    handle.setPointerCapture(pointer);
    const strip = grid.current;
    const origin = tiles.indexOf(tile);
    const selected = tiles.filter(t => t.selected);
    const group = fromGrip && cardType !== "PDF" && tile.selected && selected.length < tiles.length && selected.length > 1;
    const ids = new Set((group ? selected : [tile]).map(t => t.uid));
    const cards = Array.from(grid.current.querySelectorAll<HTMLElement>("[data-page-id]"));
    const vertical = !horizontal && cards[0].offsetLeft === cards[1].offsetLeft;
    let x = event.clientX, y = event.clientY;
    let target = -1, after = false, frame = 0;
    const badge = document.createElement("div");
    badge.className = "wb-lift";
    badge.setAttribute("aria-hidden", "true");
    badge.toggleAttribute("data-group", group);
    const source = handle.closest("[data-page-id]")?.querySelector("canvas");
    if (source && source.width && source.height) {
      const thumb = document.createElement("canvas");
      const scale = 160 / Math.max(source.width, source.height);
      thumb.width = Math.max(1, Math.round(source.width * scale));
      thumb.height = Math.max(1, Math.round(source.height * scale));
      const context = thumb.getContext("2d");
      if (context) {
        context.drawImage(source, 0, 0, thumb.width, thumb.height);
        badge.append(thumb);
      }
    }
    badge.append(group ? ids.size + (cardType === "Image" ? " images" : " pages") : cardType + " " + (origin + 1));
    document.body.append(badge);
    const width = badge.offsetWidth, height = badge.offsetHeight;

    function locate() {
      const left = Math.max(6, Math.min(x + 14, window.innerWidth - width - 6));
      const top = Math.max(6, Math.min(y - height - 8, window.innerHeight - height - 6));
      badge.style.translate = left + "px " + top + "px";
      let best = Infinity, index = -1, end = false;
      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect();
        const dx = x - rect.left - rect.width / 2, dy = y - rect.top - rect.height / 2;
        const distance = Math.hypot(dx, dy);
        if (distance < best) {
          best = distance;
          index = i;
          // In a strip the whole adjacent card is a drop target.
          end = horizontal ? i > origin : vertical ? dy > 0 : dx > 0;
        }
      });
      if (index !== target || end !== after) {
        target = index;
        after = end;
        setDrag({ ids, target, after, vertical });
      }
    }
    function scroll() {
      if (horizontal && strip.scrollWidth > strip.clientWidth) {
        const rect = strip.getBoundingClientRect();
        const dx = x < rect.left + 36 ? -10 : x > rect.right - 36 ? 10 : 0;
        if (dx && y >= rect.top && y <= rect.bottom) {
          const old = strip.scrollLeft;
          strip.scrollLeft += dx;
          if (old !== strip.scrollLeft) locate();
        }
      }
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
      if (moved && inside && !ids.has(tiles[target].uid)) {
        if (horizontal) revealFile(tile.uid);
        update(movePages(tiles, ids, target + Number(after)));
      }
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
    if (drag.ids.has(tiles[i].uid)) return "wb-lifted opacity-40";
    if (drag.target !== i) return "";
    if (drag.vertical) return drag.after ? "shadow-[0_5px_var(--accent)]" : "shadow-[0_-5px_var(--accent)]";
    return drag.after ? "shadow-[5px_0_var(--accent)]" : "shadow-[-5px_0_var(--accent)]";
  }
  return { grid, start, revealFile, marker: tiles.map((_, i) => marker(i)) };
}
