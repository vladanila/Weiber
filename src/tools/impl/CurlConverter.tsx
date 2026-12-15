"use client";

import { Copy, Terminal } from "lucide-react";
import { useMemo, useState } from "react";
import { copyToClipboard } from "@/lib/browser";
import type { ToolComponentProps } from "@/tools/types";

type TargetLang = "fetch" | "axios" | "python" | "go";

function parseCurl(cmd: string) {
  const urlMatch = cmd.match(/https?:\/\/[^\s'"]+/i);
  const url = urlMatch ? urlMatch[0] : "https://api.example.com/data";
  const methodMatch = cmd.match(/(?:-X|--request)\s+['"]?([A-Z]+)['"]?/i);
  const dataMatch = cmd.match(/(?:-d|--data|--data-raw)\s+(['"])([\s\S]*?)\1/);
  const method = methodMatch ? methodMatch[1].toUpperCase() : dataMatch ? "POST" : "GET";
  const headers: Record<string, string> = {};
  const headerRe = /(?:-H|--header)\s+(['"])(.*?)\1/g;
  let m: RegExpExecArray | null;
  while ((m = headerRe.exec(cmd)) !== null) {
    const idx = m[2].indexOf(":");
    if (idx > 0) {
      headers[m[2].slice(0, idx).trim()] = m[2].slice(idx + 1).trim();
    }
  }
  return { url, method, headers, body: dataMatch ? dataMatch[2] : null };
}

export default function CurlConverter({ notify }: ToolComponentProps) {
  const [curlText, setCurlText] = useState(
    `curl -X POST https://httpbin.org/post -H "Content-Type: application/json" -H "Authorization: Bearer token123" -d '{"hello":"weiber"}'`
  );
  const [lang, setLang] = useState<TargetLang>("fetch");

  const code = useMemo(() => {
    const { url, method, headers, body } = parseCurl(curlText);
    if (lang === "fetch") {
      return `const res = await fetch(${JSON.stringify(url)}, ${JSON.stringify(
        { method, headers, ...(body ? { body } : {}) },
        null,
        2
      )});\nconst data = await res.json();`;
    }
    if (lang === "axios") {
      return `const { data } = await axios(${JSON.stringify(
        { url, method, headers, ...(body ? { data: body } : {}) },
        null,
        2
      )});`;
    }
    if (lang === "python") {
      return `import requests\n\nres = requests.request(\n  ${JSON.stringify(method)},\n  ${JSON.stringify(url)},\n  headers=${JSON.stringify(headers, null, 2)},\n  data=${JSON.stringify(body ?? "")}\n)\nprint(res.text)`;
    }
    return `req, _ := http.NewRequest(${JSON.stringify(method)}, ${JSON.stringify(url)}, ${
      body ? `strings.NewReader(${JSON.stringify(body)})` : "nil"
    })\nclient := &http.Client{}\nresp, _ := client.Do(req)`;
  }, [curlText, lang]);

  return (
    <div className="studio-card space-y-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="size-4 text-[var(--accent)]" />
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
            {(["fetch", "axios", "python", "go"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setLang(t)}
                className={`rounded-lg px-3 py-1 font-semibold capitalize ${
                  lang === t ? "bg-[var(--bg-surface)] text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await copyToClipboard(code);
            notify(ok ? `Copied ${lang} snippet` : "Clipboard unavailable", ok ? "success" : "warn");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-contrast)]"
        >
          <Copy className="size-3.5" />
          <span>Copy Code</span>
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <textarea
          value={curlText}
          onChange={(e) => setCurlText(e.target.value)}
          rows={10}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
        <textarea
          readOnly
          value={code}
          rows={10}
          spellCheck={false}
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 font-[family-name:var(--font-mono)] text-xs"
        />
      </div>
    </div>
  );
}
