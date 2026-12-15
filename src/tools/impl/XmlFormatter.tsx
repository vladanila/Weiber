"use client";

import { Code2, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

function formatXml(xml: string, minify: boolean): { text: string; error: string | null } {
  const trimmed = xml.trim();
  if (!trimmed) return { text: "", error: null };
  const doc = new DOMParser().parseFromString(trimmed, "application/xml");
  const errNode = doc.querySelector("parsererror");
  if (errNode) {
    return { text: "", error: errNode.textContent?.trim() || "Invalid XML syntax" };
  }
  if (minify) {
    return { text: trimmed.replace(/>\s+</g, "><"), error: null };
  }
  const tokens = trimmed.replace(/>\s+</g, "><").replace(/(>)(<)(\/*)/g, "$1\n$2$3").split("\n");
  let pad = 0;
  const lines = tokens.map((node) => {
    let indent = 0;
    if (node.match(/^<\/\w/)) {
      pad = Math.max(0, pad - 1);
    } else if (node.match(/^<\w[^>]*[^/]>.*$/) && !node.includes("</")) {
      indent = 1;
    }
    const line = `${"  ".repeat(pad)}${node}`;
    pad += indent;
    return line;
  });
  return { text: lines.join("\n"), error: null };
}

export default function XmlFormatter({ notify }: ToolComponentProps) {
  const [xml, setXml] = useState(`<studio name="Weiber"><tools count="120"><category>Developer</category><local>true</local></tools></studio>`);
  const [minify, setMinify] = useState(false);

  const result = useMemo(() => formatXml(xml, minify), [xml, minify]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Code2 className="size-4 text-[var(--accent)]" />
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMinify(false)}
              className={`rounded-lg px-3 py-1 font-medium ${
                !minify ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              Format XML
            </button>
            <button
              type="button"
              onClick={() => setMinify(true)}
              className={`rounded-lg px-3 py-1 font-medium ${
                minify ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              Minify
            </button>
          </div>
        </div>

        <button
          type="button"
          disabled={!result.text}
          onClick={async () => {
            const ok = await copyToClipboard(result.text);
            notify(ok ? "Copied XML" : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] disabled:opacity-45"
        >
          <Copy className="size-3.5" />
          <span>Copy XML</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={xml}
          onChange={(e) => setXml(e.target.value)}
          rows={10}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={result.error ? `XML Error: ${result.error}` : result.text}
          rows={10}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
