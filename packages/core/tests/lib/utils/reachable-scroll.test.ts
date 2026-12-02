import { describe, expect, it } from "vitest";
import { getReachableScrollTop } from "../../../src/lib/utils/reachable-scroll";

// While a run plays, the leaving page is still on screen out of flow and adds
// its own extent to the container. A restored position the incoming page
// cannot be scrolled to yet must be shown the way the browser will clamp it
// once that page is alone, not as a blank slice past its end.

type Box = { top: number; bottom: number };
const element = (box: Box, props: Record<string, unknown> = {}): HTMLElement =>
  ({
    isConnected: true,
    parentElement: null,
    getBoundingClientRect: () => box,
    ...props,
  }) as unknown as HTMLElement;

// A document scrolled to `scrollTop` with an 800px viewport. Client boxes are
// given in document coordinates and shifted by the scroll.
function scene(options: {
  scrollTop: number;
  scrollHeight: number;
  incoming: [top: number, bottom: number];
  outgoing: [top: number, bottom: number];
  body?: [top: number, bottom: number];
}) {
  const client = ([top, bottom]: [number, number]): Box => ({
    top: top - options.scrollTop,
    bottom: bottom - options.scrollTop,
  });
  const root = element(client(options.body ?? options.incoming), {
    scrollTop: options.scrollTop,
    scrollHeight: options.scrollHeight,
    clientHeight: 800,
    clientTop: 0,
  });
  (root as unknown as { ownerDocument: unknown }).ownerDocument = {
    documentElement: root,
  };
  const body = element(client(options.body ?? options.incoming), {
    parentElement: root,
  });
  const incoming = element(client(options.incoming), { parentElement: body });
  const outgoing = element(client(options.outgoing), { parentElement: body });
  return { root, incoming, outgoing };
}

describe("getReachableScrollTop", () => {
  it("is the container's own extent when the incoming page reaches furthest", () => {
    const { root, incoming, outgoing } = scene({
      scrollTop: 0,
      scrollHeight: 6000,
      incoming: [0, 6000],
      outgoing: [0, 1600],
    });
    expect(getReachableScrollTop(root, incoming, outgoing)).toBe(5200);
  });

  it("measures what stays when the leaving page is what reaches furthest", () => {
    // A list still loading (1000px) replaces a page 6000px tall.
    const { root, incoming, outgoing } = scene({
      scrollTop: 2400,
      scrollHeight: 6000,
      incoming: [0, 1000],
      outgoing: [0, 6000],
    });
    expect(getReachableScrollTop(root, incoming, outgoing)).toBe(200);
  });

  it("counts what follows the incoming page in the boxes around it", () => {
    // A footer below the page: the body is 300px taller than the page.
    const { root, incoming, outgoing } = scene({
      scrollTop: 2400,
      scrollHeight: 6000,
      incoming: [0, 3000],
      body: [0, 3300],
      outgoing: [0, 6000],
    });
    expect(getReachableScrollTop(root, incoming, outgoing)).toBe(2500);
  });

  it("is zero for a page shorter than the viewport", () => {
    const { root, incoming, outgoing } = scene({
      scrollTop: 2400,
      scrollHeight: 6000,
      incoming: [0, 400],
      outgoing: [0, 6000],
    });
    expect(getReachableScrollTop(root, incoming, outgoing)).toBe(0);
  });

  it("ignores a leaving page that is no longer in the document", () => {
    const { root, incoming, outgoing } = scene({
      scrollTop: 0,
      scrollHeight: 3000,
      incoming: [0, 3000],
      outgoing: [0, 6000],
    });
    (outgoing as unknown as { isConnected: boolean }).isConnected = false;
    expect(getReachableScrollTop(root, incoming, outgoing)).toBe(2200);
  });
});
