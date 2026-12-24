// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The layout latch: a constructed stylesheet keys a one-millisecond `display`
 * transition on every page, so React's hide cannot tear a page's layout down
 * before the observer has decided what to do with it, and a page whose hide
 * is to stand carries an attribute that releases it. jsdom runs neither
 * transitions nor constructed sheets; these tests cover when the attribute
 * is set, and the browser suite covers what it does.
 */
const RELEASE = "data-ssgoi-unlatch";
const reactHide = (el: HTMLElement) =>
  el.style.setProperty("display", "none", "important");
const reactShow = (el: HTMLElement) => (el.style.display = "");
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

async function load(supported: boolean) {
  vi.resetModules();
  const replaceSync = vi.fn();
  const sheets: { disabled: boolean }[] = [];
  vi.stubGlobal("CSS", { supports: vi.fn(() => supported) });
  vi.stubGlobal(
    "CSSStyleSheet",
    class {
      disabled = false;
      replaceSync = replaceSync;
      constructor() {
        sheets.push(this);
      }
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
  return { ...module, replaceSync, sheets };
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

  it("holds pages by a rule alone and installs it once", async () => {
    const { watchVisibility, replaceSync } = await load(true);
    const other = document.body.appendChild(document.createElement("div"));
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    watchVisibility(other, { onHide: () => {}, onShow: () => {} });

    expect(replaceSync).toHaveBeenCalledOnce();
    expect(replaceSync.mock.calls[0]![0]).toContain(
      `[data-ssgoi-transition]:not([${RELEASE}])[style*="display: none !important"]`,
    );
    expect(document.adoptedStyleSheets).toHaveLength(1);
  });

  it("writes nothing to a page it starts watching", async () => {
    // Server HTML is registered before React hydrates it: an attribute added
    // here is a hydration mismatch.
    const { watchVisibility } = await load(true);
    const hidden = document.body.appendChild(document.createElement("div"));
    page.setAttribute("data-ssgoi-transition", "/a");
    hidden.setAttribute("data-ssgoi-transition", "/b");
    reactHide(hidden);
    const before = [page.outerHTML, hidden.outerHTML];
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    watchVisibility(hidden, { onHide: () => {}, onShow: () => {} });
    await settle();
    expect([page.outerHTML, hidden.outerHTML]).toEqual(before);
  });

  it("stays held when the hide is answered by revealing the page", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => handle.setDisplay("block", true),
      onShow: () => {},
    });
    reactHide(page);
    await settle();
    expect(page.style.getPropertyValue("display")).toBe("block");
    expect(page.hasAttribute(RELEASE)).toBe(false);
  });

  it("lets a hide nobody answers through at once", async () => {
    const { watchVisibility } = await load(true);
    const onHide = vi.fn();
    watchVisibility(page, { onHide, onShow: () => {} });
    reactHide(page);
    await settle();
    expect(onHide).toHaveBeenCalledOnce();
    expect(page.hasAttribute(RELEASE)).toBe(true);
  });

  it("does not hold a hide the library writes itself", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => {},
      onShow: () => {},
    });
    handle.setDisplay("none", true);
    expect(page.hasAttribute(RELEASE)).toBe(true);
    handle.setDisplay("block", true);
    expect(page.hasAttribute(RELEASE)).toBe(false);
    handle.setDisplay("none", true);
    handle.setDisplay(null);
    expect(page.hasAttribute(RELEASE)).toBe(false);
  });

  it("holds again when React shows the page", async () => {
    const { watchVisibility } = await load(true);
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    reactHide(page);
    await settle();
    expect(page.hasAttribute(RELEASE)).toBe(true);
    reactShow(page);
    await settle();
    expect(page.hasAttribute(RELEASE)).toBe(false);
  });

  it("follows a style restored behind its back", async () => {
    const { watchVisibility } = await load(true);
    const handle = watchVisibility(page, {
      onHide: () => {},
      onShow: () => {},
    });
    page.style.cssText = "display: none !important;";
    handle.sync();
    expect(page.hasAttribute(RELEASE)).toBe(true);
    page.style.cssText = "";
    handle.sync();
    expect(page.hasAttribute(RELEASE)).toBe(false);
  });

  it("holds nothing once nobody is watching", async () => {
    const { watchVisibility, sheets } = await load(true);
    const other = document.body.appendChild(document.createElement("div"));
    const a = watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    const b = watchVisibility(other, { onHide: () => {}, onShow: () => {} });
    expect(sheets[0]!.disabled).toBe(false);
    a.stop();
    a.stop();
    expect(sheets[0]!.disabled).toBe(false);
    b.stop();
    expect(sheets[0]!.disabled).toBe(true);
    expect(page.hasAttribute(RELEASE)).toBe(false);
    watchVisibility(page, { onHide: () => {}, onShow: () => {} });
    expect(sheets[0]!.disabled).toBe(false);
  });

  it("does nothing where display cannot transition", async () => {
    const { watchVisibility, replaceSync } = await load(false);
    const handle = watchVisibility(page, {
      onHide: () => handle.setDisplay("block", true),
      onShow: () => {},
    });
    reactHide(page);
    await settle();
    expect(page.hasAttribute(RELEASE)).toBe(false);
    expect(replaceSync).not.toHaveBeenCalled();
    expect(document.adoptedStyleSheets).toHaveLength(0);
  });
});
