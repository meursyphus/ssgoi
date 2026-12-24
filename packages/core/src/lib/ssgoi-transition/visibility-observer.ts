/**
 * Visibility observer — detects React `<Activity>` / Next `cacheComponents`
 * hide/show of a registered page element.
 *
 * React's `<Activity mode="hidden">` does NOT unmount or wrap its children. It
 * hides the subtree by writing, on the inline style of the TOP-MOST host node
 * of that subtree:
 *
 *     topHostNode.style.setProperty("display", "none", "important")
 *
 * and reveals it again with `topHostNode.style.display = ""` (or the declared
 * `style.display` prop value — always WITHOUT priority). There is no wrapper
 * element and no `data-*` marker. (Verified against react-dom 19.2
 * `ReactFiberConfigDOM.js` `hideInstance` / `unhideInstance`.) So the ONLY
 * observable signal is a mutation of the element's `style` attribute whose
 * `display` flips to / from `none`.
 *
 * Two design points make the detection robust:
 *
 *  1. The hide edge is gated on the EXACT React signature `display:none
 *     !important`. A plain `display:none` (an app's own CSS-in-JS / conditional
 *     style on a page boundary) is deliberately ignored — otherwise every
 *     unrelated `display:none` would be hijacked into a bogus hidden-mode OUT.
 *     React's reveal is plain `display:<value>`, which we tell apart from our
 *     own reveal because we always write the override WITH `!important`.
 *
 *  2. Decisions key on the `display` VALUE only, and on a per-element
 *     "accounted" value. A style mutation whose display equals the accounted
 *     value (our own reveal/re-hide write, or a transition's opacity/transform
 *     write that left display untouched) is ignored. Only React's writes — which
 *     we did not account — surface as `onHide` / `onShow` edges. A `reactHidden`
 *     latch ensures `onShow` only fires for a node we previously saw React hide.
 *
 * Edges are classified for the whole batch before any is dispatched, so each
 * one can say whether it is NESTED: a watched ancestor is React-hidden, or has
 * an edge of its own in the same batch. Next.js nests Activities (a route
 * group's layout and the pages inside it), and re-entering a group reveals it
 * while, inside it, the last page hides and another reveals — one commit. Those
 * inner edges happened off screen; the ancestor's edge carries them, like a
 * boundary mounted inside another boundary of the same batch. Record order
 * cannot tell this apart (the ancestor's edge may come before or after its
 * children's), so it is decided here, where the batch is known.
 *
 * The observer hears of a hide a microtask after React's commit, and the
 * router reads layout inside that commit. See "Layout latch" below for how a
 * watched page keeps its layout across that gap.
 */

export type VisibilityEdge = {
  /**
   * A watched ancestor is React-hidden or has its own edge in the same batch,
   * so this element was not on screen on one side of the edge.
   */
  nested: boolean;
};

export type VisibilityHandlers = {
  /** React drove this element to `display:none !important`. */
  onHide: (edge: VisibilityEdge) => void;
  /** React drove this element from its hidden state back to a visible display. */
  onShow: (edge: VisibilityEdge) => void;
};

export type VisibilityHandle = {
  /** Whether the element is currently React-hidden (`display:none !important`). */
  readonly isHidden: boolean;
  /**
   * Write `display` as a LIBRARY-owned change that the observer will ignore.
   * Pass `null` to remove the inline `display` property entirely. `important`
   * defaults to false; pass `true` when overriding React's
   * `display:none !important`.
   */
  setDisplay(value: string | null, important?: boolean): void;
  /**
   * Re-read the element's current `display` and accept it as the accounted
   * value WITHOUT firing `onHide` / `onShow`. Call this after writing the
   * element's style through a channel other than `setDisplay` (e.g. restoring
   * `cssText`) so the resulting style mutation is not mistaken for a React edge.
   */
  sync(): void;
  /** Stop reacting to this element's style mutations. */
  stop(): void;
};

type Rec = {
  accounted: string;
  reactHidden: boolean;
  onHide: (edge: VisibilityEdge) => void;
  onShow: (edge: VisibilityEdge) => void;
};

// One shared observer watches every registered element's `style` attribute.
// MutationObserver holds its observed nodes weakly, so a page element that React
// removes is still GC-able even though there is no per-target `unobserve` —
// `stop()` simply drops dispatch by deleting the record.
const records = new WeakMap<HTMLElement, Rec>();
let sharedObserver: MutationObserver | null = null;

const HIDDEN = "none !important";

/* ── Layout latch ───────────────────────────────────────────────────────────
 *
 * React hides a page in the middle of its commit, and the router's own layout
 * effects read layout before this observer runs (Next.js scrolls the new
 * segment into view there). By that read the hidden page has lost its whole
 * layout tree, so putting it back on screen for its out-animation rebuilds
 * it from nothing: style, layout and paint of a page that never changed, in
 * the one frame the transition is waiting on.
 *
 * A running transition outranks `!important` in the cascade, and a `display`
 * transition keeps the visible value until it ends. React's hide of a page
 * therefore starts a one-millisecond `display` transition instead of taking
 * effect: the page stays laid out through the rest of the commit, this
 * observer runs in the microtask after it, and it either reveals the page for
 * its out-animation (which ends the transition) or releases it (which lets
 * the hide through at once). No frame is painted in between. Where `display`
 * cannot transition, the rule starts nothing and the hide applies as it
 * always did.
 *
 * The rule holds every page by the attribute its framework rendered, and the
 * only attribute written here is the release, in answer to a hide. Pages are
 * registered from server HTML before React has hydrated them, and anything
 * added to them at that point is a hydration mismatch.
 */
