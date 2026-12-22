import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup as html } from "react-dom/server";
import { DecodeText, HoldButton, Odometer, ProgressButton, menuOrigin, wipeTheme } from "@/components/MotionControls";
import { ToolChunkFallback } from "@/components/ToolChunkFallback";

afterEach(() => vi.unstubAllGlobals());

describe("motion controls", () => {
  it("keeps the original output and a single accessible count without JavaScript", () => {
    expect(html(<DecodeText text="ABC-456" />)).toContain("ABC-456");
    const value = html(<Odometer value={108} />);
    expect(value).toContain(">108<");
    expect(value).toContain('aria-hidden="true"');
  });

  it("labels the waiting tool and keeps decoration out of the status", () => {
    const markup = html(<ToolChunkFallback />);
    expect(markup).toContain('role="status"');
    expect(markup).toContain("Opening tool");
  });

  it("exposes a review option for keyboard users", () => {
    const markup = html(<HoldButton onDelete={vi.fn()}>Delete draft</HoldButton>);
    expect(markup).toContain("aria-describedby");
    expect(markup).toContain("Cancel");
    expect(markup).toContain("Confirm deletion");
  });

  it("clamps progress and keeps busy buttons disabled", () => {
    const render = (fraction?: number) => html(<ProgressButton run={vi.fn()} className="" label="Saving" fraction={fraction}>Save</ProgressButton>);
    expect(render(.35)).toContain("width:35%");
    expect(render(2)).toContain("width:100%");
    expect(render(-1)).toContain("width:0%");
    expect(render()).toContain("data-indeterminate");
    expect(render(NaN)).toContain("data-indeterminate");
    expect(render()).toContain("disabled");
  });

  it("keeps the origin on the menu edge when the opener sits outside", () => {
    const panel = { getBoundingClientRect: () => ({ left: 20, top: 100, width: 250, height: 320 }), style: {} } as unknown as HTMLElement;
    vi.stubGlobal("document", {});
    const opener = { getBoundingClientRect: () => ({ left: 90, top: 20, width: 40, height: 25 }) } as unknown as Element;
    menuOrigin(panel, opener);
    expect(panel.style.transformOrigin).toBe("90px 0px");
  });

  it.each([[true, false], [false, true]])("respects reduced motion (site %s, device %s)", (site, device) => {
    const startViewTransition = vi.fn();
    vi.stubGlobal("document", { startViewTransition, documentElement: { hasAttribute: () => site } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: device }) });
    const update = vi.fn();
    wipeTheme({} as HTMLElement, update);
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });
});
