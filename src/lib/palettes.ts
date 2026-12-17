export const palettes = [
  { name: "Classic", mode: "light", canvas: "#ffffff", surface: "#f5f5f7", accent: "#103cff" },
  { name: "Midnight", mode: "dark", canvas: "#040711", surface: "#121a2d", accent: "#88b9ff" },
  { name: "Graphite", mode: "dark", canvas: "#141517", surface: "#26282c", accent: "#ced4dc" },
  { name: "Paper", mode: "light", canvas: "#faf6ee", surface: "#ede7db", accent: "#453b32" },
  { name: "Sage", mode: "light", canvas: "#f5f9f1", surface: "#e3eddf", accent: "#286148" },
  { name: "Lavender", mode: "light", canvas: "#f9f7ff", surface: "#eee9fb", accent: "#6347af" },
] as const;

export function paletteFor(name: unknown) {
  return palettes.find(item => item.name === name);
}
