import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AppProvider } from "@/components/AppContext";
import { ImageActions, ImageControls } from "@/components/ImageActions";
import { exportName, imageFormat, shareFile } from "@/lib/imageExport";

const source = new File(["source"], "input.png", { type: "image/png" });
const result = {
  blob: new Blob(["encoded bytes"], { type: "image/png" }),
  originalWidth: 800, originalHeight: 600, width: 400, height: 300, actualMime: "image/png",
};

describe("image export names", () => {
  it.each([
    ["  holiday  ", "holiday.jpg"],
    ["photo.JPEG", "photo.jpg"],
    ["avatar.WEBP", "avatar.jpg"],
    ["my.work.v2", "my.work.v2.jpg"],
    ["猫 🐈", "猫 🐈.jpg"],
    ["a:b/c\\d?e", "a_b_c_d_e.jpg"],
    ["a\u202e\u0000b", "a__b.jpg"],
    ["COM1", "_COM1.jpg"],
    ["nul.work", "_nul.work.jpg"],
    [" ... ", ""],
    [" .png ", ""],
  ])("turns %j into a single safe filename", (name, expected) => {
    expect(exportName(name, "jpg")).toBe(expected);
  });

  it("does not split a Unicode character in a long name", () => {
    expect(exportName("🪴".repeat(100), "png")).toBe("🪴".repeat(60) + ".png");
  });

  it("uses the encoded MIME type when the requested format failed", () => {
    expect(imageFormat({ ...result, actualMime: "image/avif" })?.ext).toBe("png");
  });

  it("does not claim an unknown type is a JPEG", () => {
    expect(imageFormat({ ...result, blob: new Blob(["data"]), actualMime: "image/other" })).toBeUndefined();
  });
});

describe("native file sharing", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("prepares exactly the encoded bytes and never shares on its own", async () => {
    const share = vi.fn();
    const canShare = vi.fn(() => true);
    vi.stubGlobal("navigator", { share, canShare });
    const file = shareFile(result, "preview.png");
    expect(file?.name).toBe("preview.png");
    expect(file?.type).toBe("image/png");
    expect(await file?.text()).toBe("encoded bytes");
    expect(canShare).toHaveBeenCalledWith({ files: [file] });
    expect(share).not.toHaveBeenCalled();
  });

  it("omits share when unavailable, blocked or rejected for this file", () => {
    for (const api of [
      undefined, {}, { share: vi.fn() },
      { share: vi.fn(), canShare: () => false },
      { share: vi.fn(), canShare: () => { throw Error("blocked"); } },
    ]) {
      vi.stubGlobal("navigator", api);
      expect(shareFile(result, "test.png")).toBeNull();
    }
  });

  it("does not offer an empty name", () => {
    vi.stubGlobal("navigator", { share: vi.fn(), canShare: () => true });
    expect(shareFile(result, "")).toBeNull();
  });
});

describe("image actions", () => {
  it("retains the quick download and offers options when ready", () => {
    const html = renderToStaticMarkup(
      <AppProvider><ImageActions source={source} result={result} label="Download Resized" /></AppProvider>
    );
    expect(html).toContain("Download Resized");
    expect(html).toContain('aria-label="Export options"');
    expect(html).not.toContain("disabled");
  });

  it("disables both export actions while updating", () => {
    const html = renderToStaticMarkup(
      <AppProvider><ImageActions source={source} result={null} label="Export Photo" /></AppProvider>
    );
    expect(html.match(/disabled=/g)).toHaveLength(2);
  });

  it("renders one set of controls before hydration", () => {
    const html = renderToStaticMarkup(
      <ImageControls source={source} result={result} className="settings"><input type="number" /></ImageControls>
    );
    expect(html.match(/<input/g)).toHaveLength(1);
    expect(html).toContain("<aside");
    expect(html).not.toContain("dialog");
  });
});
