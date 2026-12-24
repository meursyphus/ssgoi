import { expect, test, type Page } from "@playwright/test";

// What a page transition still needs from the main thread once it runs. A
// route that has just mounted keeps that thread busy for the length of the
// transition, so anything that waits on it stops moving. The fixture drives
// the real transition context; `packages/core/tests/compositor.html`
// documents it.
type Effect = [string, Record<string, unknown>];
type Call = {
  target: string;
  properties: string[];
  keyframes: number;
  delay: number;
  duration: number;
  at: number;
};
type TraceEvent = {
  name: string;
  ph: string;
  id2?: { local?: string };
  args?: {
    data?: {
      id?: string;
      nodeName?: string;
      displayName?: string;
      compositeFailed?: number;
      unsupportedProperties?: string[];
    };
  };
};

const MOVEMENT = ["transform", "translate", "rotate", "scale", "opacity"];
// What a transform is measured against travels with it (see
// src/lib/animation/property-classes.ts).
const WITH_MOVEMENT = [
  ...MOVEMENT,
  "transformOrigin",
  "transformBox",
  "transformStyle",
  "perspective",
  "perspectiveOrigin",
];
const moves = (call: { properties: string[] }) =>
  call.properties.some((property) => MOVEMENT.includes(property));
const label = ([name, options]: Effect) =>
  name + (Object.keys(options).length ? " " + JSON.stringify(options) : "");

async function open(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/tests/compositor.html");
  await page.waitForFunction(() => document.title === "ready");
  return errors;
}

/** One whole run, start to settle, and every animate() call it made. */
async function run(
  page: Page,
  effect: Effect,
  start: "list" | "detail" = "list",
) {
  return (await page.evaluate(
    async ([effect, start]) => {
      const c = window.compositor;
      await c.setup(effect as never, "unmount", start as "list" | "detail");
      const done = c.settled();
      c.navigate(start === "list" ? "detail" : "list");
      await done;
      return c.calls.slice();
    },
    [effect, start] as const,
  )) as Call[];
}

