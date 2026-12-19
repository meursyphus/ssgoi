"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { data } from "../../api/photo/data";
import { BASE } from "./paths";

// All demo grids are subsets of the library's chronological order.
export const libraryIds = data.all().map((photo) => photo.id);
export const photoPath = (id: string) => `${BASE}/p/${id}`;

type Source = { ids: string[]; href: string };
function useViewerState() {
  const [source, setSource] = useState<Source>({ ids: libraryIds, href: BASE });
  const [memory, setMemory] = useState({ group: 0, item: 0 });
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  return { source, setSource, favorites, setFavorites, memory, setMemory };
}
const ViewerContext = createContext<ReturnType<typeof useViewerState> | null>(
  null,
);
export function ViewerProvider({ children }: { children: ReactNode }) {
  const viewer = useViewerState();
  return (
    <ViewerContext.Provider value={viewer}>{children}</ViewerContext.Provider>
  );
}
export function useViewer() {
  return useContext(ViewerContext)!;
}

// Remember the exact originating list (including search and album subsets)
// across photo replacements. The grid is unmounted while the viewer is open.
export function useViewerSource(ids: string[]) {
  const { setSource } = useViewer();
  const order = ids.join(",");
  useLayoutEffect(() => {
    const { pathname, search } = window.location;
    setSource({ href: pathname + search, ids: order ? order.split(",") : [] });
  }, [order, setSource]);
}
