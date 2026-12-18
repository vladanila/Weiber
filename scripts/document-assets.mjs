// These files are served locally, including on the /Weiber deployment and in the offline library.
import { copyFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";

const directory = "public/document-engines";
mkdirSync(directory, { recursive: true });
for (const source of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js/dist/worker.min.js.LICENSE.txt",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "@neslinesli93/qpdf-wasm/dist/qpdf.js",
  "@neslinesli93/qpdf-wasm/dist/qpdf.wasm",
]) copyFileSync("node_modules/" + source, directory + "/" + basename(source));

for (const pkg of ["tesseract.js", "tesseract.js-core", "@neslinesli93/qpdf-wasm"]) {
  copyFileSync("node_modules/" + pkg + (pkg === "tesseract.js" ? "/LICENSE.md" : "/LICENSE"), directory + "/" + basename(pkg) + "-license.txt");
}