test("movement never shares a native animation with a property that pins it to the main thread", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const cases = (await page.evaluate(() => {
    window.compositor.setRate(4);
    return window.compositor.cases;
  })) as Effect[];
  expect(cases.length).toBeGreaterThan(30);

  const mixed: string[] = [];
  let split = 0;
  for (const effect of cases) {
    for (const start of ["list", "detail"] as const) {
      const calls = await run(page, effect, start);
      expect(calls.length, label(effect)).toBeGreaterThan(0);
      for (const call of calls) {
        if (!moves(call)) continue;
        const others = call.properties.filter(
          (p) => !WITH_MOVEMENT.includes(p),
        );
        if (others.length)
          mixed.push(`${label(effect)} ${start}: ${call.properties.join(",")}`);
      }
      // A track that animates both gets one animation of each, same timing.
      const byTarget = new Map<string, Call[]>();
      for (const call of calls)
        byTarget.set(call.target, [...(byTarget.get(call.target) ?? []), call]);
      for (const list of byTarget.values()) {
        for (let i = 1; i < list.length; i++) {
          const a = list[i - 1]!;
          const b = list[i]!;
          if (!moves(a) || moves(b) || b.at - a.at > 2) continue;
          if (b.keyframes !== a.keyframes) continue;
          split++;
          expect(b.duration, label(effect)).toBe(a.duration);
          expect(b.delay, label(effect)).toBe(a.delay);
        }
      }
    }
  }
  expect(mixed).toEqual([]);
  // Hero, zoom, deck and others do animate a clip with their movement.
  expect(split).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test("Chromium runs the movement of every built-in transition on the compositor", async ({
  page,
  browser,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "reads Chromium's own compositing verdict from a trace",
  );
  test.setTimeout(240_000);
  const errors = await open(page);
  const cases = (await page.evaluate(() => {
    window.compositor.setRate(4);
    return window.compositor.cases;
  })) as Effect[];

  // CompositorAnimations::FailureReason. Two say nothing about the effect:
  // compositing switched off for the whole page, and keyframes that change
  // nothing on screen.
  const DISABLED = 1 << 0;
  const NO_EFFECT = 1 << 17;
  const pinned: string[] = [];
  let composited = 0;
  let onMainThread = 0;

  for (const effect of cases) {
    for (const start of ["list", "detail"] as const) {
      await browser.startTracing(page, {
        categories: ["-*", "blink.animations", "devtools.timeline"],
      });
      const calls = await run(page, effect, start);
      const { traceEvents } = JSON.parse(
        (await browser.stopTracing()).toString(),
      ) as { traceEvents: TraceEvent[] };

      // Script-made animations, by the `id` the fixture gave their target.
      const verdicts = new Map<
        string,
        Array<{ order: number; failed: number | null; unsupported: string[] }>
      >();
      const byTraceId = new Map<
        string,
        { order: number; failed: number | null; unsupported: string[] }
      >();
      for (const event of traceEvents) {
        if (event.name !== "Animation") continue;
        const traceId = event.id2?.local;
        const data = event.args?.data;
        if (!traceId || !data) continue;
        if (event.ph === "b") {
          // A CSS transition or animation names its property or keyframes.
          if (data.displayName) continue;
          const target = /id='([^']+)'/.exec(data.nodeName ?? "")?.[1];
          if (!target) continue;
          const entry = {
            order: Number(data.id),
            failed: null,
            unsupported: [],
          };
          byTraceId.set(traceId, entry);
          verdicts.set(target, [...(verdicts.get(target) ?? []), entry]);
        } else if ("compositeFailed" in data) {
          const entry = byTraceId.get(traceId);
          if (!entry) continue;
          entry.failed = data.compositeFailed ?? 0;
          entry.unsupported = data.unsupportedProperties ?? [];
        }
      }

      const byTarget = new Map<string, Call[]>();
      for (const call of calls)
        byTarget.set(call.target, [...(byTarget.get(call.target) ?? []), call]);
      for (const [target, list] of byTarget) {
        const traced = (verdicts.get(target) ?? []).sort(
          (a, b) => a.order - b.order,
        );
        expect(
          traced.length,
          `${label(effect)} ${start}: animations traced on #${target}`,
        ).toBe(list.length);
        list.forEach((call, index) => {
          const verdict = traced[index]!;
          if (verdict.failed === null) return;
          if (verdict.failed === 0) {
            if (moves(call)) composited++;
            return;
          }
          if (!moves(call)) {
            onMainThread++;
            return;
          }
          if (verdict.failed & ~(DISABLED | NO_EFFECT))
            pinned.push(
              `${label(effect)} ${start}: ${call.properties.join(",")} → ${verdict.failed} ${verdict.unsupported.join(",")}`,
            );
        });
      }
    }
  }

  expect(pinned).toEqual([]);
  // The verdicts are live: movement was composited, and the clips and custom
  // properties that cannot be were reported as such.
  expect(composited).toBeGreaterThan(50);
  expect(onMainThread).toBeGreaterThan(8);
  expect(errors).toEqual([]);
});

