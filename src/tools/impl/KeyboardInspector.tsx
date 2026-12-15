"use client";

import { Keyboard } from "lucide-react";
import { useEffect, useState } from "react";

interface KeyRecord {
  key: string;
  code: string;
  keyCode: number;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
}

export default function KeyboardInspector() {
  const [last, setLast] = useState<KeyRecord | null>(null);
  const [log, setLog] = useState<KeyRecord[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const rec: KeyRecord = {
        key: e.key === " " ? "Space" : e.key,
        code: e.code,
        keyCode: e.keyCode,
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey,
        meta: e.metaKey,
      };
      setLast(rec);
      setLog((prev) => [rec, ...prev].slice(0, 8));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-6">
      <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 p-6 text-center">
        <Keyboard className="size-7 text-[var(--accent)]" />
        {last ? (
          <div className="mt-3 space-y-2">
            <p className="font-[family-name:var(--font-mono)] text-3xl font-bold text-[var(--text-primary)]">
              {last.key}
            </p>
            <p className="font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)]">
              code: {last.code} · keyCode: {last.keyCode}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Press any key on your keyboard to inspect its DOM KeyboardEvent properties.
          </p>
        )}
      </div>

      {last && (
        <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold">
          {[
            { label: "Ctrl", active: last.ctrl },
            { label: "Shift", active: last.shift },
            { label: "Alt", active: last.alt },
            { label: "Meta", active: last.meta },
          ].map((m) => (
            <div
              key={m.label}
              className={`rounded-xl border py-2 ${
                m.active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
              }`}
            >
              {m.label}
            </div>
          ))}
        </div>
      )}

      {log.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {log.map((item, idx) => (
            <span
              key={`${item.code}-${idx}`}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-primary)]"
            >
              {item.key} ({item.code})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
