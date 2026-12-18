// Run a single job per worker so the virtual filesystem never survives a job.
self.onmessage = async ({ data: { bytes, password, unlock } }) => {
  try {
    importScripts("document-engines/qpdf.js");
    const qpdf = await self.Module({
      noInitialRun: true, print() {}, printErr() {},
      locateFile: () => new URL("document-engines/qpdf.wasm", self.location.href).href,
    });
    const fs = qpdf.FS;
    fs.writeFile("/input.pdf", new Uint8Array(bytes));
    const owner = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, "0")).join("");
    const args = unlock
      ? ["--password=" + password, "--decrypt", "/input.pdf", "/output.pdf"]
      : ["/input.pdf", "--encrypt", password, owner, "256", "--", "/output.pdf"];
    const status = qpdf.callMain(args);
    if (status !== 0 && status !== 3) throw new Error();
    const output = fs.readFile("/output.pdf");
    self.postMessage(output.buffer, [output.buffer]);
  } catch {
    self.postMessage(null);
  }
};
