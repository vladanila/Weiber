import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const prefix = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
const origin = prefix === "/Weiber"
  ? "https://vladanila.github.io"
  : "https://weiber.geetarthasarma1.workers.dev";
const site = origin + prefix;
const read = (file) => readFileSync(join("out", file), "utf8");
const sitemap = read("sitemap.xml");
const urls = new Set(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]));
const slugs = readdirSync("out/tools").filter((slug) => existsSync(join("out/tools", slug, "index.html")));
assert(slugs.length > 0 && urls.has(site + "/tools/"));
assert(read("robots.txt").includes("Sitemap: " + site + "/sitemap.xml"));
for (const url of urls) {
  assert(url.startsWith(site + "/"), url);
  assert(existsSync(join("out", url.slice(site.length), "index.html")), url);
}
for (const slug of slugs) assert(urls.has(site + "/tools/" + slug + "/"), slug);
const manifest = JSON.parse(read("manifest.webmanifest"));
assert.equal(manifest.start_url, prefix + "/");
assert.equal(manifest.icons[0].src, prefix + "/icon.svg");
assert(existsSync("out/pdf/pdf.worker.min.mjs"));
assert.equal(read("pdf/pdf.worker.min.mjs"), readFileSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "utf8"),
  "Refresh public/pdf/pdf.worker.min.mjs to match pdfjs-dist");

assert.equal(manifest.scope, manifest.start_url);
for (const item of manifest.shortcuts) {
  assert(item.url.startsWith(prefix + "/"));
  assert(existsSync(join("out", item.url.slice(prefix.length), "index.html")));
}
for (const icon of manifest.icons.filter((icon) => icon.type === "image/png")) {
  const image = readFileSync(join("out", icon.src.slice(prefix.length + 1)));
  assert.equal(image.readUInt32BE(16) + "x" + image.readUInt32BE(20), icon.sizes);
}
const ico = readFileSync("out/favicon.ico");
assert.equal(ico.readUInt32LE(0), 65536);
assert.equal(ico.readUInt16LE(4), 3);
for (const [i, size] of [16, 32, 48].entries()) {
  const entry = 6 + 16 * i;
  const offset = ico.readUInt32LE(entry + 12);
  const png = ico.subarray(offset, offset + ico.readUInt32LE(entry + 8));
  assert.equal(ico[entry], size);
  assert.equal(ico[entry + 1], size);
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
  if (size < 48) assert(png.equals(readFileSync("out/favicon-" + size + ".png")));
}
const downloadPage = read("downloads/index.html");
assert(urls.has(site + "/downloads/"));
const papers = JSON.parse(readFileSync("src/data/downloads.json", "utf8"));
for (const { file, pages, bytes } of papers) {
  const href = prefix + "/downloads/" + file;
  assert.equal(downloadPage.split('href="' + href + '"').length - 1, 2, "Missing open/download pair for " + file);
  assert(downloadPage.includes('download="' + file + '"'), file + " has no download link");
  const data = readFileSync(join("out/downloads", file));
  assert.equal(data.length, bytes, "Update the listed size of " + file);
  assert(data.equals(readFileSync(join("public/downloads", file))), file + " changed during export");
  for (const { image } of pages) assert(existsSync(join("out/downloads", image)), image);
}
assert.equal(createHash("sha256").update(readFileSync("out/downloads/OMR.pdf")).digest("hex"),
  "d4f068bc2e0f902c31e7578a53578e1df4553c3d8a5ed5f46c6177d806e8ec4d", "Unexpected OMR sheet");
const assets = [];
const hash = createHash("sha256").update(readFileSync("public/sw.js"));
const files = readdirSync("out", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name).replaceAll("\\", "/").replace(/^out\//, ""))
  .filter((name) => name !== "sw.js" && name !== "offline.json").sort();
for (const file of files) {
  const data = readFileSync(join("out", file));
  hash.update(file).update(data);
  if (file.endsWith(".html")) {
    assert(!data.includes("weiber.example"), file + " contains a placeholder domain");
    // CSS background images aren't covered by the href/src checks below.
    const html = data.toString();
    const head = html.split("</head>", 1)[0];
    const icons = Array.from(head.matchAll(/<link [^>]*rel="icon"[^>]*>/g), m => m[0]);
    for (const name of ["favicon.ico", "favicon-16.png", "favicon-32.png", "icon.svg"]) {
      assert(icons.some(tag => tag.includes('href="' + prefix + '/' + name + '?v=')), file + " missing favicon " + name);
    }
    for (const [, ref] of html.matchAll(/background-image:url\(&quot;([^&]+)&quot;\)/g)) {
      assert(ref.startsWith(prefix + "/prints/"), file + " invalid print path: " + ref);
      assert(existsSync(join("out", ref.slice(prefix.length + 1))), file + " missing print: " + ref);
    }
    for (const [, ref] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const path = ref.split(/[?#]/)[0];
      assert(path.startsWith(prefix + "/"), file + " links outside the deployment path: " + ref);
      const target = path.slice(prefix.length + 1);
      assert(existsSync(join("out", target, path.endsWith("/") ? "index.html" : "")), file + " missing " + ref);
    }
  }
  if (file.startsWith("_not-found/") || file.startsWith("404/")) continue;
  const route = file.replace(/(^|\/)index\.html$/, "$1");
  assets.push({ path: "./" + route, size: data.length });
}
const version = hash.digest("hex").slice(0, 16);
writeFileSync("out/offline.json", JSON.stringify({ version, assets }));
const worker = readFileSync("public/sw.js", "utf8").replace("__WEIBER_VERSION__", version);
writeFileSync("out/sw.js", worker);
console.log("Verified", slugs.length, "tools and", urls.size, "URLs at", site);
