export function getCryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

export function convertIntegerBase(
  input: string,
  fromBase: 2 | 8 | 10 | 16
): {
  valid: boolean;
  dec: string;
  hex: string;
  bin: string;
  oct: string;
} {
  const cleaned = input.trim().replace(/^0x/i, "").replace(/^0b/i, "").replace(/^0o/i, "");
  if (!cleaned) {
    return { valid: false, dec: "0", hex: "0", bin: "0", oct: "0" };
  }
  const validators: Record<number, RegExp> = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^\d+$/,
    16: /^[0-9a-fA-F]+$/,
  };
  if (!validators[fromBase].test(cleaned)) {
    return { valid: false, dec: "—", hex: "—", bin: "—", oct: "—" };
  }
  const parsed = Number.parseInt(cleaned, fromBase);
  if (!Number.isSafeInteger(parsed)) {
    return { valid: false, dec: "Overflow", hex: "—", bin: "—", oct: "—" };
  }
  return {
    valid: true,
    dec: parsed.toString(10),
    hex: parsed.toString(16).toUpperCase(),
    bin: parsed.toString(2),
    oct: parsed.toString(8),
  };
}

export function formatDurationCompact(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function reduceAspectRatio(w: number, h: number): string {
  const wi = Math.max(1, Math.round(w));
  const hi = Math.max(1, Math.round(h));
  let a = wi;
  let b = hi;
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return `${wi / a}:${hi / a}`;
}
