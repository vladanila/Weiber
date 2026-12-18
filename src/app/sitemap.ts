import { deployment } from "@/lib/site";
import type { MetadataRoute } from "next";
import { CATEGORIES, TOOLS } from "@/data/catalog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { baseUrl } = deployment();
  return [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/tools/`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/workflows/`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/downloads/`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/privacy/`, changeFrequency: "monthly", priority: 0.4 },
    ...CATEGORIES.map((cat) => ({
      url: `${baseUrl}/categories/${cat.id}/`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...TOOLS.map((tool) => ({
      url: `${baseUrl}/tools/${tool.slug}/`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
