# Tests

All of core's tests live under this folder, not next to the source. Vitest only
collects `tests/**/*.test.ts`, so a test placed in `src/` does not run.

## Unit tests

`tests/lib/` mirrors `src/lib/`: the test for `src/lib/motion/spring.ts` is
`tests/lib/motion/spring.test.ts`. Run them with:

```sh
pnpm --filter @ssgoi/core test:run
```

# Browser regressions

Playwright suites (`tests/*.spec.ts`) and their fixtures live at the top of this
folder. Run them with:

```sh
pnpm --filter @ssgoi/core exec playwright install chromium webkit
pnpm --filter @ssgoi/core test:browser
```

## Detached animation pages (`animation-retention`, #447)

The fixture creates fresh 257-node pages, keeps only `WeakRef`s to departed
nodes, and runs real WAAPI animations and the real SSGOI transition context.
Playwright requests GC four times after each cycle, in separate browser tasks
from creating or reading the weak references. The suite checks natural
completion and mid-flight cancellation/navigation, plus a no-animation control.
It checks a fixed retention bound independent of how many transitions have
run: the context's most recent outgoing page (two for interrupted transitions),
plus one conservative GC survivor, with additional GC requests at the end to
let transient survivors clear. GC is not guaranteed to collect every
unreachable object immediately, including in the no-animation control.
It also weakly tracks native animations and requires
zero detached targets reachable through their effects after settling, and that
the released `Animation` objects themselves do not pile up with the number of
transitions.

```sh
pnpm --filter @ssgoi/core exec playwright test animation-retention --workers=2
```

Each test attaches JSON measurements at 5/10/15/20 cycles. Interrupted context
cycles navigate twice and assert the second navigation really interrupts an
active transition. The fixture also asserts one attached page and no remaining
WAAPI effects after settling.

For engine-only controls, open `/tests/animation-retention.html?mode=raw` or
`?mode=raw-cleared` / `?mode=raw-released` (append `&interrupted` for cancellation) and drive
`window.animationRetention.cycle()` / `.measure()` using Playwright's
`page.evaluate()` and `page.requestGC()`. Those modes differ only in removing
the finish handler and, for `raw-released`, clearing the canceled animation's
effect. They do not use SSGOI to animate the departing page.

Reproduction on macOS 26.5.1, Playwright 1.58.2, WebKit 26.0 (build 2248), and
Chromium 145.0.7632.6 confirmed linear retention in npm 7.0.1 and 7.4.0:
after 10/20/30/40 departures WebKit retained 2,570/5,140/7,710/10,280 nodes,
including after 20 additional GC requests. Chromium retained a fixed 257 nodes
(514 with interrupted pairs). The raw WAAPI control reproduced the growth;
clearing its handler reduced retained DOM wrappers to zero, but all 40 native
effects could still return their original detached target subtrees. Clearing
the canceled effect too removes that remaining path. The fix applies this
cleanup to both playback animations and the paused holds used in handoffs.
These measurements
establish the tested WebKit behavior, not a direct physical iOS Safari test or
a claim about every browser version or every native allocation.

WebKit also keeps the emptied `Animation` object for as long as it has a
timeline: after 40 departures 80 of them were still alive (276 with
interrupted pairs), about 1.1 KB each by process footprint, where Chromium
kept none. Detaching the timeline on release lets them go (0 in both engines).

## Shared crossfade (`shared-crossfade`)

Hero and zoom crossfade identical opaque images at identical coordinates so
any change in the captured pixel is a compositing regression. The suite seeks
real WAAPI keyframes from start to finish in both directions, across all hero
and zoom types, and checks authored opacity and cleanup in Chromium and WebKit.
It catches the backdrop flash caused by fading both overlapping images with
complementary opacities under normal source-over compositing.

## Zoom chrome crossfade (`zoom-chrome`)

