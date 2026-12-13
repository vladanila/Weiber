import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  return {
    name: "Weiber — Local-First Browser Studio",
    short_name: "Weiber",
    description:
      "Privacy-first browser utility studio. Everything runs locally in your browser.",
    start_url: `${basePath}/`,
    display: "standalone",
    background_color: "#0B0D12",
    theme_color: "#0B0D12",
    icons: [
      {
        src: `${basePath}/icon.svg`,
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
