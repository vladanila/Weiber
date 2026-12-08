export type HashAlgorithm = "SHA-256" | "SHA-384" | "SHA-512" | "SHA-1";
export type DigestFormat = "hex-lower" | "hex-upper" | "base64";

export const HASH_ALGORITHMS: HashAlgorithm[] = [
  "SHA-256",
  "SHA-384",
  "SHA-512",
  "SHA-1",
];

export interface DigestSet {
  "SHA-256": string;
  "SHA-384": string;
  "SHA-512": string;
  "SHA-1": string;
}

function bufferToHex(buffer: ArrayBuffer, uppercase: boolean): string {
  const bytes = new Uint8Array(buffer);
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const hex = bytes[i].toString(16).padStart(2, "0");
    parts.push(uppercase ? hex.toUpperCase() : hex);
  }
  return parts.join("");
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function formatDigestBuffer(
  buffer: ArrayBuffer,
  format: DigestFormat
): string {
  if (format === "base64") return bufferToBase64(buffer);
  return bufferToHex(buffer, format === "hex-upper");
}

export async function computeRawDigests(
  buffer: ArrayBuffer
): Promise<Record<HashAlgorithm, ArrayBuffer>> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Web Crypto SubtleCrypto is unavailable in this context");
  }
  const results = await Promise.all(
    HASH_ALGORITHMS.map(async (alg) => [alg, await crypto.subtle.digest(alg, buffer)] as const)
  );
  return Object.fromEntries(results) as Record<HashAlgorithm, ArrayBuffer>;
}

export function formatDigestMap(
  rawMap: Record<HashAlgorithm, ArrayBuffer>,
  format: DigestFormat
): DigestSet {
  return {
    "SHA-256": formatDigestBuffer(rawMap["SHA-256"], format),
    "SHA-384": formatDigestBuffer(rawMap["SHA-384"], format),
    "SHA-512": formatDigestBuffer(rawMap["SHA-512"], format),
    "SHA-1": formatDigestBuffer(rawMap["SHA-1"], format),
  };
}

export function matchExpectedChecksum(
  rawMap: Record<HashAlgorithm, ArrayBuffer>,
  expected: string
): HashAlgorithm | null {
  const cleaned = expected.trim();
  if (!cleaned) return null;
  const cleanedLower = cleaned.toLowerCase();

  for (const alg of HASH_ALGORITHMS) {
    const buf = rawMap[alg];
    const hex = bufferToHex(buf, false);
    if (hex === cleanedLower) return alg;
    const b64 = bufferToBase64(buf);
    if (b64 === cleaned) return alg;
  }
  return null;
}
