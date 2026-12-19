"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { ChevronRight, Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useWishlist } from "@/demo/air-bnb/state/wishlist";
import { wishlistKeys } from "../collection/keys";

const PickerContext = createContext<{
  pending: string | null;
  open: (id: string) => void;
} | null>(null);
export function usePicker() {
  return useContext(PickerContext)!;
}

// Keep the optimistic state separate from committed lists. Cancellation
// never touches the collection, its sort order, scroll offset or filters.
export function WishlistPicker({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [choice, setChoice] = useState<{ id: string; pathname: string } | null>(
    null,
  );
  const pending = choice?.pathname === pathname ? choice.id : null;
  const wishlist = useWishlist((state) => ({
    lists: state.overview.data.lists,
    actions: state.actions,
  }));
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const sheet = dialog.current!;
    if (pending) sheet.showModal();
    else sheet.close();
  }, [pending]);
  return (
    <PickerContext.Provider
      value={{ pending, open: (id) => setChoice({ id, pathname }) }}
    >
      {children}
      <dialog
        ref={dialog}
        aria-label="Save to wishlist"
        onClose={() => setChoice(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-auto w-full max-w-none overflow-hidden rounded-t-[24px] bg-transparent p-0 text-neutral-900 backdrop:bg-black/45 md:bottom-[max(4vh,calc(50dvh-365px))] md:max-w-[min(90vw,340px)] md:rounded-3xl"
      >
        {pending && (
          <motion.div
            initial={reduced ? false : { y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 35 }}
            className="bg-white px-5 pt-6 pb-[calc(var(--safe-bottom)+1rem)]"
          >
            <h2 className="mb-4 text-xl font-semibold tracking-tight">
              Save to wishlist
            </h2>
            {wishlist.lists
              .filter((list) => wishlistKeys.includes(list.key))
              .map((list) => (
                <button
                  type="button"
                  key={list.key}
                  onClick={() => {
                    void wishlist.actions.toggle(pending, list.key);
                    dialog.current?.close();
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl py-2.5 text-left hover:bg-neutral-50"
                >
                  {list.covers[0] ? (
                    <img
                      alt=""
                      width={56}
                      height={56}
                      className="size-14 rounded-xl object-cover"
                      src={list.covers[0]}
                    />
                  ) : (
                    <span className="grid size-14 place-items-center rounded-xl bg-neutral-100 text-neutral-400">
                      <Heart size={21} />
                    </span>
                  )}
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold">
                      {list.title}
                    </span>
                    <span className="text-[13px] text-neutral-500">
                      {list.caption}
                    </span>
                  </span>
                  <ChevronRight size={18} className="text-neutral-400" />
                </button>
              ))}
            <button
              type="button"
              className="mt-4 h-12 w-full cursor-pointer rounded-xl border border-neutral-900 text-sm font-medium"
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
          </motion.div>
        )}
      </dialog>
    </PickerContext.Provider>
  );
}
