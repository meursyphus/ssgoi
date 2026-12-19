# @ssgoi/core

Framework-agnostic engine behind SSGOI's native app-like page transitions. Make a web app, PWA or WebView app (Capacitor, Tauri, Ionic) feel like a native app without replacing your router.

[![SSGOI live showcase](https://ssgoi.dev/readme.png)](https://ssgoi.dev)

[Live demos](https://ssgoi.dev) · [Hero, Zoom, Film, and Sheet in motion](https://ssgoi.dev/blog/view-transition-api-limitations)

Most applications should install a framework package:

```bash
npm install @ssgoi/react
# or @ssgoi/svelte, @ssgoi/vue, @ssgoi/solid, @ssgoi/qwik
```

Agent setup guide: https://ssgoi.dev/llms.txt

## Configuration

`SsgoiConfig` contains route matching and effects. Layout lifetime belongs to
framework-specific transition boundaries, not this config.

```ts
import { drill, slide, zoom, type SsgoiConfig } from "@ssgoi/core";

const config: SsgoiConfig = {
  transitions: [
    {
      on: "/posts/**",
      except: "/posts",
      transition: drill(),
    },
    {
      from: "/gallery",
      to: "/gallery/*",
      transition: zoom(),
    },
    {
      ordered: ["/tabs/a", "/tabs/b", "/tabs/c"],
      transition: slide(),
    },
  ],
};
```

Rule forms:

- `on`: route family. Entering is forward; leaving is backward.
- `from`/`to`: precise pair. Reverse matching is enabled by default.
- `ordered`: array order decides forward and backward.
- `priority`: higher values win before path specificity.
- Web Back reverses the effect recorded for the exact visited entry pair;
  Forward replays it. Fresh push/replace rematch these rules. Unrecorded returns
  also rematch. See [history behavior](https://ssgoi.dev/llms/route-rules.txt).
- Scroll is automatic. With `on` and `from`/`to`, a page you return to is
  restored, and a page you open starts at the top unless the browser went
  Back/Forward to it. `ordered` pages always keep their place. Override per
  rule with `preserveScroll`: `"never"`, `"history"` (browser Back/Forward
  only) or `"always"`, as one value or as `{ forward, backward }`. `"shared"`
  gives the rule's pages one scroll position (tabs under one header).

Path patterns:

- `/posts`: exact.
- `/posts/*`: exactly one arbitrary segment.
- `/posts/**`: the parent and every descendant.

Named single-segment forms remain supported and rank above a single-segment `*`
when rules overlap, but their names are not captured or exposed.

## Boundary model

A framework adapter observes elements marked with:

```html
<div data-ssgoi-transition="/posts/1">...</div>
```

The framework decides when that element is replaced. Nested boundaries follow
DOM lifetime:

- Parent and child change together: the outer changed boundary owns the event.
- Parent remains mounted: the changed child owns the event.

This supports persistent layouts, inner tab transitions, and bottom navigation
with one SSGOI instance.

## Motion overrides

Keep the preset's defaults and change only the selected direction or named group:

```ts
import { axis, spring } from "@ssgoi/core";

const tuned = axis(
  { type: "x" },
  {
    override: {
      forward({ animation }) {
        const out = animation.select("out");
        animation.select("in").set({
          integrator: spring({ stiffness: 320, damping: 30 }),
          startAt: { after: out, at: 0.3 },
        });
      },
    },
  },
);
```

The callback receives `{ animation, context }`. Named children are inferred from
that preset's return type. `animation.set({ integrator })` explicitly retunes the
whole group. Numeric start thresholds use first crossing; `at: "settled"` waits
for completion. Custom `Integrator` instances are supported.

[Motion guide](https://ssgoi.dev/docs/motion) ·
[Plain-text API](https://ssgoi.dev/llms/motion.txt)

## Custom transitions

`defineTransition` pairs each direction's preparation with its animation factory.
Prepared values and concrete return types are inferred independently. The core
accepts any `Animation`; it does not require `MultiAnimation`.

```ts
import { defineTransition, WebAnimation, spring } from "@ssgoi/core";

const physics = spring({ stiffness: 300, damping: 30 });
const makeDirection = () => ({
  animation({ from }: { from: HTMLElement }) {
    const previousOpacity = from.style.opacity;
    const animation = new WebAnimation({
      element: from,
      integrator: physics,
      style: (_t, u) => ({ opacity: u }),
      onComplete() {
        from.style.opacity = previousOpacity;
        animation.releaseFill();
      },
    });
    return animation;
  },
});

const effect = defineTransition({
  forward: makeDirection(),
  backward: makeDirection(),
});
```

The core determines `context.direction` from route rules and history. Transitions
consume it unchanged. Keep per-run DOM snapshots in prepared data or animation
closures and restore styles when reusable page nodes finish animating.

[Complete custom transition example](https://ssgoi.dev/docs/custom-transitions) ·
[Custom integrators and lifecycle reference](https://ssgoi.dev/llms/custom-transitions.txt)

## Effect index

- `fade`: unrelated pages.
- `drill`: list → detail hierarchy.
- `slide`: ordered tabs and steps.
- `axis`: sibling destinations.
- `sheet`: modal-like routes.
- `zoom`: card or image → detail.
- `hero`: shared elements plus page chrome.
- `scroll`: vertical sequences.
- `container()` opens a keyed row or button into a detail surface.
- `panel()` changes bottom controls over a persistent scene.
- `wipe()` compares aligned views. `mosaic()` covers the swap with tiles.
- `dock()` expands a mini player and its matching parts.
- `unfold()` opens details at a selected row.
- `drill({ type: "deck" })` stacks rounded detail cards.
- `iris()`, `curtain()` and `split()` reveal a scene through a circle, a brand panel or a central seam.
- `aperture()` opens a film gate. `ribbon()` sweeps a palette across both pages.
- `parallax()` layers chapter imagery. `cascade()` introduces menu rows in sequence.
- `wave()` draws a moving crest. `folio()` opens a hinged cover.
- `rail()` moves a colored divider. `portal()` dissolves between framed scenes.
- `strip`, `film`, `rotate`, `blind`, `jaemin`: expressive transitions.

Effect references: https://ssgoi.dev/llms/transitions.txt

## Layout requirements

The shell around the framework root should provide:

```css
.ssgoi-shell {
  position: relative;
  z-index: 0;
  overflow-x: clip;
}
```

`overflow-x: clip` is needed for horizontal effects.

## License

MIT
