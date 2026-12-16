import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  return {
    name: "Weiber — Everyday browser tools",
    short_name: "Weiber",
    description:
      "Privacy-first browser utility studio. Everything runs locally in your browser.",
    start_url: `${basePath}/`,
    id: `${basePath}/`,
    scope: `${basePath}/`,
    shortcuts: [
      { name: "All tools", url: `${basePath}/tools/` },
      { name: "Workflows", url: `${basePath}/workflows/` },
      { name: "Recent and drafts", url: `${basePath}/recent/` },
    ],
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#103cff",
    icons: [
      {
        src: `${basePath}/icon.svg`,
        sizes: "any",
        type: "image/svg+xml",
      },
      { src: `${basePath}/app-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${basePath}/app-512.png`, sizes: "512x512", type: "image/png" },
    ],
  };
}
