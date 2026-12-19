import type { ShowcasePlatform } from "@/page/showcase/data";

export type UseKind = "drill-in" | "sibling" | "top-level" | "decorative";

/** Read by transition-detail.tsx to say what kind of navigation a preset is for. */
export const USE_META: Record<UseKind, { label: string; when: string }> = {
  "drill-in": {
    label: "Drill-in",
    when: "List → detail, going one level deeper.",
  },
  sibling: {
    label: "Sibling",
    when: "Between peer screens at the same level.",
  },
  "top-level": {
    label: "Top-level",
    when: "Switching tabs or root sections.",
  },
  decorative: {
    label: "Expressive",
    when: "Selected moments where motion supports the product tone.",
  },
};

export type TransitionDemoExample = {
  /** Route the live demo enters. */
  enterPath: string;
  /** Starting route for the live demo. */
  exitPath: string;
  platform?: ShowcasePlatform;
};

export type TransitionGif = {
  src: string;
  alt: string;
  width: number;
  height: number;
  label?: string;
  /** Bind a secondary recording to a demo on the same platform. */
  exitPath?: string;
};

export type TransitionSetting = {
  kind: "type" | "variant" | "option";
  value: string;
};

export type TransitionVariant = {
  /** Human-readable combination, e.g. "x · snappy". */
  label: string;
  /** The independent API dimensions represented by this example. */
  settings?: TransitionSetting[];
  /** What this exact combination communicates to the user. */
  ux: string;
  /**
   * Extra args shown inside the effect factory call, e.g. `type: "slide"`.
   * Route matching is configured separately on the transition rule.
   */
  args: string;
  /** Marks the default combination of the transition. */
  isDefault?: boolean;
  /** Recorded enter-and-return example from a demo published on ssgoi.dev. */
  gif?: TransitionGif;
  /** Additional published demos for the same configuration on another platform. */
  extraGifs?: TransitionGif[];
  /** Optional routes where the same configuration can be tried live. */
  demos?: TransitionDemoExample[];
};

export type TransitionDecision = {
  whenToUse: string;
  motion: string;
  avoidWhen: string;
};

export type TransitionIdentitySpec = {
  source: {
    label: string;
    attribute:
      | "data-hero-exit-key"
      | "data-zoom-exit-key"
      | "data-iris-exit-key"
      | "data-dock-exit-key"
      | "data-unfold-exit-key"
      | "data-container-exit-key";
  };
  destination: {
    label: string;
    attribute:
      | "data-hero-enter-key"
      | "data-zoom-enter-key"
      | "data-iris-enter-key"
      | "data-dock-enter-key"
      | "data-unfold-enter-key"
      | "data-container-enter-key";
  };
  keyRole: string;
  rules: string[];
  failure: string;
  code: string;
};

/** An opt-in marker for chrome of the moving page, with the constraint behind it. */
export type TransitionPageChromeSpec = {
  attribute: "data-zoom-chrome";
  lead: string;
  rules: string[];
  code: string;
  /** The engine behavior the marker works around, and layouts that avoid it. */
  constraint: {
    title: string;
    body: string;
    structures: string[];
    note: string;
  };
};

export type TransitionDoc = {
  name: string;
  /** One-liner used on the catalog card. */
  blurb: string;
  use: UseKind;
  /** Intro paragraph for the detail page header. */
  intro: string;
  /** The product decision this motion should encode. */
  decision: TransitionDecision;
  /** Natural route rule for this effect in the usage example. */
  ruleStyle: "stack" | "target" | "pair" | "ordered" | "fallback";
  markup?: string;
  identity?: TransitionIdentitySpec;
  /** Zoom: chrome of the detail page that must stay out of the tile. */
  pageChrome?: TransitionPageChromeSpec;
  variants: TransitionVariant[];
};

function mobileGif(file: string, alt: string): TransitionGif {
  return {
    src: `/docs/transitions/${file}.gif`,
    alt,
    width: 360,
    height: 696,
  };
}

function webGif(
  file: string,
  alt: string,
  height: 360 | 400 = 400,
): TransitionGif {
  return {
    src: `/docs/transitions/${file}.gif`,
    alt,
    width: 640,
    height,
  };
}