test("the native animations of one track run on one clock", async ({
  page,
}) => {
  const errors = await open(page);
  for (const effect of [
    ["hero", {}],
    ["zoom", { type: "blur" }],
    ["drill", { type: "deck" }],
  ] as Effect[]) {
    const natives = await page.evaluate(async (effect) => {
      const c = window.compositor;
      c.setRate(1);
      await c.setup(effect as never);
      c.navigate("detail");
      await c.frames(4);
      return c.natives();
    }, effect);
    const byTarget = new Map<string, typeof natives>();
    for (const native of natives) {
      if (!native.target) continue;
      byTarget.set(native.target, [
        ...(byTarget.get(native.target) ?? []),
        native,
      ]);
    }
    const pairs = [...byTarget.values()].filter((list) => list.length > 1);
    expect(pairs.length, label(effect)).toBeGreaterThan(0);
    for (const list of pairs) {
      const [first, ...rest] = list;
      expect(first!.startTime, label(effect)).not.toBeNull();
      for (const other of rest) {
        expect(other.duration).toBe(first!.duration);
        expect(other.delay).toBe(first!.delay);
        expect(other.playState).toBe(first!.playState);
        expect(
          Math.abs(other.startTime! - first!.startTime!),
          `${label(effect)} start`,
        ).toBeLessThan(0.5);
        expect(
          Math.abs(other.currentTime! - first!.currentTime!),
          `${label(effect)} clock`,
        ).toBeLessThan(0.5);
      }
    }
    // The run still ends, and takes every native animation with it.
    const left = await page.evaluate(async () => {
      const c = window.compositor;
      await c.settled();
      await c.frames(2);
      return c.natives().length;
    });
    expect(left, label(effect)).toBe(0);
  }
  expect(errors).toEqual([]);
});

for (const effect of [
  ["fade", {}],
  ["axis", { type: "x" }],
  ["axis", { type: "y" }],
] as Effect[]) {
  test(`${label(effect)}: the second stage starts with the first and keeps time while the main thread is busy`, async ({
    page,
  }) => {
    const errors = await open(page);
    const result = await page.evaluate(async (effect) => {
      const c = window.compositor;
      c.setRate(1);
      await c.setup(effect as never);
      c.navigate("detail");
      // No frame has passed: both stages exist before anything is painted.
      await c.microtasks();
      const created = c.calls.slice();
      await c.frames(2);
      // The route that just mounted takes the main thread for a while.
      c.block(300);
      await c.frames(1);
      const after = c.natives();
      await c.settled();
      return { created, after };
    }, effect);

    const stages = result.created.filter((call) => call.keyframes > 2);
    expect(stages.map((call) => call.target)).toEqual(["list", "detail"]);
    const [first, second] = stages;
    expect(first!.delay).toBe(0);
    // Its wait is on its own clock, inside the first stage's run.
    expect(second!.delay).toBeGreaterThan(0);
    expect(second!.delay).toBeLessThan(first!.duration);

    // It began when its wait ran out, 300 ms of blocked main thread or not.
    const incoming = result.after.find((native) => native.target === "detail");
    expect(incoming).toBeDefined();
    expect(incoming!.currentTime! - incoming!.delay).toBeGreaterThan(150);
    expect(errors).toEqual([]);
  });
}

test("Back while the next stage still waits leaves nothing behind", async ({
  page,
}) => {
  const errors = await open(page);
  const result = await page.evaluate(async () => {
    const c = window.compositor;
    // Slow enough that the wait outlasts any hiccup of the machine.
    c.setRate(0.25);
    await c.setup(["fade", {}] as never);
    c.navigate("detail");
    await c.frames(2);
    const waiting = c.natives().find((native) => native.target === "detail");
    const done = c.settled();
    c.navigate("list");
    await done;
    const scene = document.querySelector("#scene")!;
    for (
      let i = 0;
      i < 240 && (c.natives().length || scene.children.length > 1);
      i++
    )
      await c.frames(1);
    const list = c.page("list")!;
    return {
      waiting,
      pages: [...scene.children].map((child) => child.id),
      opacity: getComputedStyle(list).opacity,
      animations: c.natives().length,
    };
  });
  // The incoming stage existed, on its own clock, and had not begun to move.
  expect(result.waiting).toBeDefined();
  expect(result.waiting!.delay).toBeGreaterThan(0);
  expect(result.waiting!.currentTime!).toBeLessThan(result.waiting!.delay);
  // Interrupted there, the run unwinds to the page the user came back to.
  expect(result.pages).toEqual(["list"]);
  expect(result.opacity).toBe("1");
  expect(result.animations).toBe(0);
  expect(errors).toEqual([]);
});

