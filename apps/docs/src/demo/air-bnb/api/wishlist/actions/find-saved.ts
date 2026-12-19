import { createAction, ActionError } from "@/lib/utils";
import { listing, type ListingCollection } from "@/demo/air-bnb/api/listing";
import { data } from "../data";

async function _findSaved(key = "saved"): Promise<ListingCollection> {
  const list = data.lists.find((item) => item.key === key);
  if (!list) throw new ActionError("Unknown wishlist");
  const items = await listing.findMany(list.ids);
  return {
    key,
    title: list.title,
    subtitle: items.length ? `${items.length} saved` : "Nothing saved yet",
    items,
  };
}

export const findSaved = createAction(_findSaved);
