"use client";

import { WorkspaceSplit } from "@/components/WorkspaceSplit";

import { DraftBar } from "@/components/DraftRecovery";
import { parseSettings } from "@/components/ToolSettings";

import {
  Bold,
  Code,
  Copy,
  Download,
  FileUp,
  Heading2,
  Italic,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { copyToClipboard, downloadText } from "@/lib/browser";
import { renderSanitizedMarkdown } from "@/lib/markdownTools";
import type { ToolComponentProps } from "@/tools/types";

type MdView = "split" | "write" | "preview" | "html";

const SAMPLE_MARKDOWN = `# Weiber Markdown Studio

Write **clean Markdown** with a *sanitized* live preview—everything stays inside your browser tab.

## Privacy Guarantees
- [x] Zero server uploads
- [x] Scripts & inline handlers stripped
- [x] Remote images blocked by default

> Tip: Toggle **Block remote images** off if you explicitly want to load external \`https://\` images.

![Blocked external preview](https://example.com/banner.png)

| Feature | Engine | Status |
| :--- | :--- | :--- |
| Markdown Parser | Pure TypeScript | Ready |
| HTML Sanitizer | Zero-script escape | Ready |

\`\`\`ts
export const localOnly = true;
\`\`\`
`;

export default function MarkdownStudio({
  tool,
  stagedInput,
  onClearStagedInput,
  onRecordFile,
  notify,
}: ToolComponentProps) {
  const [markdown, setMarkdown] = useState<string>(() =>
    stagedInput?.mode === "text" && stagedInput.text
      ? stagedInput.text
      : SAMPLE_MARKDOWN
  );
  const [viewMode, setViewMode] = useState<MdView>("split");
  const [blockRemoteImages, setBlockRemoteImages] = useState(true);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(
    stagedInput?.mode === "file" ? stagedInput.name : null
  );

  const fileRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (stagedInput?.mode !== "file" || !stagedInput.file) return;
    let active = true;
    const file = stagedInput.file;
    void file.text().then((content) => {
      if (!active) return;
      setMarkdown(content);
      setLoadedFileName(file.name);
      onClearStagedInput();
    });
    return () => {
      active = false;
    };
  }, [onClearStagedInput, stagedInput]);

  const rendered = useMemo(
    () => renderSanitizedMarkdown(markdown, { blockRemoteImages }),
    [markdown, blockRemoteImages]
  );

  const insertSnippet = (before: string, after = "", placeholder = "text") => {
    const el = editorRef.current;
    if (!el) {
      setMarkdown((prev) => `${prev}\n${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart ?? markdown.length;
    const end = el.selectionEnd ?? markdown.length;
    const selected = markdown.slice(start, end) || placeholder;
    const next =
      markdown.slice(0, start) + before + selected + after + markdown.slice(end);
    setMarkdown(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleLoadFile = (file: File) => {
    onRecordFile(file, tool.slug);
    void file.text().then((content) => {
      setMarkdown(content);
      setLoadedFileName(file.name);
      notify(`Loaded ${file.name} locally`, "success");
    });
  };

  const handleCopy = async (kind: "md" | "html") => {
    const payload = kind === "html" ? rendered.html : markdown;
    const ok = await copyToClipboard(payload);
    notify(
      ok ? `Copied ${kind.toUpperCase()} output` : "Copy failed",
      ok ? "success" : "warn"
    );
  };

  const handleExportHtml = () => {
    const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Exported Markdown</title>
<style>body{max-width:740px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif;line-height:1.65;color:#111}pre{background:#f4f4f5;padding:14px;border-radius:8px;overflow:auto}code{font-family:monospace}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d4d4d8;padding:8px;text-align:left}</style>
</head>
<body>
${rendered.html}
</body>
</html>`;
    downloadText(doc, "document.html", "text/html;charset=utf-8");
    notify("Exported document.html", "success");
  };

  return (
    <div className="studio-card overflow-hidden rounded-3xl">
      <DraftBar scope="markdown-studio" value={{ markdown, viewMode }}
        parse={(raw) => parseSettings({ markdown, viewMode }, { viewMode: ["split", "write", "preview", "html"] }, raw)}
        apply={(draft) => {
          setMarkdown(draft.markdown);
          setViewMode(draft.viewMode);
          setLoadedFileName(null);
          setBlockRemoteImages(true);
        }} />
      <input
        ref={fileRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLoadFile(f);
        }}
      />

      {/* Top Toolbar */}
      <div data-workspace-bar className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-3 sm:px-6">
        <div
          role="tablist"
          aria-label="Markdown view mode"
          className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: "split", label: "Split" },
              { id: "write", label: "Write" },
              { id: "preview", label: "Preview" },
              { id: "html", label: "HTML" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={viewMode === tab.id}
              onClick={() => setViewMode(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === tab.id
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <FileUp className="size-3.5" />
            <span>Open .md</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMarkdown(SAMPLE_MARKDOWN);
              setLoadedFileName(null);
              notify("Loaded sample Markdown", "info");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Sparkles className="size-3.5 text-[var(--amber)]" />
            <span>Sample</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy(viewMode === "html" ? "html" : "md")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Copy className="size-3.5 text-[var(--accent)]" />
            <span>{viewMode === "html" ? "Copy HTML" : "Copy MD"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadText(markdown, loadedFileName || "notes.md", "text/markdown;charset=utf-8");
              notify("Exported notes.md", "success");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <Download className="size-3.5" />
            <span>.md</span>
          </button>

          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
          >
            <Download className="size-3.5" />
            <span>Export HTML</span>
          </button>
        </div>
      </div>

      {/* Formatting & Privacy Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => insertSnippet("## ", "", "Heading")}
            title="Heading 2"
            className="rounded-lg border border-transparent p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Heading2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("**", "**", "bold")}
            title="Bold"
            className="rounded-lg border border-transparent p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Bold className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("*", "*", "italic")}
            title="Italic"
            className="rounded-lg border border-transparent p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Italic className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("`", "`", "code")}
            title="Inline code"
            className="rounded-lg border border-transparent p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <Code className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet("- [ ] ", "", "Task item")}
            title="Task list item"
            className="rounded-lg border border-transparent p-1.5 text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <ListChecks className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setMarkdown("")}
            title="Clear document"
            className="ml-1 rounded-lg border border-transparent p-1.5 text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:text-[var(--rose)]"
          >
            <Trash2 className="size-4" />
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={blockRemoteImages}
            onChange={(e) => setBlockRemoteImages(e.target.checked)}
            className="size-3.5 accent-[var(--accent)]"
          />
          <span>Block remote images</span>
          {rendered.blockedRemoteImages > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--amber)]">
              <ShieldAlert className="size-3" />
              {rendered.blockedRemoteImages} blocked
            </span>
          )}
        </label>
      </div>

      {/* Editor & Preview Panes */}
      <WorkspaceSplit initial={50} single={viewMode !== "split"} className="min-h-[420px]">
        {(viewMode === "split" || viewMode === "write") && (
          <div
            className={`flex flex-col p-4 sm:p-5 ${
              viewMode === "split"
                ? "border-b border-[var(--border-subtle)] lg:border-b-0 lg:border-r"
                : ""
            }`}
          >
            <textarea
              ref={editorRef}
              aria-label="Markdown source editor"
              rows={16}
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Write Markdown here…"
              className="min-h-[380px] w-full flex-1 resize-y rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        )}

        <>
          {(viewMode === "split" || viewMode === "preview") && (
            <div className="max-h-[460px] overflow-y-auto p-5 sm:p-6">
              <div
                aria-label="Sanitized Markdown preview"
                className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)] [&_h1]:font-[family-name:var(--font-display)] [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[var(--text-primary)] [&_h2]:mt-5 [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-[var(--text-primary)] [&_h3]:font-bold [&_h3]:text-[var(--text-primary)] [&_strong]:font-semibold [&_strong]:text-[var(--text-primary)] [&_a]:text-[var(--accent)] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--accent)] [&_blockquote]:pl-3.5 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_.md-task]:list-none [&_.md-task]:-ml-5 [&_.md-task]:flex [&_.md-task]:items-center [&_.md-task]:gap-2 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-[var(--border-subtle)] [&_pre]:bg-[var(--bg-elevated)] [&_pre]:p-3.5 [&_pre]:font-[family-name:var(--font-mono)] [&_pre]:text-xs [&_.md-inline-code]:rounded [&_.md-inline-code]:bg-[var(--bg-elevated)] [&_.md-inline-code]:px-1.5 [&_.md-inline-code]:py-0.5 [&_.md-inline-code]:font-[family-name:var(--font-mono)] [&_.md-inline-code]:text-xs [&_.md-inline-code]:text-[var(--accent)] [&_.md-blocked]:inline-block [&_.md-blocked]:rounded-md [&_.md-blocked]:border [&_.md-blocked]:border-[var(--amber)]/40 [&_.md-blocked]:bg-[var(--amber-soft)] [&_.md-blocked]:px-2 [&_.md-blocked]:py-0.5 [&_.md-blocked]:font-[family-name:var(--font-mono)] [&_.md-blocked]:text-xs [&_.md-blocked]:text-[var(--amber)] [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--bg-elevated)] [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-3 [&_td]:py-2"
                dangerouslySetInnerHTML={{ __html: rendered.html }}
              />
            </div>
          )}

          {viewMode === "html" && (
            <div className="p-5 sm:p-6">
              <pre className="max-h-[400px] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--text-primary)]">
                {rendered.html}
              </pre>
            </div>
          )}
        </>
      </WorkspaceSplit>

      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-6 py-2.5 text-xs">
        <span className="font-[family-name:var(--font-mono)] font-medium text-[var(--accent)]">
          {rendered.metrics.words} words · {rendered.metrics.lines} lines ·{" "}
          {rendered.metrics.readingMinutes} min read
        </span>
        <span className="text-[var(--text-muted)]">
          Sanitized client-side · 0 bytes uploaded
        </span>
      </div>
    </div>
  );
}
