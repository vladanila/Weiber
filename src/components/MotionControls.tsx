"use client";

import { flushSync } from "react-dom";
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type CSSProperties } from "react";

export function motionAllowed() {
  return !document.documentElement.hasAttribute("data-reduce-motion") &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Capture both themes around the synchronous preference update. The new theme
// remains usable even when the browser skips a snapshot or interrupts a wipe.
export function wipeTheme(trigger: HTMLElement, update: () => void) {
  if (!document.startViewTransition || !motionAllowed()) return update();
  const root = document.documentElement;
  if (root.hasAttribute("data-wiping")) return update();
  const box = trigger.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.setAttribute("data-wiping", "");
  root.style.setProperty("--wipe-origin", x + "px " + y + "px");
  root.style.setProperty("--wipe-radius", Math.ceil(radius) + "px");
  function finish() {
    root.removeAttribute("data-wiping");
    root.style.removeProperty("--wipe-origin");
    root.style.removeProperty("--wipe-radius");
  }
  let applied = false;
  try {
    const transition = document.startViewTransition(() => {
      applied = true;
      flushSync(update);
    });
    void transition.ready.catch(() => {});
    void transition.finished.then(finish, finish);
  } catch {
    finish();
    if (!applied) update();
  }
}

// Anchor the reveal to the closest point on the panel to its opener.
export function menuOrigin(panel: HTMLElement, trigger: Element | null) {
  const rect = trigger?.getBoundingClientRect();
  if (!rect || !rect.width || trigger === document.body) return;
  const bounds = panel.getBoundingClientRect();
  const x = Math.max(0, Math.min(bounds.width, rect.left + rect.width / 2 - bounds.left));
  const y = Math.max(0, Math.min(bounds.height, rect.top + rect.height / 2 - bounds.top));
  panel.style.transformOrigin = x + "px " + y + "px";
}

export function Odometer({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = value.toLocaleString();
  const last = useRef(value);
  useLayoutEffect(() => {
    const previous = last.current;
    last.current = value;
    if (previous === value || !motionAllowed()) return;
    const before = Array.from(previous.toLocaleString());
    const cells = ref.current!.children;
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i] as HTMLElement;
      const old = before[before.length - cells.length + i];
      if (old === cell.textContent || !cell.animate || !/\d/.test(cell.textContent ?? "")) continue;
      const direction = value > previous ? 1 : -1;
      cell.dataset.previous = old ?? "";
      cell.style.setProperty("--previous-y", -direction * 100 + "%");
      cell.getAnimations?.().forEach(a => a.cancel());
      cell.animate([{ translate: "0 " + direction * 100 + "%" }, { translate: "0 0" }],
        { duration: 210, easing: "cubic-bezier(.22,.75,.2,1)" });
    }
  }, [value]);
  return <span className="wb-odometer">
    <span className="sr-only select-none">{text}</span>
    <span aria-hidden="true" ref={ref}>{Array.from(text, (digit, i) => <span key={text.length - i}>{digit}</span>)}</span>
  </span>;
}

// Keep the actual result in the DOM for selection, screen readers and copy.
// Only the decorative overlay ever shows scrambled characters.
export function DecodeText({ text, children, block }: { text: string; children?: ReactNode; block?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    if (!motionAllowed() || !text || text.length > (block ? 5000 : 120) || !window.CSS?.supports("selector(:has(*))")) return;
    const field = block && node.previousElementSibling;
    if (field instanceof window.HTMLTextAreaElement) {
      if (field.scrollTop || field.scrollLeft) return;
      // Match the actual mobile font size and exclude the scrollbar gutter.
      const css = window.getComputedStyle(field);
      node.style.fontSize = css.fontSize;
      node.style.lineHeight = css.lineHeight;
      node.style.padding = css.padding;
      node.style.width = field.clientWidth + "px";
      node.style.height = field.clientHeight + "px";
    }
    const letters = Array.from(text).slice(0, 160);
    const suffix = text.slice(letters.join("").length);
    const alphabet = "7K2VX3ZF8M4N";
    let step = 0;
    function frame() {
      node.dataset.code = letters.map((letter, i) => i < letters.length * step / 7 || !/[a-z0-9]/i.test(letter)
        ? letter : alphabet[(i + step * 5) % alphabet.length]).join("") + suffix;
    }
    frame();
    const timer = window.setInterval(() => {
      if (++step < 7 && motionAllowed()) return frame();
      window.clearInterval(timer);
      delete node.dataset.code;
    }, 42);
    return () => { window.clearInterval(timer); delete node.dataset.code; };
  }, [text, block]);
  return <span className={block ? "wb-decode wb-decode-block" : "wb-decode"}>
    {children ?? <span>{text}</span>}<span aria-hidden="true" ref={ref} />
  </span>;
}

