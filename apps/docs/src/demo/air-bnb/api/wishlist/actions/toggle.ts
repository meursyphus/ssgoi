import { createAction } from "@/lib/utils";
import { data } from "../data";
import type { WishlistToggleResult } from "../types";

async function _toggle(
  listingId: string,
  key?: string,
): Promise<WishlistToggleResult> {
  return data.toggle(listingId, key);
}

export const toggle = createAction(_toggle);
