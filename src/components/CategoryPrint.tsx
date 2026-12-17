import type { CategoryId } from "@/data/catalog";

const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";

// Positions refer to square cells, read from left to right in each sheet.
const sheets = { collection: 3, objects: 2, shortcuts: 3 } as const;
const prints: Record<CategoryId, [keyof typeof sheets, number]> = {
  images: ["collection", 0],
  pdf: ["collection", 1],
  developer: ["collection", 2],
  media: ["collection", 3],
  files: ["collection", 4],
  text: ["collection", 5],
  data: ["objects", 0],
  design: ["objects", 1],
  security: ["objects", 2],
  utilities: ["objects", 3],
};

const covers = new Map([
  ["image-convert", 0], ["image-crop", 1], ["image-resize", 2],
  ["photo-editor", 3], ["zip-studio", 4], ["pdf-compress", 5],
]);

export function CategoryPrint({ id, slug }: { id: CategoryId; slug?: string }) {
  const cell = slug ? covers.get(slug) : undefined;
  const [sheet, index] = cell === undefined ? prints[id] : ["shortcuts", cell] as const;
  const columns = sheets[sheet];
  const left = (index % columns) / (columns - 1);
  const top = Math.floor(index / columns);
  return (
    <span aria-hidden="true" className="wb-art wb-print" data-print={id}>
      <span style={{
        backgroundImage: `url("${base}/prints/${sheet}.webp")`,
        backgroundSize: `${columns * 100}% 200%`,
        backgroundPosition: `${left * 100}% ${top * 100}%`,
      }} />
    </span>
  );
}
