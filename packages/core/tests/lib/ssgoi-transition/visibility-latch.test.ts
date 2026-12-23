// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The layout latch: a watched page that is on screen carries an attribute a
 * constructed stylesheet keys a one-millisecond `display` transition on, so
 * React's hide cannot tear its layout down before the observer has decided
 * what to do with it. jsdom runs neither transitions nor constructed sheets;
 * these tests cover when the attribute is set, and the browser suite covers
 * what it does.
 */
const LATCH = "data-ssgoi-latch";
const reactHide = (el: HTMLElement) =>
  el.style.setProperty("display", "none", "important");
const reactShow = (el: HTMLElement) => (el.style.display = "");
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

async function load(supported: boolean) {
  vi.resetModules();
  const replaceSync = vi.fn();
  vi.stubGlobal("CSS", { supports: vi.fn(() => supported) });
  vi.stubGlobal(
    "CSSStyleSheet",
    class {
      replaceSync = replaceSync;
    },
  );
  Object.defineProperty(document, "adoptedStyleSheets", {
    configurable: true,
    writable: true,
    value: [],
  });
  const module = await import(
    "../../../src/lib/ssgoi-transition/visibility-observer"
  );
  return { ...module, replaceSync };
}

describe("layout latch", () => {
  let page: HTMLElement;
  beforeEach(() => {
    page = document.createElement("div");
    document.body.appendChild(page);
  });
  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it("arms a page that is on screen and installs its rule once", async () => {
    const { watchVisibility, replaceSync } = await load(true);
    const other = document.body.appendChild(document.createElement("div"));
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    watchVisibility(other, { onHide: () => {}, onShow: () => {} });

    expect(page.hasAttribute(LATCH)).toBe(true);
    expect(other.hasAttribute(LATCH)).toBe(true);
    expect(replaceSync).toHaveBeenCalledOnce();
    expect(replaceSync.mock.calls[0]![0]).toContain(
      `[${LATCH}][style*="display: none !important"]`,
    );
    expect(document.adoptedStyleSheets).toHaveLength(1);
  });

  it("leaves a page that mounts hidden disarmed", async () => {
    const { watchVisibility } = await load(true);
    reactHide(page);
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    expect(page.hasAttribute(LATCH)).toBe(false);
  });

  it("stays armed when the hide is answered by revealing the page", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => handle.setDisplay("block", true),
      onShow: () => {},
    });
    reactHide(page);
    await settle();
    expect(page.style.getPropertyValue("display")).toBe("block");
    expect(page.hasAttribute(LATCH)).toBe(true);
  });

  it("lets a hide nobody answers through at once", async () => {
    const { watchVisibility } = await load(true);
    const onHide = vi.fn();
    watchVisibility(page, { onHide, onShow: () => {} });
    reactHide(page);
    await settle();
    expect(onHide).toHaveBeenCalledOnce();
    expect(page.hasAttribute(LATCH)).toBe(false);
  });

  it("does not hold a hide the library writes itself", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => {},
      onShow: () => {},
    });
    handle.setDisplay("none", true);
    expect(page.hasAttribute(LATCH)).toBe(false);
    handle.setDisplay("block", true);
    expect(page.hasAttribute(LATCH)).toBe(true);
    handle.setDisplay("none", true);
    handle.setDisplay(null);
    expect(page.hasAttribute(LATCH)).toBe(true);
  });

  it("arms again when React shows the page", async () => {
    const { watchVisibility } = await load(true);
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    reactHide(page);
    await settle();
    expect(page.hasAttribute(LATCH)).toBe(false);
    reactShow(page);
    await settle();
    expect(page.hasAttribute(LATCH)).toBe(true);
  });

  it("follows a style restored behind its back", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => {},
      onShow: () => {},
    });
    page.style.cssText = "display: none !important;";
    handle.sync();
    expect(page.hasAttribute(LATCH)).toBe(false);
    page.style.cssText = "";
    handle.sync();
    expect(page.hasAttribute(LATCH)).toBe(true);
  });

  it("disarms a page it stops watching", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => {},
      onShow: () => {},
    });
    handle.stop();
    expect(page.hasAttribute(LATCH)).toBe(false);
  });

  it("does nothing where display cannot transition", async () => {
    const { watchVisibility, replaceSync } = await load(false);
    const handle = watchVisibility(page, {
      onHide: () => handle.setDisplay("block", true),
      onShow: () => {},
    });
    reactHide(page);
    await settle();
    expect(page.hasAttribute(LATCH)).toBe(false);
    expect(replaceSync).not.toHaveBeenCalled();
    expect(document.adoptedStyleSheets).toHaveLength(0);
  });
});