export const TRANSITION_DOCS: TransitionDoc[] = [
  {
    name: "drill",
    blurb: "Mobile hierarchy with an unmistakable back direction.",
    use: "drill-in",
    intro:
      "Drill gives parent-to-child navigation the push/pop language familiar from mobile navigation stacks.",
    decision: {
      whenToUse:
        "Use it for a list opening a detail, or any parent route opening one child level.",
      motion:
        "The child enters from the side; going back reverses the motion and reveals the parent.",
      avoidWhen:
        "Avoid it for peer tabs, filters, or destinations with no parent-child relationship.",
    },
    ruleStyle: "stack",
    variants: [
      {
        label: "parallax",
        settings: [{ kind: "type", value: "parallax" }],
        isDefault: true,
        args: 'type: "parallax"',
        ux: "The child slides over the parent while the parent recedes slightly. This layered depth makes hierarchy easiest to read.",
        gif: mobileGif(
          "drill-parallax",
          "A product list recedes while its detail page slides in, then reverses back to the list.",
        ),
        demos: [
          {
            enterPath: "/demo/gamja-market/products/p-001",
            exitPath: "/demo/gamja-market",
          },
          {
            enterPath: "/demo/kakao-talk/chats/c-001",
            exitPath: "/demo/kakao-talk/chats",
          },
          {
            enterPath: "/demo/rove/review",
            exitPath: "/demo/rove/rides",
            platform: "mobile",
          },
        ],
      },
      {
        label: "slide",
        settings: [{ kind: "type", value: "slide" }],
        args: 'type: "slide"',
        ux: "Both pages move on one flat plane. Choose it when the parent-child relationship is clear without extra depth.",
        gif: mobileGif(
          "drill-slide",
          "A search result page slides flat into its child page and back without parallax.",
        ),
        demos: [
          {
            enterPath:
              "/demo/pinterest/search/%EC%97%AC%EC%9E%90%20%EC%B9%98%EB%A7%88",
            exitPath: "/demo/pinterest/search",
          },
        ],
      },
      {
        label: "deck",
        args: 'type: "deck"',
        ux: "Deck stacks a rounded itinerary over the trip list.",
        demos: [
          {
            enterPath: "/demo/roam/kyoto",
            exitPath: "/demo/roam",
            platform: "mobile",
          },
          {
            enterPath: "/demo/roam/kyoto/place",
            exitPath: "/demo/roam/kyoto",
            platform: "mobile",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "deck",
          },
        ],
        gif: mobileGif(
          "drill-deck",
          "Deck stacks a rounded itinerary over the trip list.",
        ),
      },
    ],
  },
  {
    name: "fade",
    blurb: "A calm, directionless fade-through.",
    use: "top-level",
    intro:
      "Fade uses a fade-through sequence: the outgoing page fades first, then the incoming page appears.",
    decision: {
      whenToUse:
        "Use it for calm switches between unrelated screens or top-level destinations.",
      motion:
        "The old page fades out before the new page fades in, so the surfaces do not compete.",
      avoidWhen:
        "Avoid it when hierarchy, order, or travel direction should remain visible.",
    },
    // Fade is the catch-all, so its usage example is the low-priority
    // fallback rule the rest of the docs recommend — not a from/to pair.
    ruleStyle: "fallback",
    variants: [
      {
        label: "fade-through",
        isDefault: true,
        args: "",
        ux: "A single neutral behavior with no directional cue. It is sequential, not a symmetric cross-fade.",
        gif: webGif(
          "fade-default",
          "One editorial page fades away before the next page fades into view.",
        ),
        demos: [
          {
            enterPath: "/demo/silent-room/tension",
            exitPath: "/demo/silent-room",
            platform: "web",
          },
        ],
      },
    ],
  },
  {
    name: "slide",
    blurb: "Ordered sibling screens moving side to side.",
    use: "sibling",
    intro:
      "Slide turns route order into a simple horizontal direction for peer screens.",
    decision: {
      whenToUse:
        "Use it for tabs, steps, dates, or other siblings with an obvious previous and next.",
      motion:
        "Forward pushes the current page left; backward reverses the same movement.",
      avoidWhen:
        "Avoid it for parent-to-child navigation or unordered destinations.",
    },
    ruleStyle: "ordered",
    variants: [
      {
        label: "slide",
        isDefault: true,
        args: "",
        ux: "One behavior: a direct horizontal push whose direction comes from the ordered route list.",
        gif: mobileGif(
          "slide-default",
          "Peer profile tabs push horizontally in route order and reverse when going back.",
        ),
        demos: [
          {
            enterPath: "/demo/instagram/profile/deaseungseung94/reels",
            exitPath: "/demo/instagram/profile/deaseungseung94",
          },
          {
            enterPath: "/demo/google-photos/p/ph-002",
            exitPath: "/demo/google-photos/p/ph-001",
            platform: "mobile",
          },
        ],
      },
    ],
  },
  {
    name: "axis",
    blurb: "Material shared-axis motion along x, y, or z.",
    use: "sibling",
    intro:
      "Axis coordinates translation, scale, and fade along one spatial axis. Choose the axis that matches the relationship in your UI.",
    decision: {
      whenToUse:
        "Use it for restrained Material-style movement between related peer screens.",
      motion:
        "Both pages coordinate along x, y, or z; route order supplies direction where the chosen type supports it.",
      avoidWhen: "Avoid it when the screens have no believable spatial axis.",
    },
    ruleStyle: "ordered",
    variants: [
      {
        label: "x · default",
        settings: [
          { kind: "type", value: "x" },
          { kind: "variant", value: "default" },
        ],
        isDefault: true,
        args: 'type: "x"',
        ux: "A fluid horizontal shared-axis transition. Route order decides left and right.",
        gif: mobileGif(
          "axis-x-default",
          "Two checkout steps move along a fluid horizontal shared axis.",
        ),
        demos: [
          {
            enterPath: "/demo/air-bnb/listings/l-003/checkout/method",
            exitPath: "/demo/air-bnb/listings/l-003/checkout/review",
          },
        ],
      },
      {
        label: "x · snappy",
        settings: [
          { kind: "type", value: "x" },
          { kind: "variant", value: "snappy" },
        ],
        args: 'type: "x", variant: "snappy"',
        ux: "The same horizontal model with a tighter spring for fast, compact interfaces.",
        gif: mobileGif(
          "axis-x-snappy",
          "Two messaging screens switch with a quick horizontal shared-axis spring.",
        ),
        demos: [
          {
            enterPath: "/demo/kakao-talk/chats",
            exitPath: "/demo/kakao-talk",
          },
        ],
      },
      {
        label: "y · default",
        settings: [
          { kind: "type", value: "y" },
          { kind: "variant", value: "default" },
        ],
        args: 'type: "y"',
        ux: "A vertical shared axis whose direction reverses with route order.",
      },
      {
        label: "y · non-directional",
        settings: [
          { kind: "type", value: "y" },
          { kind: "variant", value: "non-directional" },
        ],
        args: 'type: "y", variant: "non-directional"',
        ux: "Every destination enters with the same vertical gesture, even when route order reverses.",
        gif: mobileGif(
          "axis-y-non-directional",
          "Video destinations always enter with the same vertical shared-axis gesture.",
        ),
        demos: [
          {
            enterPath: "/demo/youtube-mobile/subscriptions",
            exitPath: "/demo/youtube-mobile",
          },
        ],
      },
      {
        label: "z · default",
        settings: [
          { kind: "type", value: "z" },
          { kind: "variant", value: "default" },
        ],
        args: 'type: "z"',
        ux: "Pages scale through depth, similar to a restrained container transform.",
        demos: [
          {
            enterPath: "/demo/material-mail/search",
            exitPath: "/demo/material-mail",
          },
        ],
      },
    ],
  },
  {
    name: "scroll",
    blurb: "A vertical sequence between full web pages.",
    use: "sibling",
    intro:
      "Scroll makes full web pages travel like a vertical sequence. It is a page transition, not browser scroll-position restoration.",
    decision: {
      whenToUse:
        "Use it for full-viewport web chapters, showcases, or an editorial sequence that should feel vertically continuous.",
      motion:
        "The next page travels upward into view; directional mode reverses that travel when users go back.",
      avoidWhen:
        "Avoid it for mobile app navigation, ordinary document scrolling, or pages that are not part of one sequence.",
    },
    ruleStyle: "ordered",
    variants: [
      {
        label: "directional",
        settings: [{ kind: "type", value: "directional" }],
        isDefault: true,
        args: 'type: "directional"',
        ux: "Route order decides direction: forward travels up and backward travels down.",
      },
      {
        label: "non-directional",
        settings: [{ kind: "type", value: "non-directional" }],
        args: 'type: "non-directional"',
        ux: "Every destination enters upward, including the return trip.",
        gif: webGif(
          "scroll-non-directional",
          "The ssgoi.dev home page and an Airbnb demo detail page replace each other with upward web-page motion.",
          360,
        ),
        demos: [
          {
            enterPath: "/showcase/air-bnb",
            exitPath: "/",
            platform: "web",
          },
        ],
      },
    ],
  },
  {
    name: "sheet",
    blurb: "A temporary task rising over its origin on mobile or web.",
    use: "drill-in",
    intro:
      "Sheet opens a temporary task from the bottom on mobile or web while preserving a visual relationship with the page beneath it.",
    decision: {
      whenToUse:
        "Use it for compose, filters, settings, or a short task that should keep its origin in context.",
      motion:
        "The task rises from the bottom; the background can stay still, scale back, or blur.",
      avoidWhen:
        "Avoid it for a permanent top-level destination or a deep flow that needs its own navigation stack.",
    },
    ruleStyle: "target",
    variants: [
      {
        label: "static",
        settings: [{ kind: "type", value: "static" }],
        isDefault: true,
        args: 'type: "static"',
        ux: "The sheet rises while the page underneath stays fixed. The clearest, quietest option.",
        gif: {
          ...mobileGif(
            "sheet-static",
            "A temporary task slides up as a bottom sheet over a stationary page.",
          ),
          label: "Mobile · Gamja Market",
        },
        extraGifs: [
          {
            ...webGif(
              "sheet-static-web",
              "A YouTube Music now-playing screen rises over the stationary desktop web app, then closes back to the home screen.",
              360,
            ),
            label: "Web · YouTube Music",
          },
        ],
        demos: [
          {
            enterPath: "/demo/gamja-market/review/o-001",
            exitPath: "/demo/gamja-market",
          },
          {
            enterPath: "/demo/youtube-music-web/watch?v=wggigwtz4dQ",
            exitPath: "/demo/youtube-music-web",
            platform: "web",
          },
        ],
      },
      {
        label: "scale",
        settings: [{ kind: "type", value: "scale" }],
        args: 'type: "scale"',
        ux: "The page scales back as the sheet rises, creating stacked-card depth.",
        gif: mobileGif(
          "sheet-scale",
          "A reply sheet rises while the open conversation recedes.",
        ),
        demos: [
          {
            enterPath: "/demo/material-mail/compose?reply=m-001&mode=reply",
            exitPath: "/demo/material-mail/m/m-001",
          },
          {
            enterPath: "/demo/daymark/new",
            exitPath: "/demo/daymark",
            platform: "mobile",
          },
          {
            enterPath: "/demo/banana-music/queue",
            exitPath: "/demo/banana-music/player",
            platform: "mobile",
          },
          {
            enterPath: "/demo/mango-bank/cards",
            exitPath: "/demo/mango-bank",
            platform: "mobile",
          },
        ],
      },
      {
        label: "blur",
        settings: [{ kind: "type", value: "blur" }],
        args: 'type: "blur"',
        ux: "A live backdrop sits between the two pages, blurring and dimming the origin while the sheet rises above it.",
        gif: mobileGif(
          "sheet-blur",
          "A compose sheet rises while the originating page recedes into blur.",
        ),
        demos: [
          {
            enterPath: "/demo/voyage/compose",
            exitPath: "/demo/voyage",
          },
        ],
      },
    ],
  },
  {
    name: "hero",
    blurb: "One or more shared elements continue into the next page.",
    use: "drill-in",
    intro:
      "Hero preserves the identity of matching elements across two pages while the surrounding surfaces change.",
    decision: {
      whenToUse:
        "Use it when a thumbnail, avatar, or other stable entity appears on both pages and should visibly continue.",
      motion:
        "Each matched element morphs from its source bounds into its destination bounds; multiple distinct pairs can move together.",
      avoidWhen:
        "Avoid it when there is no stable shared identity. If one card should open into the whole page, Zoom is usually clearer.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Source page",
        attribute: "data-hero-exit-key",
      },
      destination: {
        label: "Destination page",
        attribute: "data-hero-enter-key",
      },
      keyRole:
        "The attribute value is the element's stable identity. Source and destination values must match exactly.",
      rules: [
        "You may mark multiple distinct key pairs; Hero animates every pair it can match.",
        "Keep each key unique inside the boundary that moves. When routes are kept alive (React Activity, Next.js cacheComponents), that includes every hidden route inside it, not only the visible page.",
        "If a key is on more than one element, the first rendered one is used (the first in DOM order when none is rendered), and development builds warn once per key.",
        "Pairs without a matching key on the other page are skipped.",
        'Corners are read from the CSS border-radius, each corner separately. To state them yourself, add data-hero-radius to the keyed element: "16", or "16 16 0 0" in border-radius order.',
      ],
      failure:
        "With no matching pairs, Hero has no shared element to animate and becomes a no-op.",
      code: `{/* Source: list or collapsed page */}
<img
  data-hero-exit-key={item.id}
  src={item.thumbnail}
  alt={item.alt}
/>

{/* Destination: detail or expanded page */}
<img
  data-hero-enter-key={item.id}
  src={item.full}
  alt={item.alt}
/>`,
    },
    variants: [
      {
        label: "static · default",
        settings: [
          { kind: "type", value: "static" },
          { kind: "variant", value: "default" },
        ],
        isDefault: true,
        args: 'type: "static"',
        ux: "The surrounding pages switch without a surface fade while the shared element continues between them.",
      },
      {
        label: "fade · default",
        settings: [
          { kind: "type", value: "fade" },
          { kind: "variant", value: "default" },
        ],
        args: 'type: "fade"',
        ux: "The surrounding pages fade as the shared element continues, softening the hand-off.",
        gif: mobileGif(
          "hero-fade-default",
          "A photo morphs into its detail position while the surrounding pages fade.",
        ),
        demos: [
          {
            enterPath: "/demo/google-photos/p/ph-001",
            exitPath: "/demo/google-photos",
          },
          {
            enterPath: "/demo/index-supply/grid",
            exitPath: "/demo/index-supply",
            platform: "web",
          },
          {
            enterPath: "/demo/mango-bank/cards/travel",
            exitPath: "/demo/mango-bank/cards",
            platform: "mobile",
          },
        ],
        extraGifs: [
          {
            ...webGif(
              "hero-index",
              "The selected photograph connects list and grid views.",
            ),
            label: "Index Supply",
            exitPath: "/demo/index-supply",
          },
        ],
      },
      {
        label: "static · smooth",
        settings: [
          { kind: "type", value: "static" },
          { kind: "variant", value: "smooth" },
        ],
        args: 'type: "static", variant: "smooth"',
        ux: "Smooth changes the shared element's interpolation for a softer, more continuous morph. It is independent of the static/fade type.",
        gif: webGif(
          "hero-static-smooth",
          "Several photo elements smoothly morph into a gallery while the page surfaces switch directly.",
        ),
        demos: [
          {
            enterPath: "/demo/airbnb-photo-tour/photos/kitchen-1",
            exitPath: "/demo/airbnb-photo-tour",
            platform: "web",
          },
        ],
      },
      {
        label: "fade · smooth",
        settings: [
          { kind: "type", value: "fade" },
          { kind: "variant", value: "smooth" },
        ],
        args: 'type: "fade", variant: "smooth"',
        ux: "Combines the smooth shared-element interpolation with a fading page hand-off.",
      },
    ],
  },
  {
    name: "zoom",
    blurb: "One selected card or image opens into a whole detail page.",
    use: "drill-in",
    intro:
      "The whole detail page unfolds from the selected card or image, using that element as its spatial anchor.",
    decision: {
      whenToUse:
        "Use it when a selected card or image should visibly open into its dedicated detail page.",
      motion:
        "One matched source expands toward the destination while the rest of the page follows the chosen type.",
      avoidWhen:
        "Avoid it when several shared elements should move together, or when the detail page cannot provide exactly one destination marker.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Source page",
        attribute: "data-zoom-exit-key",
      },
      destination: {
        label: "Destination page",
        attribute: "data-zoom-enter-key",
      },
      keyRole:
        "The value identifies the selected entity. The destination key must exactly match the source card or image that opened it.",
      rules: [
        "A list may contain many exit markers as long as each key is unique inside the boundary that moves. When routes are kept alive (React Activity, Next.js cacheComponents), that includes every hidden route inside it, not only the visible page.",
        "The detail page must contain exactly one rendered enter marker. Enter markers of hidden kept-alive routes are ignored.",
        "If a key is on more than one element, the first rendered one is used (the first in DOM order when none is rendered), and development builds warn once per key.",
        'Corners are read from the CSS border-radius, each corner separately. To state them yourself, add data-zoom-radius to the keyed element: "16", or "16 16 0 0" in border-radius order.',
      ],
      failure:
        "An empty, missing, or mismatched key is a no-op. Zero or more than one rendered enter marker on the destination is also a no-op.",
      code: `{/* Source: many unique cards are allowed */}
<img
  data-zoom-exit-key={photo.id}
  src={photo.thumbnail}
  alt={photo.alt}
/>

{/* Destination: exactly one enter marker */}
<img
  data-zoom-enter-key={photo.id}
  src={photo.full}
  alt={photo.alt}
/>`,
    },
    pageChrome: {
      attribute: "data-zoom-chrome",
      lead: "The detail page is the tile: the whole page scales up from the card, behind a window that opens from the shared image. A bar pinned to the viewport is part of that page, so it can show inside the small tile. Mark it and Zoom does not paint it while its page is moving.",
      rules: [
        "On open, a marked element stays hidden through the move and fades in over 150 ms as the tile comes to rest. On back it is hidden from the first frame.",
        "It applies to the page that is the tile, the detail page, in every type and variant. Unmarked elements are never touched.",
        "Only inline opacity is written, so layout and focus do not change, and the value is put back exactly as it was when the transition ends or is interrupted.",
        "The marker is read when the transition starts. Render the element with the page: one inserted mid-transition is picked up from the next transition on.",
      ],
      code: `{/* Detail page */}
<img
  data-zoom-enter-key={product.id}
  src={product.photo}
  alt={product.name}
/>

{/* Not painted while this page is the zoom tile */}
<footer data-zoom-chrome className="sticky bottom-0">
  <button>Add to cart</button>
</footer>`,
      constraint: {
        title: "Sticky bars and WebKit",
        body: "WebKit, the engine behind Safari and every iOS browser, resolves position: sticky against the scaled box of a scroll container that is the zoomed page, or is inside it. While the tile is at scale s, a bar with bottom: 0 sits height × s × (1 − s) above the page's bottom edge, over the image, and moves at a different rate than the tile. Chromium keeps it on the edge. This is engine behavior, not something Zoom rewrites: it never changes the position of your sticky or fixed elements. Two layouts keep an unmarked bar where it belongs:",
        structures: [
          "Make the page a flex column and put the bar after the page's inner scroller, as a normal element instead of a sticky one. It stays on the page's bottom edge, where the tile window only reaches it near full size.",
          "Let a scroller outside the page's boundary do the scrolling. WebKit then places the sticky bar correctly, but on a page taller than the screen the bar sits mid-page, and the tile window passes it part-way through the move in every browser.",
        ],
        note: "data-zoom-chrome is the direct fix for both: the bar is out of the picture until the page is at rest.",
      },
    },
    variants: [
      {
        label: "static · default",
        settings: [
          { kind: "type", value: "static" },
          { kind: "variant", value: "default" },
        ],
        isDefault: true,
        args: 'type: "static"',
        ux: "The originating surface stays visually steady while the selected content opens above it. Controls drawn over the shared image, and any list chrome the card sits under (a tab bar, a badge), crossfade with the tile instead of popping when it lands.",
        gif: mobileGif(
          "zoom-static-default",
          "A selected post opens into its detail page over a visually steady background.",
        ),
        demos: [
          {
            enterPath: "/demo/instagram/feed/p-001",
            exitPath: "/demo/instagram/profile/deaseungseung94",
          },
        ],
      },
      {
        label: "static · fade",
        settings: [
          { kind: "type", value: "static" },
          { kind: "variant", value: "fade" },
        ],
        args: 'type: "static", variant: "fade"',
        ux: "Fades the whole detail page around the shared image, not only what overlaps it, while retaining the same anchored zoom.",
      },
      {
        label: "expand · default",
        settings: [
          { kind: "type", value: "expand" },
          { kind: "variant", value: "default" },
        ],
        args: 'type: "expand"',
        ux: "The selected card grows into the detail surface, making containment feel explicit.",
        gif: mobileGif(
          "zoom-expand-default",
          "A selected card expands until it becomes the full detail surface.",
        ),
        demos: [
          {
            enterPath: "/demo/pinterest/feed/pin-1",
            exitPath: "/demo/pinterest",
          },
        ],
      },
      {
        label: "expand · fade",
        settings: [
          { kind: "type", value: "expand" },
          { kind: "variant", value: "fade" },
        ],
        args: 'type: "expand", variant: "fade"',
        ux: "Keeps the card-to-surface expansion but fades surrounding content for a softer reveal.",
        demos: [
          {
            enterPath: "/demo/voyage/story/s-001",
            exitPath: "/demo/voyage",
          },
        ],
      },
      {
        label: "blur · default",
        settings: [
          { kind: "type", value: "blur" },
          { kind: "variant", value: "default" },
        ],
        args: 'type: "blur"',
        ux: "The background loses focus as the selected content advances, creating a strong focus pull.",
      },
      {
        label: "blur · fade",
        settings: [
          { kind: "type", value: "blur" },
          { kind: "variant", value: "fade" },
        ],
        args: 'type: "blur", variant: "fade"',
        ux: "Combines the focus-pull blur type with the optional fade modifier.",
        gif: mobileGif(
          "zoom-blur-fade",
          "A listing image zooms into detail as the background blurs and fades.",
        ),
        demos: [
          {
            enterPath: "/demo/air-bnb/listings/l-003",
            exitPath: "/demo/air-bnb",
          },
        ],
      },
    ],
  },
  {
    name: "strip",
    blurb: "A perspective page swap with card-deck energy.",
    use: "decorative",
    intro:
      "Strip translates both pages through a shallow ±20° perspective turn, like exchanging cards in a deck.",
    decision: {
      whenToUse:
        "Use it for a gallery, portfolio, or selected card-deck moment that benefits from a strong perspective cue.",
      motion:
        "Pages translate past one another while tilting in perspective; it is not a full Y-axis flip.",
      avoidWhen:
        "Avoid it for frequent utility navigation or motion-sensitive experiences.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "strip",
        isDefault: true,
        args: "",
        ux: "One expressive behavior: a translated perspective swap between whole pages.",
        gif: webGif(
          "strip-default",
          "Two portfolio pages trade places with a shallow perspective turn.",
        ),
        demos: [
          {
            enterPath: "/demo/nora-hale/about",
            exitPath: "/demo/nora-hale",
            platform: "web",
          },
        ],
      },
    ],
  },
  {
    name: "film",
    blurb: "A cinematic shrink-and-tile with framed corners.",
    use: "decorative",
    intro:
      "Film builds a cinematic scene at runtime, keeps video live, and coordinates the pages and viewfinder corners with multiple springs.",
    decision: {
      whenToUse:
        "Use it for a selected cinematic moment, title sequence, or media experience.",
      motion:
        "Whole pages shrink and tile through the frame while corner borders reinforce the film treatment.",
      avoidWhen:
        "Avoid it for frequent or simple navigation, and on performance-critical flows.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "default",
        isDefault: true,
        args: "",
        ux: "A runtime scene keeps video live while the pages and viewfinder corners move on coordinated spring timelines.",
        gif: webGif(
          "film-default",
          "Two cinematic pages shrink and tile through framed corners.",
          360,
        ),
        demos: [
          {
            enterPath: "/demo/lumen/cinematic-eye",
            exitPath: "/demo/lumen",
            platform: "web",
          },
        ],
      },
      {
        label: "borderColor",
        settings: [{ kind: "option", value: "borderColor" }],
        args: 'options: { borderColor: "#f97316" }',
        ux: "This does not change the motion. It only customizes the cinematic corner-border color.",
      },
    ],
  },
  {
    name: "rotate",
    blurb: "A whole-page planar spin.",
    use: "decorative",
    intro:
      "Rotate spins the outgoing and incoming pages through opposite 180° turns in the screen plane.",
    decision: {
      whenToUse:
        "Use it for a playful or emphatic switch where a full-screen spin fits the product personality.",
      motion:
        "The outgoing page rotates to 180° and disappears halfway; the incoming page unwinds from -180°.",
      avoidWhen:
        "Avoid it for frequent utility navigation, dense reading flows, or motion-sensitive contexts.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "rotate",
        isDefault: true,
        args: "",
        ux: "One behavior: opposite planar half-turns with a clean midpoint hand-off.",
        gif: webGif(
          "rotate-default",
          "One product page spins away as the destination spins into place.",
        ),
        demos: [
          {
            enterPath: "/demo/honeydrop/drop",
            exitPath: "/demo/honeydrop",
            platform: "web",
          },
        ],
      },
    ],
  },
  {
    name: "jaemin",
    blurb: "A playful rotated zoom for a signature moment.",
    use: "decorative",
    intro:
      "Jaemin combines zoom and rotation into one deliberately playful page change.",
    decision: {
      whenToUse:
        "Use it for one special destination where product personality matters more than restraint.",
      motion:
        "The destination advances with a lively zoom and slight rotation.",
      avoidWhen:
        "Avoid it for everyday navigation, quick reading flows, or motion-sensitive contexts.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "jaemin",
        isDefault: true,
        args: "",
        ux: "One signature behavior: a rotated zoom that makes the destination feel celebratory.",
        gif: webGif(
          "jaemin-default",
          "A playful page zooms and rotates into a colorful destination.",
        ),
        demos: [
          {
            enterPath: "/demo/yuzu-club/flavors",
            exitPath: "/demo/yuzu-club",
            platform: "web",
          },
        ],
      },
    ],
  },
  {
    name: "iris",
    blurb: "Reveal a scene through a circular window.",
    use: "decorative",
    intro:
      'Use options.origin = "trigger" (default) for a marked point or "center" for the center of the page.',
    decision: {
      whenToUse: "A product hotspot or a visual motif anchors the next scene.",
      motion:
        "A circle grows from the source marker to the farthest corner. Back closes it around the same point.",
      avoidWhen: "Skip the reveal for repeated actions like switching tabs.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Lens hotspot",
        attribute: "data-iris-exit-key",
      },
      destination: {
        label: "Detail page",
        attribute: "data-iris-enter-key",
      },
      keyRole:
        "Give the source and its detail the same stable key. The pair also works with keyboard navigation and history Back.",
      rules: [
        "Keep exit keys unique in the source boundary.",
        "Use one enter key on the detail page. Without it, the first rendered source is used.",
      ],
      failure: "With no matching source, the circle opens from the center.",
      code: '<a href="/detail/42" data-iris-exit-key="42">Open</a>\n\n<main data-iris-enter-key="42">Details</main>',
    },
    variants: [
      {
        label: "trigger",
        args: 'options: { origin: "trigger" }',
        ux: "A circular window opens from the mirrored lens onto a studio view of the frame.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/orbit/alpine",
            exitPath: "/demo/orbit",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "option",
            value: "origin: trigger",
          },
        ],
        gif: webGif(
          "iris",
          "A circular window opens from the mirrored lens onto a studio view of the frame.",
        ),
      },
      {
        label: "center",
        args: 'options: { origin: "center" }',
        settings: [
          {
            kind: "option",
            value: "origin: center",
          },
        ],
        ux: "Use the center even when the page has a marked source.",
      },
    ],
  },
  {
    name: "curtain",
    blurb: "Carry a brand color between chapters.",
    use: "decorative",
    intro:
      "Set options.color for the panel (default #2545ff), options.label for optional plain text and options.textColor for the label (default white). Keep the label short.",
    decision: {
      whenToUse:
        "A studio or campaign needs a short visual break between projects.",
      motion:
        "A panel sweeps up, covers the page swap, then clears the next project. Back sweeps down.",
      avoidWhen:
        "Avoid a full cover when users need to compare two screens quickly.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "wordmark",
        args: 'options: {color: "#2545ff", label: "Forma®"}',
        ux: "A cobalt curtain carries the studio wordmark between projects.",
        demos: [
          {
            enterPath: "/demo/forma/phase",
            exitPath: "/demo/forma",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "option",
            value: "label",
          },
        ],
        gif: webGif(
          "curtain",
          "A cobalt curtain carries the studio wordmark between projects.",
        ),
      },
      {
        label: "plain",
        args: "",
        isDefault: true,
        ux: "Cover the swap with a solid cobalt panel.",
      },
    ],
  },
  {
    name: "split",
    blurb: "Part a page along a central seam.",
    use: "decorative",
    intro:
      "The default vertical seam opens left and right. A horizontal seam opens up and down. Use a viewport-sized boundary inside a clipped shell.",
    decision: {
      whenToUse: "A full-bleed photograph opens onto a project or a chapter.",
      motion:
        "Two halves slide apart as the next scene settles from a slight zoom. Back brings the halves together.",
      avoidWhen:
        "Use a simple fade for live video, canvas, or very long pages. The second half uses a temporary DOM copy.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "vertical",
        args: 'type: "vertical"',
        ux: "The facade splits down the middle to reveal a residential project.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/mono/residence",
            exitPath: "/demo/mono",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
        ],
        gif: webGif(
          "split",
          "The facade splits down the middle to reveal a residential project.",
        ),
      },
      {
        label: "horizontal",
        args: 'type: "horizontal"',
        settings: [
          {
            kind: "type",
            value: "horizontal",
          },
        ],
        ux: "Open the page toward the top and bottom edges.",
      },
    ],
  },
  {
    name: "dock",
    blurb: "Expand a compact bar into a full screen.",
    use: "drill-in",
    intro:
      "Match the base color of both surfaces. Place the expanded gradient on a separate data-dock-backdrop layer. Use data-dock-part for the cover and data-dock-controls for the title and buttons.",
    decision: {
      whenToUse:
        "A mini player, workout or delivery tracker has a compact and a full view.",
      motion:
        "The cover stays in place until the compact labels clear, then expands. The title enters below the moving artwork. Back restores the compact colors before the detail disappears.",
      avoidWhen: "Choose zoom for a single image that fills the page.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Mini player",
        attribute: "data-dock-exit-key",
      },
      destination: {
        label: "Detail page",
        attribute: "data-dock-enter-key",
      },
      keyRole:
        "Give the source and its detail the same stable key. The pair also works with keyboard navigation and history Back.",
      rules: [
        "Keep exit keys unique in the source boundary.",
        "Use one enter key on the detail page. Without it, the first rendered source is used.",
      ],
      failure:
        "With no matching bar, the full player opens from the bottom edge. Unmatched parts stay in place.",
      code: '<a href="/detail/42" data-dock-exit-key="42" style={{ background: "#302a2b" }}>\n  <img data-dock-part="cover" src={cover} alt="" />\n  <span>{title}</span>\n</a>\n\n<main data-dock-enter-key="42" style={{ position: "relative", isolation: "isolate", background: "#302a2b" }}>\n  <div data-dock-backdrop aria-hidden style={{ position: "absolute", inset: 0, zIndex: -1, background: "linear-gradient(160deg, #9f5441, #151419 82%)" }} />\n  <img data-dock-part="cover" src={cover} alt="" />\n  <h1 data-dock-controls>{title}</h1>\n  <div data-dock-controls>{controls}</div>\n</main>',
    },
    variants: [
      {
        label: "dock",
        args: "",
        ux: "One cover expands from the mini player. The title and controls appear below it.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/banana-music/player",
            exitPath: "/demo/banana-music",
            platform: "mobile",
          },
        ],
        gif: mobileGif(
          "dock",
          "One cover expands from the mini player. The title and controls appear below it.",
        ),
      },
    ],
  },
  {
    name: "unfold",
    blurb: "Open a receipt at the selected row.",
    use: "drill-in",
    intro:
      "Use a viewport-sized boundary. Let the list scroll inside it so the cut follows the visible row.",
    decision: {
      whenToUse: "A list of text rows opens details without a shared image.",
      motion:
        "The list separates at the center of the selected row. Back folds the list around that transaction again.",
      avoidWhen:
        "Avoid very large lists and live media. The lower half uses a temporary DOM copy.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Transaction row",
        attribute: "data-unfold-exit-key",
      },
      destination: {
        label: "Detail page",
        attribute: "data-unfold-enter-key",
      },
      keyRole:
        "Give the source and its detail the same stable key. The pair also works with keyboard navigation and history Back.",
      rules: [
        "Keep exit keys unique in the source boundary.",
        "Use one enter key on the detail page. Without it, the first rendered source is used.",
      ],
      failure: "With no matching row, the cut falls halfway down the page.",
      code: '<a href="/detail/42" data-unfold-exit-key="42">Open</a>\n\n<main data-unfold-enter-key="42">Details</main>',
    },
    variants: [
      {
        label: "unfold",
        args: "",
        ux: "The list opens at the selected transaction to show a receipt.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/mango-bank/receipt/coffee",
            exitPath: "/demo/mango-bank",
            platform: "mobile",
          },
        ],
        gif: mobileGif(
          "unfold",
          "The list opens at the selected transaction to show a receipt.",
        ),
      },
    ],
  },
  {
    name: "container",
    blurb: "Open a row or button into a detail surface.",
    use: "drill-in",
    intro:
      "Match a stable item key on the source and its opaque destination. Text stays at its natural size.",
    decision: {
      whenToUse: "A message, task or action button opens its own screen.",
      motion:
        "A mask grows from the row. A fill separates outgoing and incoming text. Back retraces the mask.",
      avoidWhen:
        "Prefer hero for a thumbnail that must remain visible throughout.",
    },
    ruleStyle: "pair",
    identity: {
      source: {
        label: "Inbox row",
        attribute: "data-container-exit-key",
      },
      destination: {
        label: "Message surface",
        attribute: "data-container-enter-key",
      },
      keyRole: "Match the same message ID on both screens.",
      rules: [
        "Keep each key unique within its moving boundary.",
        "Use an opaque background on the destination and keep the sender and text together.",
      ],
      failure:
        "When a message has been removed or either key is missing, the transition fades through instead.",
      code: '{/* Source row or button */}\n<a data-container-exit-key={mail.id} href={mail.url}>{mail.subject}</a>\n\n{/* Destination, inside the moving boundary */}\n<article data-container-enter-key={mail.id} style={{ background: "white" }}>\n  {mail.body}\n</article>',
    },
    variants: [
      {
        label: "container",
        args: "",
        ux: "A message expands from the selected row. The sender and subject clear before the full conversation appears.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/material-mail/m/m-001",
            exitPath: "/demo/material-mail",
            platform: "mobile",
          },
          {
            enterPath: "/demo/daymark/event",
            exitPath: "/demo/daymark",
            platform: "mobile",
          },
          {
            enterPath: "/demo/rove/search",
            exitPath: "/demo/rove",
            platform: "mobile",
          },
          {
            enterPath: "/demo/material-mail/compose",
            exitPath: "/demo/material-mail",
          },
          {
            enterPath: "/demo/material-mail/contact/m-001",
            exitPath: "/demo/material-mail/m/m-001",
          },
          { enterPath: "/demo/parcel/shipment/1042", exitPath: "/demo/parcel" },
        ],
        extraGifs: [
          {
            ...mobileGif(
              "container-compose",
              "The floating compose button opens into a new draft.",
            ),
            label: "Compose",
            exitPath: "/demo/material-mail",
          },
          {
            ...mobileGif(
              "container-contact",
              "A sender avatar opens a contact profile.",
            ),
            label: "Profile",
            exitPath: "/demo/material-mail/m/m-001",
          },
          {
            ...mobileGif(
              "container-parcel",
              "An order row expands into a shipment tracker.",
            ),
            label: "Parcel",
            exitPath: "/demo/parcel",
          },

          {
            ...mobileGif(
              "container-calendar",
              "An agenda slot expands into its appointment.",
            ),
            label: "Daymark",
            exitPath: "/demo/daymark",
          },
        ],
        gif: mobileGif(
          "container",
          "A message expands from the selected row. The sender and subject clear before the full conversation appears.",
        ),
      },
    ],
  },
  {
    name: "panel",
    blurb: "Change the height of a panel over a persistent scene.",
    use: "sibling",
    intro:
      "Keep the map outside the moving boundary. Use transparent page backgrounds and clip the surrounding layout. Anchor both opaque data-panel surfaces to the same bottom edge.",
    decision: {
      whenToUse:
        "The controls change while the map, camera feed or preview stays in place.",
      motion:
        "The taller panel starts at the shorter edge. The first set of controls leaves before the new choices appear.",
      avoidWhen:
        "Use sheet for dismissing a temporary task. Panel changes route states and does not track drags.",
    },
    ruleStyle: "pair",
    markup:
      '{/* Each route renders its own panel in the transparent boundary.\n    The shared map lives in the layout behind that boundary. */}\n<section data-panel style={{\n  position: "absolute", inset: "auto 0 0", background: "white",\n  borderRadius: "24px 24px 0 0", maxHeight: "65%", overflowY: "auto",\n}}>\n  <div>{children}</div>\n</section>',
    variants: [
      {
        label: "panel",
        args: "",
        ux: "A ride summary expands into a fare selector while the route stays visible.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/rove/rides",
            exitPath: "/demo/rove",
            platform: "mobile",
          },
          { enterPath: "/demo/rove/directions", exitPath: "/demo/rove" },
        ],
        gif: mobileGif(
          "panel",
          "A ride summary expands into a fare selector while the route stays visible.",
        ),
      },
    ],
  },
  {
    name: "mosaic",
    blurb: "Reveal a project through a grid of colored tiles.",
    use: "decorative",
    intro:
      "Set options.color to an opaque CSS color. The default is #ff5315. Keep persistent navigation outside the boundary.",
    decision: {
      whenToUse: "A studio or campaign marks a deliberate change of chapter.",
      motion:
        "Tile groups cover the viewport in a repeatable order. The pages swap under full coverage. Back reverses the pattern.",
      avoidWhen: "Avoid frequent navigation and transparent tile colors.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "mosaic",
        args: 'options: { color: "#ff5315" }',
        ux: "A grid covers the studio index in orange, then clears to reveal the speaker study.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/prism/project",
            exitPath: "/demo/prism",
            platform: "web",
          },
        ],
        gif: webGif(
          "mosaic",
          "A grid covers the studio index in orange, then clears to reveal the speaker study.",
        ),
      },
    ],
  },
  {
    name: "wipe",
    blurb: "Compare two aligned views through a moving edge.",
    use: "sibling",
    intro:
      "Keep both views the same size and place the product controls outside the moving boundary. Horizontal is the default.",
    decision: {
      whenToUse:
        "Compare finishes, light levels, filters or before-and-after images.",
      motion:
        "A straight edge reveals the incoming surface without translating either view. Back closes the same mask.",
      avoidWhen:
        "Avoid unrelated scenes or photos with very different framing.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "horizontal",
        args: 'type: "horizontal"',
        ux: "Daylight changes to lamplight while the selected size and product information stay in place.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/luma/night",
            exitPath: "/demo/luma",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "horizontal",
          },
        ],
        gif: webGif(
          "wipe",
          "Daylight changes to lamplight while the selected size and product information stay in place.",
        ),
      },
      {
        label: "vertical",
        args: 'type: "vertical"',
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
        ],
        ux: "Reveal the second view from top to bottom.",
      },
    ],
  },
  {
    name: "aperture",
    blurb: "A film gate reveals a photograph in two stages.",
    use: "decorative",
    intro:
      "The horizontal default opens wide first. Choose vertical to open tall first.",
    decision: {
      whenToUse:
        "An archive, photo collection or film still opens into a full-bleed image.",
      motion:
        "A horizontal opening grows wide before it expands vertically. Back closes the same window.",
      avoidWhen: "Prefer iris for a reveal centered on a particular hotspot.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "default",
        args: 'type: "horizontal"',
        ux: "A film gate reveals a photograph in two stages.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/focal/frame",
            exitPath: "/demo/focal",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "horizontal",
          },
        ],
        gif: webGif(
          "aperture",
          "A horizontal opening grows wide before it expands vertically. Back closes the same window.",
        ),
      },
      {
        label: "vertical",
        args: 'type: "vertical"',
        ux: "Open the tall axis first for a portrait.",
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
        ],
      },
    ],
  },
  {
    name: "ribbon",
    blurb: "Sweep a palette of color across a route change.",
    use: "decorative",
    intro:
      "Use opaque CSS colors in options.colors. The palette repeats across seven bands. The default horizontal direction moves left to right.",
    decision: {
      whenToUse:
        "Music lineups, campaign sections or collection launches share a recognizable palette.",
      motion:
        "Seven diagonal bands enter with a short stagger. The next screen appears after all seven bands cover the stage.",
      avoidWhen: "Avoid frequently repeated navigation or translucent colors.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "default",
        args: 'options: { colors: ["#ff5733", "#ffbfe3", "#5136ff"] }',
        ux: "Sweep a palette of color across a route change.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/tempo/lineup",
            exitPath: "/demo/tempo",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "horizontal",
          },
        ],
        gif: webGif(
          "ribbon",
          "Seven diagonal bands enter with a short stagger. The next screen appears after all seven bands cover the stage.",
        ),
      },
      {
        label: "vertical",
        args: 'type: "vertical"',
        ux: "Sweep the palette down the page.",
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
        ],
      },
    ],
  },
  {
    name: "parallax",
    blurb: "Let the scenery drift behind a moving headline.",
    use: "sibling",
    intro:
      "Mark one full-size image layer on each page with data-parallax. Set options.travel from 0 for fixed scenery to 1 for full page speed. The default is 0.3.",
    decision: {
      whenToUse:
        "Ordered chapters or lookbooks with a consistent full-screen crop.",
      motion:
        "Two page edges travel together. Full-bleed layers move a fraction of the distance while the type travels with the page.",
      avoidWhen:
        "Avoid moving controls, cropped tiles or text on the slower layer.",
    },
    ruleStyle: "pair",
    markup:
      '<article style={{ position: "relative", height: "100%" }}>\n  <div data-parallax style={{\n    position: "absolute", inset: 0, background: "url(/dunes.jpg) center / cover"\n  }} />\n  <h1 style={{position: "relative"}}>The Namib</h1>\n</article>',
    variants: [
      {
        label: "default",
        args: "options: { travel: 0.3 }",
        ux: "Let the scenery drift behind a moving headline.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/meridian/coast",
            exitPath: "/demo/meridian",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "horizontal",
          },
        ],
        gif: webGif(
          "parallax",
          "Two page edges travel together. Full-bleed layers move a fraction of the distance while the type travels with the page.",
        ),
      },
      {
        label: "vertical",
        args: 'type: "vertical"',
        ux: "Move the chapter and its background vertically.",
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
        ],
      },
    ],
  },
  {
    name: "cascade",
    blurb: "Bring a full-screen index into view in reading order.",
    use: "decorative",
    intro:
      "Add data-cascade-item to sibling rows on the destination. Mark the wrapper if a child already owns its own transform.",
    decision: {
      whenToUse:
        "A menu or chapter index needs to introduce a small number of choices.",
      motion:
        "An opaque page opens from the top. Its marked rows rise in sequence, with all delays inside a fixed time window.",
      avoidWhen:
        "Avoid nested markers or long lists. Unmarked content simply moves with the panel.",
    },
    ruleStyle: "pair",
    markup:
      '<nav style={{ height: "100%", background: "linen" }}>\n  {links.map(link => (\n    <div key={link.href} data-cascade-item>\n      <a href={link.href}>{link.label}</a>\n    </div>\n  ))}\n</nav>',
    variants: [
      {
        label: "default",
        args: "",
        ux: "Bring a full-screen index into view in reading order.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/loom/menu",
            exitPath: "/demo/loom",
            platform: "web",
          },
        ],
        gif: webGif(
          "cascade",
          "An opaque page opens from the top. Its marked rows rise in sequence, with all delays inside a fixed time window.",
        ),
      },
    ],
  },
  {
    name: "blind",
    blurb: "Cover the view with a set of shutters.",
    use: "decorative",
    intro:
      "The type sets the axis of travel. The default horizontal sweep moves from the left. Use the alternating variant to send neighboring slats in opposite directions.",
    decision: {
      whenToUse:
        "A product story cuts between a whole object and its material.",
      motion:
        "The outgoing slats close before the incoming slats retract. Alternating slats start at opposite edges.",
      avoidWhen:
        "Avoid transparent destinations or a flow that needs to stay continuously visible.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "alternating",
        args: 'type: "vertical", variant: "alternating"',
        ux: "Cover the view with a set of shutters.",
        isDefault: false,
        demos: [
          {
            enterPath: "/demo/loom/materials",
            exitPath: "/demo/loom",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "vertical",
          },
          {
            kind: "variant",
            value: "alternating",
          },
        ],
        gif: webGif(
          "blind",
          "The outgoing slats close before the incoming slats retract. Alternating slats start at opposite edges.",
        ),
      },
      {
        label: "default",
        isDefault: true,
        args: "",
        ux: "A uniform horizontal sweep covers and uncovers the page.",
      },
    ],
  },
  {
    name: "wave",
    blurb: "Reveal a new page along a moving crest.",
    use: "decorative",
    intro: "The up direction starts at the bottom. Down starts at the top.",
    decision: {
      whenToUse:
        "A fragrance, beverage or coastal story needs a soft chapter change.",
      motion:
        "A wave rises from the bottom edge. Its height tapers as it reaches the opposite side. Back restores the original page along the same curve.",
      avoidWhen:
        "Skip decorative motion for frequently repeated tasks. Use wipe for precise before-and-after comparisons.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "up",
        args: 'type: "up"',
        ux: "Open a fragrance bottle into a list of scent notes.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/mare/notes",
            exitPath: "/demo/mare",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "up",
          },
        ],
        gif: webGif(
          "wave",
          "A wave rises from the bottom edge. Its height tapers as it reaches the opposite side. Back restores the original page along the same curve.",
        ),
      },
      {
        label: "down",
        args: 'type: "down"',
        ux: "Open from the top edge.",
        settings: [
          {
            kind: "type",
            value: "down",
          },
        ],
      },
    ],
  },
  {
    name: "folio",
    blurb: "Turn a cover around its spine.",
    use: "decorative",
    intro:
      "The type chooses the fixed spine edge. Use a clipped, viewport-sized wrapper for the perspective turn.",
    decision: {
      whenToUse:
        "A journal, digital catalog or invitation has a cover and an inside.",
      motion:
        "The outgoing cover pivots away in perspective. The inside page stays flat and brightens as the cover clears.",
      avoidWhen:
        "Avoid using a full turn for sibling tabs or a long scrolling page.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "left",
        args: 'type: "left"',
        ux: "Open a magazine cover to an editorial spread.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/pleat/issue",
            exitPath: "/demo/pleat",
            platform: "web",
          },
        ],
        settings: [
          {
            kind: "type",
            value: "left",
          },
        ],
        gif: webGif(
          "folio",
          "The outgoing cover pivots away in perspective. The inside page stays flat and brightens as the cover clears.",
        ),
      },
      {
        label: "right",
        args: 'type: "right"',
        ux: "Keep the right side of the cover fixed.",
        settings: [
          {
            kind: "type",
            value: "right",
          },
        ],
      },
    ],
  },
  {
    name: "rail",
    blurb: "Move a colored divider between two views.",
    use: "decorative",
    intro:
      "Set options.color to an opaque CSS color. The default is #ff4928. Clip the moving boundary inside a positioned shell.",
    decision: {
      whenToUse: "Adjacent workspaces or chapters share a strong brand accent.",
      motion:
        "The leading edge pushes the catalog aside. The trailing edge uncovers the next view without stretching its type.",
      avoidWhen:
        "Choose panel when a single control surface changes height over a persistent map.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "default",
        args: 'options: { color: "#ff4928" }',
        ux: "Move from a synthesizer catalog into a playable sound lab.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/tone/studio",
            exitPath: "/demo/tone",
            platform: "web",
          },
        ],
        gif: webGif(
          "rail",
          "The leading edge pushes the catalog aside. The trailing edge uncovers the next view without stretching its type.",
        ),
      },
    ],
  },
  {
    name: "portal",
    blurb: "Change scenes inside a smaller frame.",
    use: "decorative",
    intro:
      "Set options.scale to the size of the reduced frame. The default is 0.54. The value is limited to 0.2 through 0.9. The surrounding wrapper supplies the matte color.",
    decision: {
      whenToUse:
        "Two cinematic views need a short, deliberate pause between them.",
      motion:
        "The view shrinks into a central frame, dissolves to the next camera angle, then expands back to full size.",
      avoidWhen:
        "Avoid frequent navigation and scenes that require continuous reading.",
    },
    ruleStyle: "pair",
    variants: [
      {
        label: "default",
        args: "options: { scale: 0.54 }",
        ux: "Change viewpoint from the roadside to a seat inside the diner.",
        isDefault: true,
        demos: [
          {
            enterPath: "/demo/nightshift/inside",
            exitPath: "/demo/nightshift",
            platform: "web",
          },
        ],
        gif: webGif(
          "portal",
          "The view shrinks into a central frame, dissolves to the next camera angle, then expands back to full size.",
        ),
      },
    ],
  },
];

export function getTransitionDoc(name: string): TransitionDoc | undefined {
  return TRANSITION_DOCS.find((t) => t.name === name);
}

/** Effect-only factory call string for a recorded combination. */
export function variantCall(
  doc: TransitionDoc,
  variant: TransitionVariant,
): string {
  return variant.args ? `${doc.name}({ ${variant.args} })` : `${doc.name}()`;
}
