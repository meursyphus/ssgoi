import Image from "next/image";
import type { ReactNode } from "react";
import { CodeBlock } from "@/components/code-block";
import { Link } from "@/lib/link";
import { FRAMEWORK_DOCS } from "@/page/docs/frameworks-data";
import {
  caption,
  DocsTable,
  Figure,
  Heading3,
  inlineCode,
  link,
  measure,
  NextLinks,
  Note,
  prose,
  Section,
  Step,
  Steps,
} from "@/page/docs/ui";

const body = `${measure} ${prose}`;

/* -------------------------------------------------------------------------- */
/* Why SSGOI                                                                  */
/* -------------------------------------------------------------------------- */

export function WhySsgoiBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        SSGOI animates the page that leaves against the page that arrives. It
        does not route: your router keeps URLs, data loading, history and SSR,
        and SSGOI only watches the routed element unmount and mount. Adding it
        means one provider file, plus one edit to the layout you already have —
        so you can try it on an existing app and take it out again just as fast.
      </p>
      <p className={`mt-4 ${body}`}>
        Motion is simulated, not hand-tuned. A spring is integrated up front,
        compiled into keyframes and handed to the browser&apos;s Web Animations
        API, so no JavaScript runs per frame to move the page and the result is
        the same in Chrome, Safari, Firefox and Edge.
      </p>
      <p className={`mt-4 ${body}`}>
        Because it animates live DOM rather than snapshots, a preset can measure
        geometry, insert its own layers and keep a video playing — which is what
        makes Drill, Sheet, Slide and Zoom read as hierarchy, a temporary task,
        an ordered set and a card opening into its page, instead of decoration.
      </p>

      <Section
        title="A small surface area"
        lead="One provider, one boundary component, one layout edit."
      >
        <CodeBlock
          className="mt-6"
          language="text"
          code={`app/
  ssgoi-provider.tsx         # new — config + framework + <Ssgoi>
  layout.tsx                 # already yours — wrap routed content`}
        />
        <p className={`mt-4 ${body}`}>
          Start with the pathname as both the boundary key and the route id.
          Only apps with persistent UI, such as a bottom nav, need to split
          those two later.{" "}
          <Link href="/docs/install" className={link}>
            Copy the quick start
          </Link>
          .
        </p>
      </Section>

      <Section
        title="The rule carries more than the effect"
        lead="A route rule says which navigations it covers, and SSGOI derives direction and scroll behaviour from that."
      >
        <p className={`mt-4 ${body}`}>
          <code className={inlineCode}>on</code> with{" "}
          <code className={inlineCode}>except</code> covers a whole family, such
          as a list and everything under it.{" "}
          <code className={inlineCode}>from</code>/
          <code className={inlineCode}>to</code> names one precise pair.{" "}
          <code className={inlineCode}>ordered</code> gives tabs or steps an
          index so direction follows position. The winning rule also decides
          whether the arriving page resets its scroll or comes back where you
          left it.
        </p>
        <p className={`mt-4 ${body}`}>
          Mobile and desktop can get different rule sets from{" "}
          <code className={inlineCode}>{"transitions({ isMobile })"}</code>.{" "}
          <Link href="/docs/route-rules" className={link}>
            Route rules
          </Link>{" "}
          has the matching details.
        </p>
      </Section>

      <Section
        title="Complexity stays opt-in"
        lead="One boundary is enough until part of the routed UI has to survive a navigation."
      >
        <p className={`mt-4 ${body}`}>
          When a bottom nav should stay put across tab changes but leave on a
          detail route, keep the nav outside an inner content boundary. That
          still uses one provider and one config —{" "}
          <Link href="/docs/nested-boundaries" className={link}>
            persistent layouts
          </Link>{" "}
          shows the shape.
        </p>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/transitions",
            title: "Transitions",
            body: "Pick the effect from the navigation you are building.",
          },
          {
            href: "/docs/frameworks",
            title: "Frameworks",
            body: "The config is shared; the wiring around it differs per stack.",
          },
          {
            href: "/docs/compatibility",
            title: "Browser & router support",
            body: "Which browsers and routers are covered.",
          },
          {
            href: "/docs/view-transition-api",
            title: "Why not View Transitions",
            body: "Where the browser API ends and the presets begin.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Why not View Transitions                                                   */
/* -------------------------------------------------------------------------- */

const VT_EXAMPLES = [
  {
    name: "Zoom",
    body: "The whole detail page unfolds from its image.",
    src: "/blog/view-transition-api-limitations/zoom-blur.gif",
    width: 360,
    height: 696,
  },
  {
    name: "Film",
    body: "A runtime scene with live video and several springs.",
    src: "/blog/view-transition-api-limitations/film.gif",
    width: 640,
    height: 360,
  },
  {
    name: "Sheet",
    body: "A live backdrop sits between the two pages.",
    src: "/blog/view-transition-api-limitations/sheet-blur-full.gif",
    width: 360,
    height: 696,
  },
];

const VT_ROWS: string[][] = [
  [
    "What is animated",
    "Old and new snapshots in a generated pseudo-element tree.",
    "The real leaving and arriving DOM, plus layers a preset creates.",
  ],
  [
    "Animation control",
    "CSS or Web Animations on the generated pseudo-elements.",
    "Web Animations on live elements, driven by spring timelines.",
  ],
  [
    "Route meaning",
    "The browser starts a transition; your code still decides what the navigation means.",
    "on/except, from/to and ordered pick the preset and resolve direction.",
  ],
  [
    "Interruption",
    "The running transition can be skipped; your code owns what replaces it.",
    "A new navigation force-completes the previous run, removes the page it had reinserted, and starts the next one.",
  ],
  [
    "Layout ownership",
    "Independent of framework mount and persistent-layout lifetime.",
    "Boundaries state which routed region may leave, enter or stay mounted.",
  ],
  [
    "Reuse",
    "Each app measures geometry and names its own snapshot groups.",
    "A preset owns the measuring, scene setup, pairing and cleanup once.",
  ],
];

export function ViewTransitionApiBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        Same-document{" "}
        <code className={inlineCode}>document.startViewTransition()</code> is
        available across current browsers, so this is not a support argument.
        SSGOI picks a different control model: it animates the live pages
        instead of snapshots of them.{" "}
        <a
          href="https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition"
          target="_blank"
          rel="noreferrer"
          className={link}
        >
          Current platform support
        </a>
      </p>

      <Section
        title="What a preset packages"
        lead="Each of these needs geometry, temporary layers and the leaving page's real DOM — the parts an app would otherwise rebuild per effect."
      >
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {VT_EXAMPLES.map((example) => (
            <figure key={example.name}>
              <div className="flex h-[320px] items-center justify-center overflow-hidden rounded-2xl border border-line bg-panel p-4">
                <Image
                  src={example.src}
                  alt={`${example.name} transition: ${example.body}`}
                  width={example.width}
                  height={example.height}
                  unoptimized
                  className="max-h-full w-auto max-w-full rounded-xl object-contain"
                />
              </div>
              <figcaption className={`mt-3 ${caption}`}>
                <span className="font-medium text-ink">{example.name}</span> —{" "}
                {example.body}
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section
        title="Snapshot tree, or live scene"
        lead="Both can use the Web Animations API. What differs is the material the animation runs on."
      >
        <CodeBlock
          className="mt-6"
          language="text"
          code={`View Transition API
::view-transition
└─ group
   └─ image-pair
      ├─ old snapshot
      └─ new snapshot

SSGOI
route boundary unmounts OUT ─┐
route boundary mounts IN ────┼─ preset measures + animates live DOM
temporary backdrop / pieces ─┘`}
        />

        <DocsTable
          head={["Concern", "View Transition API", "SSGOI"]}
          rows={VT_ROWS}
          minWidth="680px"
        />

        <div className="mt-8">
          <Note>
            None of this makes the native API a cross-fade. You can build shared
            elements and elaborate choreography with it — you just keep owning
            the geometry, the intermediate scene pieces, the routing policy and
            the cleanup.
          </Note>
        </div>
      </Section>

      <Section
        title="Choose by ownership"
        lead="Use the native API when your app wants to name its own snapshot groups. Use SSGOI when the same interaction should be reusable across routes, routers and frameworks."
      >
        <p className={`mt-4 ${body}`}>
          The full engineering account — geometry, live video, temporary DOM,
          blur layers and interruption — is in{" "}
          <a
            href="https://ssgoi.dev/blog/view-transition-api-limitations"
            className={link}
          >
            Why I didn&apos;t use the View Transition API
          </a>
          .
        </p>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/why-ssgoi",
            title: "Why SSGOI",
            body: "What it is for, and what it leaves alone.",
          },
          {
            href: "/docs/how-it-works",
            title: "How it works",
            body: "Follow the leaving page from unmount to cleanup.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Route boundaries                                                           */
/* -------------------------------------------------------------------------- */

export function BoundariesBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        A route boundary is the real DOM element that owns a changing page. The
        framework creates and removes it; SSGOI observes that lifetime and
        animates the region. The layout boundary each package ships builds this
        element from the route your provider&apos;s{" "}
        <code className={inlineCode}>framework</code> object reads, so a router
        does not need a dedicated SSGOI package.
      </p>
      <CodeBlock
        className="mt-6"
        code={`// React: use the committed pathname from your router.
<div key={pathname} data-ssgoi-transition={pathname}>
  {children}
</div>`}
      />
      <p className={`mt-6 ${body}`}>
        Place the boundary inside one provider. Get the pathname from the router
        in the same render as its children; a mount-time window.location read or
        an effect-delayed key can miss the outgoing page. The ready-made{" "}
        <code className={inlineCode}>SsgoiLayoutBoundary</code> does this for
        you and throws if its provider has no{" "}
        <code className={inlineCode}>framework</code>; each{" "}
        <Link href="/docs/frameworks" className={link}>
          framework guide
        </Link>{" "}
        shows the object for its router.
      </p>

      <Section
        title="What each value decides"
        lead="They start out identical, but they answer different questions and are read by different things."
      >
        <DocsTable
          head={["Value", "What it decides", "Who reads it"]}
          rows={[
            [
              <code key="k" className={inlineCode}>
                key
              </code>,
              "Whether this DOM node survives the navigation. SSGOI reacts to the framework destroying and rebuilding the routed node.",
              "Your framework",
            ],
            [
              <code key="i" className={inlineCode}>
                data-ssgoi-transition
              </code>,
              "Which logical route the node represents, so the leaving page can be paired with the arriving one and matched against your rules.",
              "SSGOI config",
            ],
          ]}
          minWidth="620px"
        />

        <div className="mt-8">
          <Note>
            Changing only the id on a node that stays mounted animates nothing.
            The key has to change too — the id labels the transition, the
            remount triggers it.
          </Note>
        </div>
        <p className={`mt-6 ${body}`}>
          <code className={inlineCode}>SsgoiLayoutBoundary</code> takes no SSGOI
          props and sets both itself. The id is always the route path. The key
          is the <code className={inlineCode}>config.layouts</code> scope that
          matches at the boundary&apos;s depth — the number of boundaries above
          it — and the route path when no scope matches there.
        </p>
      </Section>

      <Section
        title="Build a boundary for your router"
        id="manual-boundary"
        lead="The React wrapper only needs the route id and the lifetime of its DOM root."
      >
        <CodeBlock
          className="mt-5"
          code={`import type { HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  pathname: string;
  routeKey?: string | number;
};

export function RouteBoundary({ children, pathname, routeKey, ...props }: Props) {
  return (
    <div {...props} key={routeKey ?? pathname} data-ssgoi-transition={pathname}>
      {children}
    </div>
  );
}`}
        />
        <p className={`mt-5 ${body}`}>
          Feed this wrapper the active route's committed pathname and its
          children. A stable routeKey preserves a shell; changing page content
          still needs its own boundary. Do not put a browser-URL key around a
          background slot that an intercepted route should preserve.
        </p>
        <p className={`mt-4 ${body}`}>
          Other frameworks use their own lifetime primitives: Vue uses keyed
          elements, Solid uses a keyed Show, and SvelteKit detaches the outgoing
          snippet in onNavigate before its content changes. Qwik keeps the
          marker and key on the page's own root; Angular can recreate an
          embedded template. The framework guides show those connections and
          their limits.
        </p>
      </Section>

      <Section
        title="When they stop being the same"
        lead="A persistent layout gives several routes one shared mount while their route ids keep changing."
      >
        <p className={`mt-4 ${body}`}>
          A bottom-nav app is the usual case. Tab → tab should remount only the
          page content; tab → detail should remount the whole shell and take the
          nav with it. That needs an outer shell boundary and an inner content
          boundary, plus one <code className={inlineCode}>config.layouts</code>{" "}
          scope that lists the tab routes so the outer key holds across them.
        </p>
        <p className={`mt-4 ${body}`}>
          When both change in the same navigation, the outer one owns the
          transition. The outer node is the one the framework removes, so the
          inner boundary is torn down inside it — there is no separate node left
          for it to animate.
        </p>

        <div className="mt-6">
          <Note>
            Keep one <code className={inlineCode}>&lt;Ssgoi&gt;</code> provider.
            Add boundaries to express ownership; never nest providers.
          </Note>
        </div>
      </Section>

      <Section
        title="When the framework hides instead of unmounting"
        id="cache-components"
        lead="Next.js Cache Components keeps visited routes alive, so there is no remount for a key to trigger."
      >
        <p className={`mt-4 ${body}`}>
          With <code className={inlineCode}>cacheComponents</code> enabled,
          Next.js keeps a route you leave mounted inside React{" "}
          <code className={inlineCode}>&lt;Activity&gt;</code> and hides it, so
          Back brings it back with its state. SSGOI treats that hide as the
          route leaving and the reveal as it arriving.{" "}
          <code className={inlineCode}>SsgoiLayoutBoundary</code> would defeat
          this: its key change remounts the route and discards the state.
        </p>
        <p className={`mt-4 ${body}`}>
          <code className={inlineCode}>SsgoiPageBoundary</code> is the exception
          to the note above: it sets only the id and never a key, because the
          lifetime comes from the hide, not from a remount. Its id is the
          route&apos;s <code className={inlineCode}>pathname</code> and follows
          it only while the boundary is visible, so a hidden group boundary
          still names the route the user left from. It uses the same provider
          and <code className={inlineCode}>framework</code>, takes no SSGOI
          props, ignores <code className={inlineCode}>config.layouts</code>, and
          throws if its provider has no{" "}
          <code className={inlineCode}>framework</code>.
        </p>
        <p className={`mt-4 ${body}`}>
          The root layout keeps the provider with no boundary. Every route-group
          layout wraps its whole content in{" "}
          <code className={inlineCode}>SsgoiPageBoundary</code>, bottom nav
          included, so the nav leaves with its group. Every page wraps itself in
          one too. Intercepted <code className={inlineCode}>@modal</code> pages
          are not wrapped. The{" "}
          <Link href="/docs/frameworks/react#nextjs" className={link}>
            Next.js guide
          </Link>{" "}
          shows the files.
        </p>
        <DocsTable
          head={["Navigation", "What happens"]}
          rows={[
            [
              "Tab → tab",
              "The group stays visible; only the page boundary swaps, so the nav stays.",
            ],
            [
              "Tab → detail",
              "The whole tab group is hidden and leaves with its nav.",
            ],
            ["Detail → detail", "The detail group stays; only the page swaps."],
            [
              "Back",
              "The hidden route is revealed with its state intact and animates in.",
            ],
          ]}
          minWidth="560px"
        />
        <p className={`mt-6 ${body}`}>
          Wrap it once in your own screen component, such as an{" "}
          <code className={inlineCode}>AppScreen</code> every page returns, so
          no page can forget it.
        </p>
        <div className="mt-6">
          <Note>
            Do not mix <code className={inlineCode}>SsgoiLayoutBoundary</code>{" "}
            and <code className={inlineCode}>SsgoiPageBoundary</code> in the
            same region. A layout boundary&apos;s key change remounts the routes
            the page boundaries rely on staying alive.
          </Note>
        </div>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/nested-boundaries",
            title: "Persistent layouts",
            body: "Outer shell, inner content, route groups, intercepting modals.",
          },
          {
            href: "/docs/route-rules",
            title: "Route rules",
            body: "Match the ids you just set with on, from/to or ordered.",
          },
          {
            href: "/docs/how-it-works",
            title: "How it works",
            body: "Read this when you need to debug unmount or cleanup.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Route rules                                                                */
/* -------------------------------------------------------------------------- */

export function RouteRulesBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        <code className={inlineCode}>drill()</code>,{" "}
        <code className={inlineCode}>slide()</code> and the rest describe
        motion. The rule around one decides which navigations it covers, which
        way is forward, and what happens to scroll. Pick the relationship first.
      </p>

      <DocsTable
        head={["Rule", "Use it for", "Example"]}
        rows={[
          [
            <code key="on" className={inlineCode}>
              on + except
            </code>,
            "A route family or a drill-down scope.",
            "/posts ↔ /posts/42",
          ],
          [
            <code key="ft" className={inlineCode}>
              from / to
            </code>,
            "One precise relationship between two screens.",
            "/gallery ↔ /photo/42",
          ],
          [
            <code key="or" className={inlineCode}>
              ordered
            </code>,
            "Tabs or steps whose position decides direction.",
            "feed → search → profile",
          ],
        ]}
        minWidth="560px"
      />

      <p className={`mt-6 ${body}`}>
        <code className={inlineCode}>on</code>,{" "}
        <code className={inlineCode}>except</code>,{" "}
        <code className={inlineCode}>from</code> and{" "}
        <code className={inlineCode}>to</code> each take one pattern or an array
        of patterns, and the best-matching entry in the array is the one that
        scores. <code className={inlineCode}>ordered</code> is the exception:
        one pattern per slot, no arrays inside it.
      </p>

      <Section
        title="The three forms"
        lead="The way you write the relationship is the forward direction."
      >
        <CodeBlock
          className="mt-6"
          code={`const config = {
  transitions: [
    // Entering the family is forward, leaving it is backward.
    {
      on: "/posts/**",
      except: "/posts",
      transition: drill(),
    },

    // The written pair is forward. The reverse also matches.
    {
      from: "/gallery",
      to: "/photo/*",
      transition: zoom(),
    },

    // A rising index is forward.
    {
      ordered: ["/tabs/feed", "/tabs/search", "/tabs/profile"],
      transition: slide(),
    },
  ],
};`}
        />
        <p className={`mt-6 ${body}`}>
          A <code className={inlineCode}>from</code>/
          <code className={inlineCode}>to</code> pair matches in both
          orientations. Set{" "}
          <code className={inlineCode}>bidirectional: false</code> when only the
          orientation you wrote should match for a fresh navigation. Browser
          Back can still undo an observed entry using its recorded effect.
        </p>
        <p className={`mt-4 ${body}`}>
          In an <code className={inlineCode}>ordered</code> array both routes
          have to land on <em>different</em> entries; if they resolve to the
          same one, the rule does not match.
        </p>
        <p className={`mt-4 ${body}`}>
          Browser Back to a recorded entry&apos;s source uses the same effect
          with reversed direction and scroll endpoints. Browser Forward replays
          the original selection. Links and{" "}
          <code className={inlineCode}>push()</code> match current rules, even
          when revisiting the previous URL. Within one{" "}
          <code className={inlineCode}>on</code> scope that fresh visit is
          forward. Direct entries and unrecorded history pairs fall back to
          current rules.
        </p>
        <p className={`mt-4 ${body}`}>
          With an explicit gallery → photo/* pair, a new link from detail back
          to gallery is backward even when it uses push rather than browser
          Back. If both from and to are photo/*, their equal patterns defer to
          history: a related-photo push is forward and Back reverses the
          recorded visit. The transition consumes this direction unchanged; zoom
          and hero enter/exit markers identify element roles, not another
          direction.
        </p>
      </Section>

      <Section
        title="Path patterns"
        lead="Use exact paths until the relationship really is a family."
      >
        <DocsTable
          head={["Pattern", "Matches"]}
          rows={[
            [
              <code key="a" className={inlineCode}>
                /posts
              </code>,
              "Only /posts.",
            ],
            [
              <code key="b" className={inlineCode}>
                /posts/*
              </code>,
              "Exactly one more segment: /posts/42, but not /posts/42/edit.",
            ],
            [
              <code key="c" className={inlineCode}>
                /posts/:id
              </code>,
              "The same one segment as *, but ranked higher when two patterns compete. [id] and {id} work too; the name is never captured.",
            ],
            [
              <code key="d" className={inlineCode}>
                /posts/**
              </code>,
              "/posts itself plus any number of segments under it. ** only works as the last segment — a pattern like /a/**/b matches nothing.",
            ],
            [
              <code key="e" className={inlineCode}>
                {"/**"}
              </code>,
              "Every path.",
            ],
          ]}
          minWidth="560px"
        />
        <div className="mt-8">
          <Note>
            Query strings, hashes and trailing slashes are stripped before
            matching, so no rule can tell{" "}
            <code className={inlineCode}>/search?q=a</code> apart from{" "}
            <code className={inlineCode}>/search</code>. Partial-segment globs
            such as <code className={inlineCode}>/posts/p*</code> are not
            supported.
          </Note>
        </div>
      </Section>

      <Section
        title="When two rules match"
        lead="Higher priority wins, then the more specific path, then the rule you declared first."
      >
        <p className={`mt-4 ${body}`}>
          A rule with no <code className={inlineCode}>priority</code> is 0, so a
          negative value parks a broad fallback below everything else.
        </p>
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`transitions: [
  { priority: -100, on: "/**", transition: fade() },
  { on: "/posts/**", except: "/posts", transition: drill() },
]`}
        />
        <p className={`mt-6 ${body}`}>
          Note the last step: the <em>earliest</em> rule wins a tie, so a later
          duplicate never overrides an earlier one.
        </p>
        <p className={`mt-4 ${body}`}>
          Specificity is also not one shared scale. Each side of a rule scores
          its matched path — 100 per literal segment,{" "}
          <code className={inlineCode}>:id</code> 10,{" "}
          <code className={inlineCode}>*</code> 1,{" "}
          <code className={inlineCode}>**</code> 0, and a whole-path exact match
          jumps above all of them. An <code className={inlineCode}>on</code>{" "}
          rule then takes the <em>higher</em> of its two endpoints, while{" "}
          <code className={inlineCode}>from</code>/
          <code className={inlineCode}>to</code> and{" "}
          <code className={inlineCode}>ordered</code> take the <em>sum</em>. A
          pair rule wins whenever its two sides add up past the{" "}
          <code className={inlineCode}>on</code> rule&apos;s single best side.
          If the outcome matters, set{" "}
          <code className={inlineCode}>priority</code> rather than reasoning
          about the score.
        </p>
        <p className={`mt-4 ${body}`}>
          If nothing matches, nothing animates — and the navigation is not
          side-effect free. The arriving page is reset to the top, and the page
          you left has its recorded scroll position discarded, so an unmatched
          navigation also costs you the restore on the way back. Keep broad
          fallbacks at a low priority so they fill that gap.
        </p>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/transitions",
            title: "Transitions",
            body: "Pick a preset once the relationship is clear.",
          },
          {
            href: "/docs/scroll-restoration",
            title: "Scroll behavior",
            body: "See what scroll default the winning rule brings with it.",
          },
          {
            href: "/docs/middleware",
            title: "Middleware",
            body: "Strip locale, tenant or rewrite noise before rules match.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Scroll behavior                                                            */
/* -------------------------------------------------------------------------- */

export function ScrollRestorationBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        SSGOI records where each route was scrolled to and decides, per
        navigation, whether the arriving page starts at the top or comes back
        where you left it. The rule that matched supplies that decision, so most
        apps configure nothing here.
      </p>

      <Figure
        src="/docs/diagrams/scroll-restore.png"
        alt="Forward navigation records the list scroll position and resets the detail page; back navigation restores the list position."
        width={1672}
        height={941}
        caption="Scroll belongs to the matched route relationship, not to the visual preset."
      />

      <Section
        title="The automatic policy"
        lead="from and to name the rule's forward relationship, not the current navigation. Going backward swaps which page is physically leaving and arriving."
      >
        <DocsTable
          head={["Rule", "Forward from", "Forward to"]}
          rows={[
            [
              <code key="a" className={inlineCode}>
                on
              </code>,
              "restore",
              "reset",
            ],
            [
              <code key="b" className={inlineCode}>
                from / to
              </code>,
              "restore",
              "reset",
            ],
            [
              <code key="c" className={inlineCode}>
                ordered
              </code>,
              "restore",
              "restore",
            ],
          ]}
          minWidth="480px"
        />
        <p className={`mt-6 ${body}`}>
          Reset and restore only ever run on the page that is arriving. The
          leaving page keeps animating at the scroll position it already had.
        </p>
        <p className={`mt-4 ${body}`}>
          When both routes are already inside the same{" "}
          <code className={inlineCode}>on</code> scope, both count as the{" "}
          <code className={inlineCode}>to</code> side and both reset. For stack
          UX, use <code className={inlineCode}>except</code> to keep the source
          route outside the scope.
        </p>
      </Section>

      <Section
        title="When the scroll container moves"
        lead="Both pages are on screen at their own scroll position for the whole transition. When the container itself moves depends on what scrolls."
      >
        <ul className={`mt-6 flex list-disc flex-col gap-3 pl-5 ${body}`}>
          <li>
            <strong>The document scrolls.</strong> It stays where the leaving
            page left it while the transition plays, and moves to the arriving
            page&apos;s position in the same frame that ends the transition.
            Until then the arriving page is laid out that distance away with an
            inline <code className={inlineCode}>position: relative</code> and{" "}
            <code className={inlineCode}>top</code> (margins, if the page is
            absolutely positioned), removed in that same frame. It is real
            layout, so <code className={inlineCode}>position: sticky</code>{" "}
            inside the page and{" "}
            <code className={inlineCode}>getBoundingClientRect()</code> already
            give their resting values. iOS paints blank frames when the document
            is scrolled under freshly composited pages, which is why it is not
            moved earlier.
          </li>
          <li>
            <strong>An element scrolls</strong> (
            <code className={inlineCode}>overflow-y: auto</code> on a container
            of your own), or the navigation is Back/Forward and the browser
            restores the position itself (
            <code className={inlineCode}>history.scrollRestoration</code> left
            at <code className={inlineCode}>&quot;auto&quot;</code>): the
            container moves with the first frame.
          </li>
        </ul>
        <p className={`mt-6 ${body}`}>On a document scroller this means:</p>
        <ul className={`mt-4 flex list-disc flex-col gap-3 pl-5 ${body}`}>
          <li>
            <code className={inlineCode}>window.scrollY</code> and{" "}
            <code className={inlineCode}>scroll</code> events report the leaving
            page&apos;s position until the transition ends. Code in the arriving
            page that reads the scroll offset while it mounts, such as a header
            that changes past a threshold or a window virtualizer, sees that
            value. Measure the element instead, or wait for the transition state
            to be idle (below).
          </li>
          <li>
            A scroll to the top, or to the arriving page&apos;s position, made
            while the transition plays is undone; SSGOI applies that position
            itself at the end. A router that scrolls on navigation needs no
            change. Any other scroll, such as a scrollbar drag or{" "}
            <code className={inlineCode}>focus()</code> bringing a field into
            view, moves both pages and is kept.
          </li>
          <li>
            Content that scrolls with the document but sits outside the route
            boundary (a header that is not sticky, a footer) follows the
            document: it switches when the transition ends, not when it starts.
            Fixed and sticky chrome is unaffected.
          </li>
        </ul>
        <p className={`mt-6 ${body}`}>
          Once applied, the position is re-asserted on the following frames
          while it is not reached, for content that is still growing or a router
          that scrolls after SSGOI.
        </p>
      </Section>

      <Section
        title="Scrolling during a transition"
        lead="SSGOI suppresses accidental scroll input while a page transition prepares and plays, so a tall leaving page does not expose blank space below the arriving page during ordinary scrolling."
      >
        <p className={`mt-6 ${body}`}>
          Wheel, single-finger touchmove, and page-scroll keys are blocked
          without changing CSS, native scrollbars, gutters, padding, or
          container dimensions. Taps, text editing and zoom gestures remain
          available. Overlapping transitions share the input listeners, which
          are released after the leaving page is removed or hidden. Errors and
          provider teardown also release them. Async preparation has a
          five-second deadline; paused playback keeps its lock until completion
          or teardown.
        </p>
        <p className={`mt-4 ${body}`}>
          Native scrollbar clicking or dragging and programmatic scroll
          restoration remain available. Already-running native momentum is not
          rewound.
        </p>
        <p className={`mt-4 ${body}`}>
          If your app already manages scroll locking, set{" "}
          <code className={inlineCode}>scrollLock: false</code> on the top-level
          config. This leaves the rule&apos;s scroll restoration policy intact.
        </p>
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`const config = {
  scrollLock: false,
  transitions: [{ from: "/gallery", to: "/photo/*", transition: zoom() }],
};`}
        />
      </Section>

      <Section
        title="Wait for the transition from your code"
        lead="A page that scrolls itself on arrival, such as an anchor jump or scrollIntoView, fights the animation and the scroll policy. Read the provider's transition state and act once it is idle."
      >
        <CodeBlock
          className="mt-6"
          language="tsx"
          code={`import { useEffect } from "react";
import { useSsgoiTransition } from "@ssgoi/react";

export function Comments({ anchor }: { anchor: string }) {
  const { status } = useSsgoiTransition();
  useEffect(() => {
    if (status !== "idle") return;
    document.getElementById(anchor)?.scrollIntoView();
  }, [status, anchor]);
  return null;
}`}
        />
        <p className={`mt-6 ${body}`}>
          The status is <code className={inlineCode}>idle</code> or{" "}
          <code className={inlineCode}>transitioning</code>; while transitioning
          it also carries <code className={inlineCode}>from</code>,{" "}
          <code className={inlineCode}>to</code> and{" "}
          <code className={inlineCode}>direction</code>. It flips as soon as the
          navigation is paired, one microtask after the DOM changed, and returns
          to idle when the run releases, the same span the scroll-input lock
          covers. A navigation without a matching rule never leaves idle.
        </p>
        <p className={`mt-4 ${body}`}>
          The same snapshot is{" "}
          <code className={inlineCode}>getSsgoiTransition()</code> in Svelte (a
          store), <code className={inlineCode}>useSsgoiTransition()</code> in
          Vue (a ref), Solid (a signal) and Qwik (a store), and{" "}
          <code className={inlineCode}>injectSsgoiTransition()</code> in Angular
          (a signal). Each{" "}
          <Link href="/docs/frameworks" className={link}>
            framework guide
          </Link>{" "}
          shows its form.
        </p>
      </Section>

      <Section
        title="Override one relationship"
        lead="Reach for preserveScroll only when the automatic behaviour is wrong for that rule. Both keys are required."
      >
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`{
  from: "/gallery",
  to: "/photo/*",
  preserveScroll: { from: true, to: true },
  transition: zoom(),
}`}
        />
      </Section>

      <Section
        title="Share one scroll across tabs"
        lead={`Tabs under one header should not jump when you switch between them. With preserveScroll: "shared" the arriving page opens where the container already is.`}
      >
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`{
  ordered: ["/profile/:id/posts", "/profile/:id/reels", "/profile/:id/tagged"],
  preserveScroll: "shared",
  transition: slide(),
}`}
        />
        <p className={`mt-6 ${body}`}>
          The leaving page keeps that same position, so it animates out without
          an offset. Each page&apos;s own position is still restored by the
          other rules that bring it back, such as Back from a post opened in the
          grid.
        </p>
      </Section>

      <Section
        title="Mobile and desktop"
        lead="There is no separate mobile scroll switch. Serve different rule sets and each winning rule brings its own default or override."
      >
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`transitions: ({ isMobile }) =>
  isMobile
    ? [
        {
          on: "/posts/**",
          except: "/posts",
          transition: drill(),
        },
      ]
    : [
        {
          from: "/posts",
          to: "/posts/*",
          preserveScroll: { from: true, to: false },
          transition: fade(),
        },
      ]`}
        />
      </Section>

      <Section
        title="Two things worth knowing"
        lead="Both of these read as a scroll bug long before anyone suspects the engine."
      >
        <div className="mt-6">
          <Note>
            Only the vertical offset is compensated while the leaving page
            animates. A horizontally scrolled page is re-inserted at{" "}
            <code className={inlineCode}>left: 0</code>, so it will appear to
            jump sideways.
          </Note>
        </div>
        <div className="mt-6">
          <Note>
            <code className={inlineCode}>scroll()</code> is a visual page
            transition. Scroll restoration is navigation state. The two features
            have nothing to do with each other.
          </Note>
        </div>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/route-rules",
            title: "Route rules",
            body: "The semantic from and to sides this policy reads.",
          },
          {
            href: "/docs/middleware",
            title: "Middleware",
            body: "Normalized route ids double as scroll identities.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Middleware                                                                 */
/* -------------------------------------------------------------------------- */

export function MiddlewareBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        Add middleware when the URL carries structure your transition rules
        should ignore — a locale, a tenant prefix, a rewrite. It rewrites the
        route ids once, before anything else sees them.
      </p>

      <Section
        title="Normalize before matching"
        lead="Middleware takes the raw from and to ids and returns the logical ids every rule works with."
      >
        <CodeBlock
          className="mt-6"
          language="text"
          code={`raw URL        /en/posts/42  →  /en/posts
                       │ middleware removes locale
logical route     /posts/42     →  /posts
                       │
                       └─ one shared rule set`}
        />
        <CodeBlock
          className="mt-6"
          language="ts"
          code={`const config = {
  middleware: (from, to) => ({
    from: from.replace(/^\\/(en|ko)(?=\\/|$)/, ""),
    to: to.replace(/^\\/(en|ko)(?=\\/|$)/, ""),
  }),
  transitions: [
    {
      on: "/posts/**",
      except: "/posts",
      transition: drill(),
    },
  ],
};`}
        />
      </Section>

      <Section
        title="One identity all the way through"
        lead="The resolved id is what rules match and what scroll positions are filed under."
      >
        <p className={`mt-4 ${body}`}>
          Above, <code className={inlineCode}>/en/posts</code> and{" "}
          <code className={inlineCode}>/ko/posts</code> both become{" "}
          <code className={inlineCode}>/posts</code>. They match the same rules
          and share one restored scroll position. If the two locales must keep
          separate state, do not collapse them onto the same id.
        </p>
        <div className="mt-6">
          <Note>
            For scroll bookkeeping the middleware is called with the same path
            on both sides, and only its <code className={inlineCode}>from</code>{" "}
            result is used. Write it as a plain per-path rewrite: one that
            branches on <code className={inlineCode}>from !== to</code>, or
            rewrites the two sides differently, will file scroll under an id you
            did not expect.
          </Note>
        </div>
      </Section>

      <Section
        title="What not to use it for"
        lead="Middleware removes incidental URL structure. It should not hide a complicated transition model."
      >
        <ul
          className={`mt-5 ${measure} flex list-disc flex-col gap-2 pl-5 ${prose}`}
        >
          <li>
            Device branching — use{" "}
            <code className={inlineCode}>{"transitions({ isMobile })"}</code>.
          </li>
          <li>Persistent layout lifetime — use boundaries and scoped keys.</li>
          <li>
            Effect variants — pass props to{" "}
            <code className={inlineCode}>drill()</code>,{" "}
            <code className={inlineCode}>sheet()</code> and the rest.
          </li>
        </ul>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/route-rules",
            title: "Route rules",
            body: "Match the normalized ids with on, from/to or ordered.",
          },
          {
            href: "/docs/scroll-restoration",
            title: "Scroll behavior",
            body: "The state that follows the resolved id.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Troubleshooting                                                            */
/* -------------------------------------------------------------------------- */

const TROUBLE_CHECKS: Array<{ title: string; items: ReactNode[] }> = [
  {
    title: "Nothing animates",
    items: [
      "Both routes render under the same single <Ssgoi> provider.",
      "The leaving and arriving route roots both carry data-ssgoi-transition.",
      "The boundary key changes when that routed region changes. Changing only the id on a node that stays mounted does nothing.",
      "One route rule matches the pair. If none does, nothing animates: the arriving page resets to the top, and the page you left loses its saved scroll position.",
      "An edge swipe from either screen edge (iOS swipe-back, Android system back gesture) is detected as a native gesture, and the transition is skipped on purpose.",
    ],
  },
  {
    title: "The wrong region animates",
    items: [
      "Find the nearest boundary whose key changed.",
      "Keep persistent UI outside the inner boundary that remounts.",
      "Reuse an outer key only while the routes really share that shell.",
      "Do not create a nested <Ssgoi> provider.",
      "When a parent and a child boundary both change in one navigation, the outer one owns the transition.",
    ],
  },
  {
    title: "The page jumps or flickers",
    items: [
      "Give the element around <Ssgoi> a positioned containing block — the leaving page is re-inserted position: absolute and anchors to it.",
      "Clip horizontal overflow for transitions that travel past the viewport.",
      "Give routed pages a full-height background when the design needs one.",
    ],
  },
  {
    title: "Scroll is unexpected",
    items: [
      "Identify the rule that won; the scroll policy belongs to that relationship.",
      "Check middleware if the visible URL and the logical route id differ.",
      "Remove preserveScroll and confirm the automatic default first.",
      "Define the config object outside render, or memoize it. A new object on every render rebuilds the context and drops every recorded scroll position.",
      "If the arriving page scrolls itself (anchor jump, scrollIntoView, focus), defer it until the provider's transition state is idle. See Scroll restoration.",
      "When the document itself scrolls, window.scrollY is still the leaving page's position while the transition plays. A page that reads it as it mounts should measure its element or wait for idle too.",
    ],
  },
];

export function TroubleshootingBody() {
  return (
    <div className="mt-8">
      <Note>
        Work from the outside in: provider, markers, boundary key, winning rule,
        then layout. Engine internals are the last stop, not the first.
      </Note>

      <Steps>
        {TROUBLE_CHECKS.map((check, index) => (
          <Step key={check.title} n={index + 1} title={check.title}>
            <ul
              className={`${measure} flex list-disc flex-col gap-2 pl-5 ${prose}`}
            >
              {check.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </Step>
        ))}
      </Steps>

      <Section
        title="Layout sanity check"
        lead="This is the minimum shell the leaving page expects while SSGOI has it re-inserted."
      >
        <CodeBlock
          className="mt-6"
          code={`<main className="relative z-0 min-h-dvh overflow-x-clip">
  <Ssgoi config={config}>{children}</Ssgoi>
</main>`}
        />
        <div className="mt-6">
          <Note>
            Use <code className={inlineCode}>overflow-x: clip</code>, not{" "}
            <code className={inlineCode}>hidden</code>. Hiding one axis makes
            the other computed <code className={inlineCode}>auto</code>, which
            turns the wrapper itself into the scroll container — and SSGOI then
            records scroll against the wrong element.
          </Note>
        </div>
      </Section>

      <NextLinks
        title="If the checklist did not cover it"
        links={[
          {
            href: "/docs/frameworks",
            title: "Frameworks",
            body: "Check the routed DOM lifecycle for your stack.",
          },
          {
            href: "/docs/boundaries",
            title: "Route boundaries",
            body: "Separate the key that remounts from the id that matches.",
          },
          {
            href: "/docs/layout",
            title: "Layout shell",
            body: "Containing blocks and horizontal clipping.",
          },
          {
            href: "/docs/how-it-works",
            title: "How it works",
            body: "Unmount, re-insertion, animation, cleanup.",
          },
        ]}
      />

      <p className={`mt-8 ${caption}`}>
        Agent-oriented checklist:{" "}
        <a
          href="https://ssgoi.dev/llms/troubleshooting.txt"
          target="_blank"
          rel="noreferrer"
          className={link}
        >
          /llms/troubleshooting.txt
        </a>
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Frameworks                                                                 */
/* -------------------------------------------------------------------------- */

export function FrameworksIndexBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        Choose your rendering framework first, then give the provider a{" "}
        <code className={inlineCode}>framework</code> object that reads your
        router and wrap routed content in the package&apos;s layout boundary.
        Boundaries take no SSGOI props and key themselves from{" "}
        <code className={inlineCode}>config.layouts</code>. Transition factories
        and route rules are identical everywhere; the provider and boundary
        wiring differ per stack — Qwik takes a QRL config factory, Angular an{" "}
        <code className={inlineCode}>ssgoi</code> directive.
      </p>
      <p className={`mt-4 ${body}`}>
        Coming from a 7.x router subpath such as{" "}
        <code className={inlineCode}>@ssgoi/react/nextjs</code>? 8.0 removed
        them; the{" "}
        <Link href="/docs/migration-v8" className={link}>
          migration guide
        </Link>{" "}
        shows the framework object that replaces each one.
      </p>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {FRAMEWORK_DOCS.map((doc) => {
          const href = `/docs/frameworks/${doc.slug}`;

          return (
            <li key={doc.slug} className="py-5">
              <div className="flex gap-4">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-ink">
                    <Link href={href} className="hover:underline">
                      {doc.name}
                    </Link>
                    <span className="ml-2 font-normal text-ink-faint">
                      {doc.pkg}
                    </span>
                  </h2>
                  <p className={`mt-1.5 ${measure} ${prose}`}>{doc.lead}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem]">
                    <Link href={href} className={link}>
                      Guide
                    </Link>
                    {doc.llmsUrl && (
                      <a
                        href={doc.llmsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={link}
                      >
                        Agent guide
                      </a>
                    )}
                    {doc.routers.map((router) => (
                      <Link
                        key={router.slug}
                        href={`${href}#${router.slug}`}
                        className={link}
                      >
                        {router.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Section
        title="What every stack shares"
        lead="Once the boundary is wired, the mental model is the same everywhere."
      >
        <ul
          className={`mt-5 ${measure} flex list-disc flex-col gap-2 pl-5 ${prose}`}
        >
          <li>Route rules choose the navigation relationship.</li>
          <li>Transition factories choose the motion and its variants.</li>
          <li>Boundaries choose the routed region that owns the motion.</li>
        </ul>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/route-rules",
            title: "Route rules",
            body: "on/except, from/to and ordered, once the provider is wired.",
          },
          {
            href: "/docs/boundaries",
            title: "Route boundaries",
            body: "The key and the route id, before you add persistent layouts.",
          },
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Native app feel                                                            */
/* -------------------------------------------------------------------------- */

const COMWIT_UI_URL = "https://library.comwit.io/ui";

/** Rendered on the page and reused verbatim as its FAQPage JSON-LD. */
export const NATIVE_APP_FEEL_FAQ = [
  {
    question: "How do I make my web app feel like a native app?",
    answer:
      "Most of the difference is navigation. Native apps move between screens with direction: a detail screen pushes in from the side, a temporary task rises as a sheet, tabs slide in order, and Back reverses the motion and returns to the same scroll position. SSGOI adds those page transitions to an existing web app without replacing its router, so the same app feels native in a mobile browser, as an installed PWA or inside a WebView.",
  },
  {
    question:
      "Does SSGOI work inside a WebView app built with Capacitor, Tauri or React Native WebView?",
    answer:
      "Yes. SSGOI runs inside the web app itself, so any WebView that renders that app runs it too: Capacitor and Ionic, Tauri, React Native WebView, Flutter WebView and in-app browsers. There is no native plugin to install. It needs the Web Animations API, which WKWebView on iOS and the Chromium-based Android System WebView both provide.",
  },
  {
    question: "Does SSGOI conflict with the iOS or Android back swipe?",
    answer:
      "No. An edge swipe from either side of the screen (iOS swipe-back, including inside WKWebView, and the Android system back gesture) is detected as a native gesture, and SSGOI skips its own transition for that navigation so the page never animates twice.",
  },
  {
    question: "Can I add native-style page transitions to a PWA?",
    answer:
      "Yes. A PWA is the same web app with an install icon, so SSGOI works unchanged. Use transitions({ isMobile }) to give phones drill and sheet navigation while desktop keeps a lighter fade.",
  },
] as const;

export function NativeAppFeelBody() {
  return (
    <div className="mt-8">
      <p className={body}>
        Capacitor, Tauri, Ionic, React Native WebView and Flutter&apos;s WebView
        all render your web app as it is, and so does a PWA added to the home
        screen. The pages still swap instantly, and an instant swap is the
        clearest sign that a screen is a web page. SSGOI adds what a native
        navigation stack gives you for free: the next screen arrives from a
        direction, the previous one leaves, and that direction tells the user
        where they are.
      </p>
      <p className={`mt-4 ${body}`}>
        It does this inside the web app, with the router you already have. There
        is no native plugin, no bridge and no second codebase, so the same build
        behaves the same in Mobile Safari, Chrome, an installed PWA and every
        WebView shell.
      </p>

      <Section
        title="What native navigation does"
        lead="Each behaviour is a route rule or an option in SSGOI, not code you write per page."
      >
        <DocsTable
          head={["Native behaviour", "In SSGOI"]}
          rows={[
            [
              "A detail screen pushes in; Back pops it",
              <>
                <Link href="/docs/transitions/drill" className={link}>
                  Drill
                </Link>{" "}
                on the list and everything under it. Back plays the same motion
                in reverse.
              </>,
            ],
            [
              "A compose or filter screen rises as a sheet",
              <>
                <Link href="/docs/transitions/sheet" className={link}>
                  Sheet
                </Link>{" "}
                on that route only, above the page that opened it.
              </>,
            ],
            [
              "Tabs move in their order",
              <>
                An <code className={inlineCode}>ordered</code> rule with{" "}
                <Link href="/docs/transitions/slide" className={link}>
                  Slide
                </Link>
                , so direction follows tab position.
              </>,
            ],
            [
              "The tab bar stays put",
              <>
                Keep the bottom nav outside an inner boundary with{" "}
                <Link href="/docs/nested-boundaries" className={link}>
                  persistent layouts
                </Link>
                .
              </>,
            ],
            [
              "Back returns to the same scroll position",
              <>
                <Link href="/docs/scroll-restoration" className={link}>
                  Scroll behavior
                </Link>{" "}
                restores the page you come back to and resets the one you open.
              </>,
            ],
            [
              "The OS owns the back swipe",
              "Edge swipes on iOS (Safari and WKWebView) and the Android back gesture are detected, and SSGOI stays out of the way.",
            ],
          ]}
          minWidth="560px"
        />
      </Section>

      <Section
        title="Phones and desktop from one config"
        lead="A PWA or responsive web app usually wants stack navigation on a phone and something quieter on a wide screen."
      >
        <p className={`mt-4 ${body}`}>
          Pass a function to{" "}
          <code className={inlineCode}>{"transitions({ isMobile })"}</code> and
          return a different rule set for each.{" "}
          <Link href="/docs/route-rules" className={link}>
            Route rules
          </Link>{" "}
          has the full example.
        </p>
      </Section>

      <Section
        title="App screens to go with it"
        lead="Transitions are the motion between screens. The screens themselves still need app chrome."
      >
        <p className={`mt-4 ${body}`}>
          <a
            href={COMWIT_UI_URL}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            Comwit UI
          </a>{" "}
          is a mobile app component kit built on SSGOI: app shell, app bar,
          bottom nav, bottom sheet, pull to refresh and a page transition
          component that wires SSGOI in for you.
        </p>
        <p className={`mt-4 ${body}`}>
          A React Native or Expo app can ship these transitions today by
          rendering the web app in{" "}
          <code className={inlineCode}>react-native-webview</code>. To animate
          native screens instead, the{" "}
          <Link href="/docs/frameworks/react-native" className={link}>
            React Native package
          </Link>{" "}
          shares the same route matching and physics. It is still experimental.
        </p>
      </Section>

      <Section title="FAQ">
        <div className="mt-6 flex flex-col gap-8">
          {NATIVE_APP_FEEL_FAQ.map((qa) => (
            <div key={qa.question}>
              <Heading3>{qa.question}</Heading3>
              <p className={`mt-3 ${body}`}>{qa.answer}</p>
            </div>
          ))}
        </div>
      </Section>

      <NextLinks
        links={[
          {
            href: "/docs/install",
            title: "Quick start",
            body: "One provider file and one layout edit.",
          },
          {
            href: "/docs/transitions",
            title: "Transitions",
            body: "Pick the motion for each kind of navigation.",
          },
        ]}
      />
    </div>
  );
}
