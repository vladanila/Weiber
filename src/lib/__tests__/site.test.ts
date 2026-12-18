import { it, expect } from "vitest";
import { deployment } from "@/lib/site";
import { offlineSelection } from "@/lib/offline";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { TOOLS, CATEGORIES } from "@/data/catalog";

it("resolves both deployment roots", () => {
  expect(deployment("").baseUrl).toBe("https://weiber.geetarthasarma1.workers.dev");
  expect(deployment("/Weiber").baseUrl).toBe("https://vladanila.github.io/Weiber");
});

it("publishes the directory, tool and category pages once each", () => {
  const { baseUrl } = deployment();
  const links = sitemap().map((item) => item.url);
  expect(new Set(links).size).toBe(TOOLS.length + CATEGORIES.length + 5);
  expect(links).toContain(baseUrl + "/tools/");
  expect(links).toContain(baseUrl + "/workflows/");
  expect(links).toContain(baseUrl + "/downloads/");
  expect(robots().sitemap).toBe(baseUrl + "/sitemap.xml");
  expect(links).not.toContain(baseUrl + "/recent/");
});
it("caches shared assets and pinned routes only", () => {
  const paths = ["./", "./_next/main.js", "./tools/photo-editor/", "./tools/pdf-studio/", "./tools/pdf-studio/index.txt"];
  const assets = paths.map((path) => ({ path, size: 8 }));
  expect(offlineSelection(assets, ["pdf-studio"]).map((asset) => asset.path))
    .toEqual([paths[0], paths[1], paths[3], paths[4]]);
});
