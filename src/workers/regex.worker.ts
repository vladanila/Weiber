export interface RegexWorkerRequest {
  pattern: string;
  flags: string;
  text: string;
  replacement: string;
}

export interface RegexMatchItem {
  index: number;
  end: number;
  match: string;
  captures: string[];
  namedGroups: Record<string, string> | null;
}

export interface RegexWorkerResponse {
  ok: true;
  totalCount: number;
  matches: RegexMatchItem[];
  replacedText: string;
}

export interface RegexWorkerError {
  ok: false;
  error: string;
}

const MAX_DISPLAY_MATCHES = 300;

self.onmessage = (event: MessageEvent<RegexWorkerRequest>) => {
  const { pattern, flags, text, replacement } = event.data;
  if (!pattern) {
    const empty: RegexWorkerResponse = {
      ok: true,
      totalCount: 0,
      matches: [],
      replacedText: text,
    };
    self.postMessage(empty);
    return;
  }

  try {
    const regex = new RegExp(pattern, flags);
    const matches: RegexMatchItem[] = [];
    let totalCount = 0;

    if (regex.global) {
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        totalCount += 1;
        if (matches.length < MAX_DISPLAY_MATCHES) {
          matches.push({
            index: m.index,
            end: m.index + m[0].length,
            match: m[0],
            captures: m.slice(1).map((c) => c ?? ""),
            namedGroups: m.groups ? { ...m.groups } : null,
          });
        }
        if (m[0].length === 0) {
          regex.lastIndex += 1;
        }
      }
    } else {
      const m = regex.exec(text);
      if (m) {
        totalCount = 1;
        matches.push({
          index: m.index,
          end: m.index + m[0].length,
          match: m[0],
          captures: m.slice(1).map((c) => c ?? ""),
          namedGroups: m.groups ? { ...m.groups } : null,
        });
      }
    }

    const replaceRegex = new RegExp(pattern, flags);
    const replacedText = text.replace(replaceRegex, replacement);

    const okResp: RegexWorkerResponse = {
      ok: true,
      totalCount,
      matches,
      replacedText,
    };
    self.postMessage(okResp);
  } catch (err) {
    const errResp: RegexWorkerError = {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid regular expression",
    };
    self.postMessage(errResp);
  }
};