test("a page React hides keeps its layout for the out-animation", async ({
  page,
}) => {
  const errors = await open(page);
  const result = await page.evaluate(async () => {
    const c = window.compositor;
    c.setRate(1);
    await c.setup(["drill", {}] as never, "hidden");
    const list = c.page("list")!;
    const detail = c.page("detail")!;
    const supported = CSS.supports("transition-behavior", "allow-discrete");
    const restingHeight = list.offsetHeight;
    // The commit hides the list, and a layout effect reads layout before any
    // observer has heard of it.
    const during = c.navigate("detail", { layoutRead: true })!;
    await c.microtasks();
    const presented = {
      position: list.style.position,
      display: list.style.getPropertyValue("display"),
      priority: list.style.getPropertyPriority("display"),
      height: list.offsetHeight,
    };
    await c.settled();
    await c.frames(2);
    return {
      supported,
      restingHeight,
      during,
      presented,
      settled: {
        list: getComputedStyle(list).display,
        listStyle: list.getAttribute("style"),
        listReleased: list.hasAttribute("data-ssgoi-unlatch"),
        detail: getComputedStyle(detail).display,
        detailReleased: detail.hasAttribute("data-ssgoi-unlatch"),
      },
    };
  });

  if (result.supported) {
    // Still laid out when the layout effect looked: nothing to rebuild.
    expect(result.during.display).not.toBe("none");
    expect(result.during.height).toBe(result.restingHeight);
  } else {
    expect(result.during.display).toBe("none");
  }
  // On screen for its out-animation either way, where the user left it.
  expect(result.presented).toMatchObject({
    position: "absolute",
    display: "block",
    priority: "important",
    height: result.restingHeight,
  });
  // And hidden for good once the run is over, as React asked.
  expect(result.settled.list).toBe("none");
  expect(result.settled.listStyle).toBe("display: none !important;");
  expect(result.settled.detail).toBe("block");
  if (result.supported) {
    expect(result.settled.listReleased).toBe(true);
    expect(result.settled.detailReleased).toBe(false);
  }
  expect(errors).toEqual([]);
});

test("a hide that is left in place takes effect before the next frame", async ({
  page,
}) => {
  const errors = await open(page);
  const result = await page.evaluate(() => window.compositor.hideNested());
  // The group is the navigation: back on screen for its out-animation.
  expect(result.group.inline).toBe("block !important");
  // The page inside it was carried by the group. Its own hide stays as React
  // wrote it and is not held back.
  expect(result.inner.inline).toBe("none !important");
  expect(result.inner.released).toBe(result.supported);
  expect(result.innerRendered).toBe(0);
  expect(errors).toEqual([]);
});

test("Activity pages go back and forth without leaving anything behind", async ({
  page,
}) => {
  const errors = await open(page);
  const result = await page.evaluate(async () => {
    const c = window.compositor;
    c.setRate(3);
    await c.setup(["zoom", { type: "blur" }] as never, "hidden");
    const list = c.page("list")!;
    const detail = c.page("detail")!;
    const states: string[] = [];
    for (const to of ["detail", "list", "detail", "list"] as const) {
      const done = c.settled();
      c.navigate(to, { layoutRead: true });
      await done;
      await c.frames(2);
      states.push(
        `${getComputedStyle(list).display}/${getComputedStyle(detail).display}`,
      );
    }
    return {
      states,
      list: list.getAttribute("style") ?? "",
      detail: detail.getAttribute("style") ?? "",
      animations: c.natives().length,
    };
  });
  expect(result.states).toEqual([
    "none/block",
    "block/none",
    "none/block",
    "block/none",
  ]);
  expect(result.list).toBe("");
  expect(result.detail).toBe("display: none !important;");
  expect(result.animations).toBe(0);
  expect(errors).toEqual([]);
});
