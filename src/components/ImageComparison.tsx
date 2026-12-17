"use client";

import { ChevronsLeftRight, Columns2, Image as ImageIcon, SplitSquareHorizontal } from "lucide-react";
import { Guides } from "./Guides";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { formatBytes } from "@/data/catalog";
import type { ImageEncodeResult } from "@/lib/imageTools";
import { sizeChange } from "@/lib/workspace";
import { usePanelLayout } from "./WorkspaceSplit";
import styles from "./ImageComparison.module.css";

const modes = [
  ["split", "Slider", SplitSquareHorizontal],
  ["pair", "Side by side", Columns2],
  ["output", "Output", ImageIcon],
] as const;

// Allocate only for mounted images, including in React strict mode.
export function Preview({ blob, label }: { blob: Blob; label: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const image = ref.current!;
    const url = URL.createObjectURL(blob);
    image.src = url;
    return () => {
      image.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt={label} draggable={false} />;
}

type Props = {
  source: File;
  result: ImageEncodeResult | null;
  quality: number;
  error?: string | null;
  sticky?: boolean;
};

export function ImageComparison({ source, result, quality, error, sticky }: Props) {
  const { layout, save } = usePanelLayout();
  const [position, setPosition] = useState(50);
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [grid, setGrid] = useState("dots");
  const [guides, setGuides] = useState(false);
  const [point, setPoint] = useState([50, 50]);
  const [snap, setSnap] = useState(true);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const timeout = useRef<number | undefined>(undefined);
  function reveal() {
    if (!full) return;
    window.clearTimeout(timeout.current);
    setIdle(false);
    timeout.current = window.setTimeout(() => setIdle(true), 2400);
  }
  useLayoutEffect(() => {
    const dialog = modal.current;
    if (!full || !dialog) return;
    dialog.showModal();
    timeout.current = window.setTimeout(() => setIdle(true), 2400);
    return () => {
      window.clearTimeout(timeout.current);
      dialog.close();
    };
  }, [full]);
  function exit() {
    setFull(false);
    setIdle(false);
    window.requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState([0, 0]);
  const start = useRef<number[]>([]);
  function magnify(value: number) {
    setZoom(value);
    setOffset([0, 0]);
  }
  const mode = layout.comparison ?? "split";
  const sliding = !!result && mode === "split";
  const format = result?.actualMime.split("/").pop()?.toUpperCase();
  const sameAspect = result && Math.abs(result.originalWidth / result.originalHeight - result.width / result.height) < .005;
  const preview = (
    <section onPointerMove={reveal} onPointerDown={reveal} onKeyDown={reveal}
      data-idle={full && idle || undefined} data-image-preview className={styles.comparison} data-sticky={sticky || undefined} aria-label="Image comparison">
      <div className={styles.heading}>
        <strong title={source.name}>{source.name}</strong>
        <div role="group" aria-label="Preview mode" className={styles.modes}>
          {modes.map(([id, name, Icon]) => (
            <button type="button" key={id} aria-pressed={mode === id} onClick={() => save({ comparison: id })}>
              <Icon size={15} />{name}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.stage} data-grid={grid} data-mode={result || mode === "pair" ? mode : "waiting"}
        data-zoomed={zoom > 1}
        style={{ "--cut": position + "%", "--zoom": zoom, "--dx": offset[0] + "%", "--dy": offset[1] + "%" } as CSSProperties}
        onPointerDown={e => {
          if (zoom === 1 || e.target instanceof HTMLInputElement) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = [e.clientX, e.clientY, ...offset];
        }}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const [x, y, left, top] = start.current;
          const max = (zoom - 1) * 50;
          const limit = (v: number) => Math.max(-max, Math.min(max, v));
          const el = e.currentTarget;
          setOffset([limit(left + (e.clientX - x) * (mode === "pair" ? 200 : 100) / el.clientWidth),
            limit(top + (e.clientY - y) * 100 / el.clientHeight)]);
        }}>
        {guides && <Guides point={point} setPoint={setPoint} snap={snap} setSnap={setSnap} />}
        {(!result || mode !== "output") && (
          <div className={styles.original}><Preview blob={source} label="Original image" /></div>
        )}
        {result && <div className={styles.output}><Preview blob={result.blob} label="Output image" /></div>}
        {sliding && <>
          <div className={styles.line} aria-hidden="true"><ChevronsLeftRight /></div>
          <input aria-label="Compare original and output" type="range" min={0} max={100}
            value={position} aria-valuetext={`${position}% original, ${100 - position}% output`}
            onChange={(event) => setPosition(event.currentTarget.valueAsNumber)}
            onDoubleClick={() => setPosition(50)} />
        </>}
      </div>

      <div className={styles.zoom} role="group" aria-label="Preview zoom">
        <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => magnify(zoom - .5)}>−</button>
        <button aria-label="Fit image" onClick={() => magnify(1)}>{zoom === 1 ? "Fit" : zoom * 100 + "% · Fit"}</button>
        <button aria-label="Zoom in" disabled={zoom === 4} onClick={() => magnify(zoom + .5)}>+</button>
        <button aria-pressed={guides} title="Preview alignment guides" onClick={() => setGuides(!guides)}>Guides</button>
        <select aria-label="Preview background" value={grid} onChange={e => setGrid(e.target.value)}>
          <option value="dots">Dots</option><option value="check">Checks</option>
          <option value="white">White</option><option value="black">Black</option><option value="grey">Grey</option>
        </select>
        <button ref={opener} type="button" onClick={() => full ? exit() : setFull(true)}>
          {full ? "Exit preview" : "Fullscreen"}
        </button>
        {zoom > 1 && <small>Drag to pan</small>}
      </div>
      <div className={styles.metrics}>
        <div>
          <span>Original</span>
          <strong>{formatBytes(source.size)}</strong>
          {result && <i className="wb-byte-bar" style={{ width: 100 * source.size / Math.max(1, source.size, result.blob.size) + "%" }}/>}
          {result && <small>{result.originalWidth} × {result.originalHeight} px</small>}
        </div>
        <div>
          <span>Output{format && " · " + format}</span>
          <strong>{result ? formatBytes(result.blob.size) : "—"}</strong>
          {result && <i className="wb-byte-bar" style={{ width: 100 * result.blob.size / Math.max(1, source.size, result.blob.size) + "%" }}/>}
          {result && <small>{result.width} × {result.height} px</small>}
        </div>
      </div>
      <div className={styles.summary} role="status">
        {result ? <>
          <strong data-larger={result.blob.size > source.size}>{sizeChange(source.size, result.blob.size)}</strong>
          <span>{format === "PNG" ? "Lossless encoding" : `Quality setting ${quality}%`}</span>
        </> : error || "Updating preview…"}
      </div>
      {sliding && !sameAspect && <p>The proportions changed. Use Side by side to see both images in full.</p>}
    </section>
  );
  return full ? <dialog ref={modal} className={styles.theatre} aria-label="Fullscreen preview"
    onCancel={event => { event.preventDefault(); exit(); }}>
    {preview}
  </dialog> : preview;
}
