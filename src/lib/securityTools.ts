const WORDLIST = [
  "amber", "anchor", "apple", "arctic", "atlas", "badge", "bamboo", "beacon",
  "birch", "bison", "bloom", "breeze", "bridge", "brook", "canyon", "cedar",
  "cipher", "clover", "cobalt", "comet", "coral", "crane", "crest", "crystal",
  "cypress", "delta", "drift", "dune", "eagle", "ember", "emerald", "falcon",
  "fern", "fjord", "flame", "flora", "forest", "fossil", "frost", "galaxy",
  "garden", "glacier", "granite", "grove", "harbor", "haven", "hazel", "horizon",
  "indigo", "island", "jasper", "juniper", "karma", "kestrel", "lagoon", "lantern",
  "laurel", "ledger", "lemon", "lichen", "linden", "lotus", "lunar", "magnet",
  "maple", "marble", "meadow", "mercury", "meteor", "mineral", "mirror", "mist",
  "monarch", "moss", "nebula", "nectar", "noble", "nomad", "north", "oak",
  "oasis", "ocean", "olive", "omega", "onyx", "opal", "orbit", "orchid",
  "osprey", "otter", "pacific", "palm", "panther", "paper", "pebble", "pelican",
  "pepper", "petal", "phoenix", "pine", "planet", "plaza", "plume", "polar",
  "prism", "pulse", "quartz", "quest", "radius", "rain", "raven", "redwood",
  "reef", "ridge", "ripple", "river", "robin", "rocket", "saffron", "sage",
  "sail", "salmon", "sand", "sapphire", "saturn", "scarlet", "sculpt", "sequoia",
  "shadow", "shell", "shield", "sierra", "signal", "silver", "slate", "solstice",
  "sonar", "spark", "spruce", "star", "stone", "stream", "summit", "sunset",
  "tempo", "thistle", "thunder", "tiger", "timber", "topaz", "torch", "trail",
  "trident", "tundra", "tunnel", "umbra", "valley", "velvet", "vertex", "vessel",
  "violet", "vista", "voyage", "walnut", "wave", "whisper", "willow", "winter",
  "wren", "zenith", "zephyr", "zinc",
];

function secureRandomInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

export function generateCharacterPassword(options: {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): { password: string; entropyBits: number } {
  let upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let lower = "abcdefghijkmnopqrstuvwxyz";
  let nums = "23456789";
  if (!options.excludeAmbiguous) {
    upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    lower = "abcdefghijklmnopqrstuvwxyz";
    nums = "0123456789";
  }
  const syms = "!@#$%^&*-_=+?";

  let charset = "";
  const required: string[] = [];
  if (options.uppercase) {
    charset += upper;
    required.push(upper[secureRandomInt(upper.length)]);
  }
  if (options.lowercase) {
    charset += lower;
    required.push(lower[secureRandomInt(lower.length)]);
  }
  if (options.numbers) {
    charset += nums;
    required.push(nums[secureRandomInt(nums.length)]);
  }
  if (options.symbols) {
    charset += syms;
    required.push(syms[secureRandomInt(syms.length)]);
  }
  if (!charset) {
    charset = lower;
    required.push(lower[secureRandomInt(lower.length)]);
  }

  const len = Math.max(required.length, Math.min(128, options.length));
  const chars = [...required];
  while (chars.length < len) {
    chars.push(charset[secureRandomInt(charset.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  const entropyBits = Math.round(len * Math.log2(charset.length));
  return { password: chars.join(""), entropyBits };
}

export function generateDicewarePassphrase(options: {
  wordCount: number;
  separator: string;
  capitalize: boolean;
  appendDigit: boolean;
}): { passphrase: string; entropyBits: number } {
  const count = Math.max(2, Math.min(12, options.wordCount));
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    let w = WORDLIST[secureRandomInt(WORDLIST.length)];
    if (options.capitalize) w = w[0].toUpperCase() + w.slice(1);
    words.push(w);
  }
  let passphrase = words.join(options.separator);
  if (options.appendDigit) {
    passphrase += `${options.separator}${secureRandomInt(90) + 10}`;
  }
  const entropyBits = Math.round(
    count * Math.log2(WORDLIST.length) + (options.appendDigit ? 6.5 : 0)
  );
  return { passphrase, entropyBits };
}

const TRACKING_PARAM_PATTERNS = [
  /^utm_/i,
  /^fbclid$/i,
  /^gclid$/i,
  /^gbraid$/i,
  /^wbraid$/i,
  /^dclid$/i,
  /^msclkid$/i,
  /^mc_cid$/i,
  /^mc_eid$/i,
  /^igshid$/i,
  /^_hsenc$/i,
  /^_hsmi$/i,
  /^hsctatracking$/i,
  /^vero_id$/i,
  /^oly_/i,
  /^mkt_tok$/i,
  /^si$/i,
  /^yclid$/i,
  /^ref_src$/i,
  /^ref_url$/i,
];

export interface CleanedUrlResult {
  original: string;
  cleaned: string;
  removedParams: Array<{ key: string; value: string }>;
  keptParams: Array<{ key: string; value: string }>;
  valid: boolean;
}

export function cleanTrackingUrl(rawInput: string): CleanedUrlResult {
  const trimmed = rawInput.trim();
  try {
    const url = new URL(trimmed);
    const removedParams: Array<{ key: string; value: string }> = [];
    const keptParams: Array<{ key: string; value: string }> = [];
    const nextParams = new URLSearchParams();

    url.searchParams.forEach((value, key) => {
      if (TRACKING_PARAM_PATTERNS.some((rx) => rx.test(key))) {
        removedParams.push({ key, value });
      } else {
        keptParams.push({ key, value });
        nextParams.append(key, value);
      }
    });

    url.search = nextParams.toString();
    return {
      original: trimmed,
      cleaned: url.toString(),
      removedParams,
      keptParams,
      valid: true,
    };
  } catch {
    return {
      original: trimmed,
      cleaned: trimmed,
      removedParams: [],
      keptParams: [],
      valid: false,
    };
  }
}
