import type { CategoryId } from "@/data/catalog";

// Small monochrome mask. The page supplies the user's accent, including dark mode.
const marks: Record<CategoryId, string> = {
  images: "M42 52l9-11 7 7 5-5 9 9H42ZM64 37a3 3 0 1 0 0-.1",
  pdf: "M44 34h24M44 41h24M44 48h16M44 55h10",
  data: "M43 33h26v22H43zM43 40h26M43 47h26M52 33v22",
  developer: "M49 36l-8 8 8 8M63 36l8 8-8 8M59 32l-6 24",
  text: "M43 37v-4h26v4M56 33v22M50 55h12",
  design: "M56 29l16 15-16 15-16-15zM56 29v30M40 44h32",
  media: "M40 41v6M46 35v18M52 39v10M58 31v26M64 36v16M70 41v6",
  security: "M44 35l12-5 12 5c0 13-3 18-12 23-9-5-12-10-12-23ZM51 43l4 4 6-7",
  files: "M41 36h10l4 4h16v15H41zM41 44h30",
  utilities: "M42 37h10M47 32v10M61 37h10M43 48l8 8M51 48l-8 8M61 50h10M61 55h10",
};

function artwork(mark: string) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 88">' +
    '<g transform="rotate(-16 56 44)"><rect x="22" y="13" width="51" height="59" rx="8" opacity=".13"/></g>' +
    '<g transform="rotate(12 56 44)"><rect x="40" y="11" width="49" height="62" rx="8" opacity=".23"/></g>' +
    '<g fill="none" stroke="black" stroke-linejoin="round" stroke-linecap="round">' +
    '<rect x="32" y="16" width="48" height="58" rx="8" stroke-width="2.2"/>' +
    '<path stroke-width="2.7" d="' + mark + '"/>' +
    '<path stroke-width="2" d="M94 8v10m-5-5h10M10 58v6m-3-3h6M93 66l5 5M18 17l-5-5"/></g></svg>';
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

const masks = new Map(Object.entries(marks).map(([id, mark]) => [id, artwork(mark)]));
export const emptyArtwork = (id: CategoryId) => masks.get(id);