export function ProgressButton({ children, label, fraction, disabled, run, className }: {
  children: ReactNode; label: string; fraction?: number; disabled?: boolean; run: () => void; className: string;
}) {
  const running = !!label;
  const percent = fraction == null || !Number.isFinite(fraction) ? null : Math.round(Math.max(0, Math.min(fraction, 1)) * 100);
  return <button type="button" className={className + " wb-job"} aria-busy={running}
    disabled={disabled || running} onClick={run}>
    {running && <span aria-hidden="true" className="wb-job-fill" data-indeterminate={percent === null || undefined}
      style={{ width: percent === null ? "40%" : percent + "%" }} />}
    <span className="wb-job-content">{running ? label : children}</span>
  </button>;
}

const holdMs = 1000;

export function HoldButton({ children, onDelete, disabled, label, className = "" }: {
  children: ReactNode; onDelete: () => void; label?: string; disabled?: boolean; className?: string;
}) {
  const hint = useId();
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const press = useRef<{ id: number; start: number; timer: number } | null>(null);
  const outcome = useRef<"confirm" | "delete" | "cancel">("confirm");

  function stop() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
    outcome.current = "cancel";
    button.current?.removeAttribute("data-hold");
  }
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") stop(); };
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", stop);
    return () => {
      stop();
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", stop);
    };
  }, [disabled]);

  return <>
    <button type="button" className={className + " wb-hold"} ref={button} disabled={disabled}
      style={{ "--hold-time": holdMs + "ms" } as CSSProperties}
      aria-label={label} aria-describedby={hint} title="Hold for one second or click to confirm"
      onContextMenu={e => { if (press.current) e.preventDefault(); }}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        stop();
        const el = e.currentTarget;
        el.setPointerCapture?.(e.pointerId);
        el.dataset.hold = "waiting";
        press.current = { id: e.pointerId, start: performance.now(),
          timer: window.setTimeout(() => { el.dataset.hold = "ready"; }, holdMs) };
      }}
      onPointerMove={e => {
        if (press.current?.id !== e.pointerId) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) stop();
      }}
      onPointerUp={e => {
        if (press.current?.id !== e.pointerId) return;
        const elapsed = performance.now() - press.current.start;
        const rect = e.currentTarget.getBoundingClientRect();
        const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
        stop();
        if (!inside) return;
        if (elapsed >= holdMs) outcome.current = "delete";
        else if (elapsed < 300) outcome.current = "confirm";
      }}
      onBlur={stop} onPointerCancel={stop} onLostPointerCapture={() => { if (press.current) stop(); }}
      onClick={e => {
        const action = e.detail === 0 ? "confirm" : outcome.current;
        stop();
        if (action === "delete") onDelete();
        if (action === "confirm") dialog.current?.showModal();
      }}>
      <span className="wb-hold-label">{children}</span>
      <span className="wb-hold-hint" aria-hidden="true" />
    </button>
    <span className="sr-only" id={hint}>Hold for one second and release, or activate to review and confirm.</span>
    <dialog ref={dialog} aria-label="Confirm deletion" className="wb-delete-dialog">
      <strong>{label ?? children}?</strong>
      <p>This action can’t be undone.</p>
      <div>
        <button type="button" className="wb-button" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" disabled={disabled} className="wb-button" onClick={() => {
          dialog.current?.close();
          onDelete();
        }}>Confirm deletion</button>
      </div>
    </dialog>
  </>;
}