const RELEASE_ATTRIBUTE = "data-ssgoi-unlatch";
// React's hide, as CSSOM serializes it into the style attribute.
const LATCH_RULE = `[data-ssgoi-transition]:not([${RELEASE_ATTRIBUTE}])[style*="display: none !important"]{transition:display 1ms allow-discrete !important}`;
let latchSheet: CSSStyleSheet | null | undefined;
let watched = 0;

function installLatch(): CSSStyleSheet | null {
  if (latchSheet !== undefined) return latchSheet;
  latchSheet = null;
  try {
    if (
      typeof document === "undefined" ||
      typeof CSS === "undefined" ||
      typeof CSSStyleSheet === "undefined" ||
      !CSS.supports?.("transition-behavior", "allow-discrete")
    )
      return null;
    // A constructed sheet: no <style> element for a content security policy
    // to refuse or for the app's own markup to trip over.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(LATCH_RULE);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    latchSheet = sheet;
  } catch {
    latchSheet = null;
  }
  return latchSheet;
}

/** The rule holds hides only while somebody is here to answer them. */
function countWatched(delta: 1 | -1): void {
  watched += delta;
  const sheet = installLatch();
  if (sheet) sheet.disabled = watched === 0;
}

/** Hold a page that is on screen; release one that is, or must be, hidden. */
function setLatch(element: HTMLElement, armed: boolean): void {
  if (!installLatch()) return;
  if (armed !== element.hasAttribute(RELEASE_ATTRIBUTE)) return;
  if (armed) element.removeAttribute(RELEASE_ATTRIBUTE);
  else element.setAttribute(RELEASE_ATTRIBUTE, "");
}

function readDisplay(el: HTMLElement): string {
  const value = el.style.getPropertyValue("display");
  const priority = el.style.getPropertyPriority("display");
  return priority ? `${value} !important` : value;
}

type Edge = { el: HTMLElement; rec: Rec; type: "hide" | "show" };

function isNested(el: HTMLElement, changed: ReadonlySet<HTMLElement>): boolean {
  for (
    let ancestor = el.parentElement;
    ancestor;
    ancestor = ancestor.parentElement
  ) {
    const rec = records.get(ancestor);
    if (rec && (rec.reactHidden || changed.has(ancestor))) return true;
  }
  return false;
}

function ensureObserver(): MutationObserver {
  if (sharedObserver) return sharedObserver;
  sharedObserver = new MutationObserver((mutations) => {
    // Pass 1: classify every edge of the batch.
    const edges: Edge[] = [];
    const changed = new Set<HTMLElement>();
    for (const m of mutations) {
      const el = m.target as HTMLElement;
      const rec = records.get(el);
      if (!rec) continue;
      const current = readDisplay(el);
      // Equal to what we last accounted -> our own write, a redundant write, or
      // a non-display style change. Not a React intent edge.
      if (current === rec.accounted) continue;
      rec.accounted = current;
      if (current === HIDDEN) {
        // React Activity hide signature. (A plain `display:none` is some other
        // code's doing — ignore it so we never hijack it into a hidden-mode OUT.)
        rec.reactHidden = true;
        edges.push({ el, rec, type: "hide" });
        changed.add(el);
      } else if (current !== "none") {
        // Became visible. Only meaningful if we previously saw React hide it.
        if (rec.reactHidden) {
          rec.reactHidden = false;
          edges.push({ el, rec, type: "show" });
          changed.add(el);
        }
        setLatch(el, true);
      }
    }

    // Pass 2: dispatch, each edge knowing whether an ancestor carries it.
    for (const { el, rec, type } of edges) {
      // An earlier handler may have stopped watching this element.
      if (records.get(el) !== rec) continue;
      const edge: VisibilityEdge = { nested: isNested(el, changed) };
      if (type === "hide") {
        rec.onHide(edge);
        // The handler left React's hide in place: let it through now.
        if (readDisplay(el) === HIDDEN) setLatch(el, false);
      } else rec.onShow(edge);
    }
  });
  return sharedObserver;
}

/**
 * Start watching `element` for React-driven `display:none !important` hide/show
 * edges. Returns a handle that also lets the caller perform library-owned
 * `display` writes the observer will not mistake for React edges.
 */
export function watchVisibility(
  element: HTMLElement,
  handlers: VisibilityHandlers,
): VisibilityHandle {
  const accounted = readDisplay(element);
  const rec: Rec = {
    accounted,
    reactHidden: accounted === HIDDEN,
    onHide: handlers.onHide,
    onShow: handlers.onShow,
  };
  records.set(element, rec);
  countWatched(1);
  // A page that is already hidden has no hide left to hold, and it may be
  // server HTML React has yet to hydrate: leave it exactly as it is.
  if (accounted !== HIDDEN) setLatch(element, true);

  ensureObserver().observe(element, {
    attributes: true,
    attributeFilter: ["style"],
  });

  return {
    get isHidden() {
      return readDisplay(element) === HIDDEN;
    },
    setDisplay(value, important = false) {
      if (value === null) {
        element.style.removeProperty("display");
      } else {
        element.style.setProperty(
          "display",
          value,
          important ? "important" : "",
        );
      }
      // Pre-account our own write so the style mutation it produces is ignored.
      rec.accounted = readDisplay(element);
      // A hide written here is meant to take effect.
      setLatch(element, rec.accounted !== HIDDEN);
    },
    sync() {
      rec.accounted = readDisplay(element);
      rec.reactHidden = rec.accounted === HIDDEN;
      setLatch(element, rec.accounted !== HIDDEN);
    },
    stop() {
      if (records.get(element) !== rec) return;
      records.delete(element);
      countWatched(-1);
    },
  };
}
