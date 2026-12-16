import { deployment } from "@/lib/site";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const { baseUrl, basePath } = deployment();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [`${basePath}/settings/`, `${basePath}/recent/`],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
