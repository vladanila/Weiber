import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AppProvider } from "@/components/AppContext";
import { WorkspaceScope, WorkspaceSplit } from "@/components/WorkspaceSplit";
import { ImageComparison } from "@/components/ImageComparison";

describe("workspace controls", () => {
  it("exposes an adjustable divider and a button to hide controls", () => {
    const html = renderToStaticMarkup(
      <AppProvider>
        <WorkspaceSplit initial={320}><div>Editor</div><aside>Controls</aside></WorkspaceSplit>
      </AppProvider>
    );
    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('aria-valuenow="320"');
    expect(html).toContain('aria-label="Hide controls"');
    expect(html).toContain('aria-label="Reset panel width"');
  });

  it("omits the divider in a single-pane view", () => {
    const html = renderToStaticMarkup(
      <AppProvider>
        <WorkspaceSplit initial={50} single><div>Editor</div>{null}</WorkspaceSplit>
      </AppProvider>
    );
    expect(html).toContain("Editor");
    expect(html).not.toContain("separator");
  });
});

describe("image comparison", () => {
  function render(ready: boolean) {
    const source = new File(["12345678"], "local.png", { type: "image/png" });
    const result = ready ? {
      blob: new Blob(["1234"]), actualMime: "image/webp", width: 80, height: 60,
      originalWidth: 160, originalHeight: 120,
    } : null;
    return renderToStaticMarkup(
      <AppProvider>
        <WorkspaceScope.Provider value="image-compress">
          <ImageComparison source={source} result={result} quality={75} />
        </WorkspaceScope.Provider>
      </AppProvider>
    );
  }

  it("shows both file sizes, dimensions and the actual output format", () => {
    const html = render(true);
    for (const part of ["8 B", "4 B", "160 × 120 px", "80 × 60 px", "WEBP", "Quality setting 75%",
      "50% smaller", 'aria-valuetext="50% original, 50% output"']) {
      expect(html).toContain(part);
    }
  });

  it("does not offer an outdated comparison while processing", () => {
    const html = render(false);
    expect(html).toContain("Updating preview");
    expect(html).not.toContain('type="range"');
    expect(html).not.toContain("Output image");
    expect(html).not.toContain("smaller");
  });
});
