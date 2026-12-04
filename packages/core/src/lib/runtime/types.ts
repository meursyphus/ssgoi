export type NavigationDirection = "forward" | "backward";
export type PathPatterns = string | readonly string[];

/**
 * When a page gets its scroll position back as it arrives.
 * - `"never"`: always opens at the top.
 * - `"history"`: only on browser Back/Forward (a history traversal).
 * - `"always"`: also when a link or `push` navigates to it.
 */
export type ScrollRestore = "never" | "history" | "always";
/**
 * Keyed by the direction the rule resolved for the navigation; the value
 * applies to the page arriving in that direction.
 */
export type PreserveScrollConfig = {
  forward: ScrollRestore;
  backward: ScrollRestore;
};
/**
 * One `ScrollRestore` applies to both directions. `"shared"` gives the rule's
 * pages one scroll position: the incoming page opens where the container
 * already is instead of at its own saved or reset position (profile tabs
 * under one header, for example).
 */
export type PreserveScrollOption =
  | ScrollRestore
  | PreserveScrollConfig
  | "shared";

type RuleBase<T> = {
  transition: T;
  preserveScroll?: PreserveScrollOption;
  /** Higher priority wins before path specificity. Defaults to 0. */
  priority?: number;
};

export type OnRouteRule<T> = RuleBase<T> & {
  on: PathPatterns;
  except?: PathPatterns;
  from?: never;
  to?: never;
  ordered?: never;
  bidirectional?: never;
};

export type PairRouteRule<T> = RuleBase<T> & {
  from: PathPatterns;
  to: PathPatterns;
  bidirectional?: boolean;
  on?: never;
  except?: never;
  ordered?: never;
};

export type OrderedRouteRule<T> = RuleBase<T> & {
  ordered: readonly string[];
  on?: never;
  except?: never;
  from?: never;
  to?: never;
  bidirectional?: never;
};

export type RouteRule<T> =
  | OnRouteRule<T>
  | PairRouteRule<T>
  | OrderedRouteRule<T>;
/** Container width below 768 logical units, rather than an OS check. */
export type TransitionsResolverArgs = { isMobile: boolean };
export type TransitionsFn<T> = (
  args: TransitionsResolverArgs,
) => readonly RouteRule<T>[];
export type TransitionsOption<T> = readonly RouteRule<T>[] | TransitionsFn<T>;
/**
 * A region of routes that share one layout instance. Siblings are tried in
 * order and the first match wins; `layouts` scopes nest inside the chosen one.
 */
export type LayoutScope = {
  paths: PathPatterns;
  except?: PathPatterns;
  layouts?: readonly LayoutScope[];
};

export type RouteConfig<T> = {
  transitions?: TransitionsOption<T>;
  /**
   * The application's layout tree. A layout boundary at depth N stays mounted
   * while navigation stays inside the same depth-N scope instance.
   */
  layouts?: readonly LayoutScope[];
  middleware?: (from: string, to: string) => { from: string; to: string };
};
