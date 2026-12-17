"use client";

import { ArrowDown, ArrowUp, GripVertical, Star } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { movePin } from "@/lib/personalisation";
import { readPrefs, writePrefs } from "@/lib/storage";
import { shortcuts } from "@/lib/toolSearch";
import { getToolBySlug } from "@/data/catalog";
import { useApp } from "./AppContext";
import { ToolIcon } from "./CategoryIcon";
import { StudioLink } from "./StudioLink";

export function PinnedTools() {
  const { prefs, notify, toggleFavorite } = useApp();
  const { pinned } = shortcuts(prefs);
  const pointer = useRef<number | null>(null);
  const [over, setOver] = useState("");
  const [message, setMessage] = useState("");

  function move(slug: string, target?: string) {
    if (!target) return;
    const current = readPrefs();
    const favorites = movePin(current.favorites, slug, target);
    if (favorites === current.favorites) return;
    if (!writePrefs({ ...current, favorites })) {
      notify("Could not save the new pin order", "warn");
      return;
    }
    const position = shortcuts({ ...current, favorites }).pinned.findIndex((item) => item.slug === slug);
    setMessage(getToolBySlug(slug)?.name + " moved to position " + (position + 1));
  }

  function dropTarget(e: PointerEvent) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-pin-slug]")?.dataset.pinSlug;
  }

  function cancel() {
    pointer.current = null;
    setOver("");
  }

  return (
    <section id="pinned" className="wb-pinned">
      <h2>Pinned tools ({pinned.length})</h2>
      {!pinned.length ? <p>Choose the star beside any tool to pin it here.</p> : <>
        {pinned.length > 1 && <p>Drag the grip or use the arrows to change the order on your homepage.</p>}
        <ol>
          {pinned.map((tool, index) => {
            const { slug, name } = tool;
            return (
              <li key={slug} data-pin-slug={slug} data-drop={over === slug || undefined}>
                {pinned.length > 1 && <button type="button" className="wb-grip" aria-label={"Reorder " + name}
                  title="Drag to reorder or use arrow keys" aria-keyshortcuts="ArrowUp ArrowDown Home End"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") { cancel(); return; }
                    if (pointer.current !== null) return;
                    const target = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: pinned.length - 1 };
                    if (!Object.hasOwn(target, e.key)) return;
                    e.preventDefault();
                    move(slug, pinned[target[e.key as keyof typeof target]]?.slug);
                  }}
                  onPointerDown={(e) => {
                    if (pointer.current !== null || e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    pointer.current = e.pointerId;
                    setOver(slug);
                  }}
                  onPointerMove={(e) => {
                    if (pointer.current !== e.pointerId) return;
                    if (e.clientY < 96 || e.clientY > window.innerHeight - 96) {
                      window.scrollBy(0, e.clientY < 96 ? -16 : 16);
                    }
                    setOver(dropTarget(e) ?? "");
                  }}
                  onPointerUp={(e) => {
                    if (pointer.current !== e.pointerId) return;
                    cancel();
                    move(slug, dropTarget(e));
                  }}
                  onLostPointerCapture={(e) => { if (pointer.current === e.pointerId) cancel(); }}
                  onPointerCancel={(e) => { if (pointer.current === e.pointerId) cancel(); }}>
                  <GripVertical />
                </button>}
                <StudioLink href={"/tools/" + slug + "/"}>
                  <ToolIcon slug={slug} categoryId={tool.categoryId} /> {name}
                </StudioLink>
                {pinned.length > 1 && <>
                  <button type="button" aria-label={"Move " + name + " up"} disabled={!index}
                    onClick={() => move(slug, pinned[index - 1]?.slug)}><ArrowUp /></button>
                  <button type="button" aria-label={"Move " + name + " down"} disabled={index === pinned.length - 1}
                    onClick={() => move(slug, pinned[index + 1]?.slug)}><ArrowDown /></button>
                </>}
                <button type="button" aria-label={"Unpin " + name} onClick={() => toggleFavorite(slug)}>
                  <Star fill="currentColor" />
                </button>
              </li>
            );
          })}
        </ol>
      </>}
      <span role="status" className="sr-only">{message}</span>
    </section>
  );
}