A zoom tile is a whole page raised above the other page, so the list chrome
the card sits under (a bottom bar) and the overlays on the card (a badge) are
covered for the whole run, and the detail's own controls over the player ride
inside the tile: all of them popped when the tile settled. Zoom now finds the
chrome painted over the shared element by hit testing, copies it into a layer
above the tile that rides the background page's transform, and crossfades it;
the controls over the shared image crossfade the other way. The fixture builds
a list with a card under a `z-index` bar (its badge opts out of hit testing
and is trimmed by the card's rounded box) and a detail with a control over the
player, then seeks real WAAPI keyframes in both directions for every zoom
type. It asserts the probe pixels at the start, the landing and after
settling, that each copy's box (and its nested text) matches the real chrome
mid-motion, also on a list scrolled by 500px, that a card showing more of the
image than the player keeps a uniform scale with the preview copy covering the
whole card, that the `fade` variant still fades the page body while the
default leaves it, and that no layer, hit-test marker or inline style remains.
The same pages run through hero (`type: "fade"`): its exit flight layer sits
above the list's chrome too, so the copies must ride above that layer.

For manual testing, run `pnpm --filter @ssgoi/core dev`, open
`/tests/zoom-chrome.html`, and drive `window.zoomChrome` from the console.

## Zoom over a positioned detail, sticky bars (`zoom-positioned-root`, #405)

A product tile zooms open into a detail that is an overlay portaled into a
persistent host: positioned and scrollable from its own CSS, with a sticky
header, the keyed media, a long body and a `position: sticky; bottom: 0`
action bar (pure magenta, so screenshots can count its pixels). The fixture
drives the real transition context and samples the detail root, its media and
the bar on every frame; `hold` / `seek` park the real WAAPI keyframes at a
given progress.

- The detail root keeps the `position` its CSS gives it (`absolute`, `fixed`)
  for the whole run: no inline `position` write, the same layout box at rest,
  mid-run and after cleanup, and the first frame on the card it opens from.
- An unmarked bar rides inside the tile. The suite pins down what each engine
  then does, because zoom does not rewrite the app's sticky layout: Chromium
  keeps the bar on the page's bottom edge, where the tile window reaches it
  only near full size; WebKit resolves `sticky` against the scaled box of the
  scroller and paints the bar over the media for the whole run; and on a tall
  normal-flow detail (`?layout=flow`) the window passes the viewport-bottom
  bar mid-run in both. With the bar as a normal element after the page's
  inner scroller (`?layout=column`) both engines keep it on the edge.
- A bar marked `data-zoom-chrome` (`?chrome=1`) is not painted while its page
  is the tile: zero bar pixels at 15 / 30 / 50 / 70 % in both directions and
  both structures; on open, while its opacity is above 0.05 it is within 3 px
  of its resting box; on back it is at opacity 0 from the first frame; at
  rest it is opaque on the viewport's bottom edge with nothing left inline
  (its own inline `opacity` is given back as it was). Interrupted runs (open
  then back, back then open) never show it in the tile, and a marked bar
  inserted mid-run is left alone until the next run.

For manual testing, run `pnpm --filter @ssgoi/core dev`, open
`/tests/zoom-positioned-root.html?chrome=1`, and drive
`window.zoomPositionedRoot` from the console.

## In-place hero (`hero-in-place`)

Hero enter animates the real destination image in its own parent without a
placeholder or any layout change. The suite builds detail pages where the
image is a flex item that owns its crop, fills a positioned clipping frame,
keeps the default replaced-element overflow, fills an unpositioned
`overflow: hidden` cell, or sits last / first under Tailwind v4 / v3
`space-y-*` spacing. It seeks real WAAPI keyframes and asserts every element's
layout box (from `offset*`, so transforms do not count), child count and
attributes stay as authored before, during and after the transition, that every
inline style is restored, and that the source copy sits below the image unless
that position would move a sibling. At the start the real image must show
exactly the source crop. With the copy visible, every point of the
interpolated crop must show the image, including cover content past the image
box and flight outside the clipping cell; the image alone paints past its box
in Chromium (`overflow: visible`) and never outside the crop. Exit, a
mid-flight reverse, and the real transition context (unmount and Activity
pages, interrupted and re-entered on the same image, including the motion
handoff's frozen copy under `space-y-*`) must also settle to the authored DOM
with no frame where a sibling moves.

For manual testing, run `pnpm --filter @ssgoi/core dev` and open
`/tests/hero-in-place.html`, then drive `window.heroInPlace` from the console.

## Rounded-full radius (`rounded-full`)

Tailwind v4's `rounded-full` is `border-radius: calc(infinity * 1px)`, which
browsers serialize as huge pixel lengths (`3.35544e+07px` in Chromium, a
39-digit integer in WebKit). The suite reads those real computed values, checks
that media geometry resolves them (and a legacy `9999px` pill) to the circle or
pill they paint, and seeks hero and zoom between a circular avatar and a square
photo: the avatar end must not paint its bbox corners and the photo end must.

## Per-corner radii (`corner-radii`, #423)

A card image with a rounded top and square bottom flies to a full-bleed square
photo, with hero and zoom, in both directions. The rounded top comes either
from the image's own `border-radius: 40px 40px 0 0`, from the
`overflow: hidden` card it is the top of, or from a `clip-path` that is not
read from CSS, with `data-hero-radius` / `data-zoom-radius="40px 40px 0 0"`
stating the corners. The suite seeks the real WAAPI
keyframes and reads the computed `clip-path` of every layer that animates one:
the top corners morph 40px → 0 as circles on screen, the bottom corners stay
`0` at the card end, mid-flight and the detail end, and no CSS `border-radius`
rounds the bottom of a moving layer. Mid-flight screenshots confirm it in
pixels: 3px inside a top corner shows what lies behind the layer, 3px inside a
bottom corner shows the layer.

## Off the main thread (`compositor`)

A route that has just mounted keeps the main thread busy for about as long as
its transition runs, so whatever the transition still needs from that thread
stops moving. The fixture drives the real transition context between a list
and a detail that share one image, records every `Element.animate()` call,
and the suite checks each place that used to wait:

- Movement never shares a native animation with a property that pins it to
  the main thread. Chromium keeps a whole effect there as soon as one of its
  properties cannot be composited, so a `clip-path`, a custom property or a
  pixel-moving `filter` animated with `transform` held the movement of zoom,
  hero, `drill` deck, jaemin, dock, portal and rail. Each property class now
  plays as its own native animation with the same keyframe count and timing.
  In Chromium the suite also reads the engine's own verdict for every native
  animation of every built-in transition from a trace (`blink.animations`):
  none that carries `transform` or `opacity` may fail compositing for a
  reason of its own, while clips and custom properties are still reported on
  the main thread, which shows the check can fail.
- The native animations of one track share a start time and a clock, and all
  of them are released when the run ends.
- A staggered stage (`fade`, `axis` x / y) is created in the same task as the
  stage before it and waits on its own clock. After 300 ms of blocked main
  thread it is already more than 150 ms into its frames; released by a poll,
  it would only then have been created. Back while it still waits unwinds to
  the page the user returned to and leaves no page or native animation
  behind.
- A page React hides (`display: none !important`) is still laid out when a
  layout effect reads it later in the same commit, is put on screen for its
  out-animation, and is hidden once the run ends. A hide that is left in
  place (a page inside a group that hides in the same commit) takes effect
  before the next frame. Where `display` cannot transition the first
  assertion flips to the old behaviour and the rest still hold.

```sh
pnpm --filter @ssgoi/core exec playwright test tests/compositor.spec.ts
```

For manual testing, run `pnpm --filter @ssgoi/core dev`, open
`/tests/compositor.html`, and drive `window.compositor` from the console.

## Interrupted entry (`interrupt-reentry`)

A page that is still entering when the user navigates away must keep moving
from where it is. The fixture drives the real transition context through
unmount and Activity-hidden pages, interrupts an `A → B` entry 120 ms in with
`B → A`, and samples the leaving page's box after every paint. The step across
the handoff has to stay within the steps on either side of it, for every
page-level preset, with and without a saved scroll on `A`.

For manual testing, run `pnpm --filter @ssgoi/core dev` and open
`/tests/interrupt-reentry.html` (add `?hidden` for Activity pages). Pick a
preset, press **B**, then **A** before it settles.

## Nested boundary with a shared id (`nested-boundary`)

An outer layout boundary `/a` wraps a nested tab boundary whose default tab is
also `/a` (a profile grid). The fixture commits routes like React, lets the
real observer register every boundary, and records each transition that runs.
After the nested `/a → /a/x` tab switch, leaving the layout for `/b` reports
`/a` again; the suite asserts it runs `layout → b` instead of being absorbed
as a late duplicate of the tab switch, and that the nested `/a` arriving with
(or after, `?streamed`) the layout's IN never runs or shifts later pairs. It
covers unmount and Activity (`?hidden`) routes in Chromium and WebKit.

For manual testing, run `pnpm --filter @ssgoi/core dev`, open
`/tests/nested-boundary.html`, and press **Next step** four times.

## Sheet over a sticky bar (`sheet-sticky`)

A `sheet` rises over, then leaves over, a scrolled list page whose sticky
bottom bar lives inside the page. The `blur` and `scale` tones clip and scale
that page against its saved scroll, so the container must already be at the
incoming page's scroll when the first frame is built — otherwise the bar jumps
out of view until the sheet covers it. The fixture drives the real transition
context with unmount-mode pages and samples the bar's on-screen box every
frame. On enter, the suite asserts the container is at the sheet's scroll and
the bar tracks the (scaled) viewport edge on every frame; on exit, that the
scroll is at its saved value and the bar never paints below the viewport edge.
Both directions run in Chromium and WebKit for every sheet type.

For manual testing, run `pnpm --filter @ssgoi/core dev` and open
`/tests/sheet-sticky.html` (`?type=blur|scale|static`, `?scroll=500`,
`?slow=20` to slow the exit, `?auto=1` to open and close without tapping).

## Scroll lock (`scroll-lock`)

The suite tests native wheel and keyboard scrolling in Chromium and WebKit,
covering document/custom containers, unmounted/Activity-hidden pages, scroll
restoration, rapid navigation, and teardown. The opt-out control reproduces the
original blank tail and subsequent scroll clamp. Tests also assert that the
scroller/root/body styles stay unchanged and exercise a native touch sequence
through Chromium's mobile emulation. This does not replace testing momentum on a
physical iOS device. Native scrollbar dragging/clicking and programmatic scrolling
are intentionally outside the input lock's scope.

For manual testing, run `pnpm --filter @ssgoi/core dev` and open
`/tests/scroll-lock.html`. Add `?custom`, `?hidden`, or `?unlocked` (combinable)
for the corresponding scenario. The fixture starts 600px down the long page and
pauses the next transition so there is time to try scrolling. Use **Finish
transition** to check that scrolling resumes and **Disconnect** to test cleanup.
