import { origin, reveal, smooth } from "./reveal";

/** Two clips on separate surfaces let the content move with the cut.
 * Only the second half needs a copy. Keep the real page in normal flow. */
export function divide(mode: "vertical" | "horizontal" | "row") {
  const row = mode === "row";
  const vertical = mode === "vertical";
  return reveal(
    row ? { stiffness: 335, damping: 34 } : 0.76,
    "parent",
    ({ parent, detail, track, onCleanup }) => {
      const box = parent.getBoundingClientRect();
      const marker = row
        ? origin(parent, detail, "unfold")?.getBoundingClientRect()
        : undefined;
      const size = vertical ? box.width : box.height;
      const cut = marker
        ? Math.max(0, Math.min(size, marker.top + marker.height / 2 - box.top))
        : size / 2;
      // Clear the selected row as the seam opens so two halves of its
      // text never travel across the receipt.
      const halfRow = Math.min((marker?.height ?? 0) / 2, cut, size - cut);
      const gap = (p: number) => halfRow * smooth(p / 0.16);
      const copy = parent.cloneNode(true) as HTMLElement;
      // A returning parent is a live boundary. Never register its second
      // visual half as a separate incoming route.
      copy.setAttribute("data-ssgoi-clone", "");
      copy.setAttribute("aria-hidden", "true");
      copy.setAttribute("inert", "");
      for (const node of [
        copy,
        ...copy.querySelectorAll("[id], [data-ssgoi-transition]"),
      ]) {
        node.removeAttribute("id");
        node.removeAttribute("data-ssgoi-transition");
      }
      Object.assign(copy.style, {
        position: "absolute",
        top: `${parent.offsetTop}px`,
        left: `${parent.offsetLeft}px`,
        margin: "0",
        width: `${box.width}px`,
        height: `${box.height}px`,
        pointerEvents: "none",
      });
      onCleanup?.(() => copy.remove());
      parent.after(copy);
      copy.scrollTop = parent.scrollTop;
      const descendants = copy.querySelectorAll("*");
      parent.querySelectorAll("*").forEach((el, i) => {
        if (el.scrollTop) descendants[i]!.scrollTop = el.scrollTop;
        if (el.scrollLeft) descendants[i]!.scrollLeft = el.scrollLeft;
      });
      const progress = (p: number) => (row ? p : smooth(p));
      const axis = vertical ? "X" : "Y";
      return {
        parent: [
          track(parent, (p) => ({
            clipPath: vertical
              ? `inset(0 ${size - cut}px 0 0)`
              : `inset(0 0 ${size - cut + gap(p)}px 0)`,
            transform: `translate${axis}(${(halfRow - cut) * progress(p)}px)`,
          })),
          track(
            copy,
            (p) => ({
              clipPath: vertical
                ? `inset(0 0 0 ${cut}px)`
                : `inset(${cut + gap(p)}px 0 0 0)`,
              transform: `translate${axis}(${(size - cut - halfRow) * progress(p)}px)`,
            }),
            true,
          ),
        ],
        detail: [
          track(detail, (p) => ({
            transform: `scale(${1 + (row ? 0.045 : 0.13) * (1 - progress(p))})`,
            opacity: row ? 0.8 + 0.2 * p : 1,
          })),
        ],
      };
    },
  );
}
