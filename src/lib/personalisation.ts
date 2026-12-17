export function parseAccent(value: unknown) {
  return typeof value === "string" && /^#[a-f\d]{6}$/i.test(value) ? value.toLowerCase() : undefined;
}

function luminance(rgb: number[]) {
  return rgb.reduce((sum, byte, i) => {
    const c = byte / 255;
    const linear = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
    return sum + linear * [.2126, .7152, .0722][i];
  }, 0);
}

// Maintain contrast against the canvas, raised surfaces and button lettering.
export function accentPalette(value: unknown, dark: boolean) {
  const hex = parseAccent(value);
  if (!hex) return null;
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (amount: number) => rgb.map((v) => Math.round(v + ((dark ? 255 : 0) - v) * amount));
  let color = rgb;
  for (let i = 1; i <= 100 && (dark ? luminance(color) < .37 : luminance(color) > .145); i++) {
    color = mix(i / 100);
  }
  return "rgb(" + color.join(" ") + ")";
}

export function movePin(order: string[], slug: string, target: string) {
  const from = order.indexOf(slug);
  const to = order.indexOf(target);
  if (from < 0 || to < 0 || from === to) return order;
  const next = [...order];
  next.splice(from, 1);
  next.splice(to, 0, slug);
  return next;
}
