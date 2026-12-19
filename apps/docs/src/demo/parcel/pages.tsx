"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  ArrowLeft,
  Check,
  Copy,
  MapPin,
  PackageCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import { DemoBackLink } from "@/lib/components/demo-back-link";
import { useDemoBack } from "@/lib/hooks/use-demo-back";
import { useParcel } from "./store";
import { Directory } from "./directory";
import {
  base,
  search,
  findOrders,
  shipments,
  statuses,
  type Order,
} from "./orders";

function Listing({ searching = false }: { searching?: boolean }) {
  const { updates, results, setOrigin } = useParcel();
  const [featured] = findOrders(searching ? results : "", updates);
  const router = useRouter();
  return (
    <>
      <div className="h-full md:hidden">
        <Directory searching={searching} />
      </div>
      <section className="hidden h-full flex-col items-center justify-center gap-6 bg-[#f7f8fb] p-12 text-center md:flex">
        {featured ? (
          <>
            <Image
              width={380}
              height={250}
              unoptimized
              className="aspect-[1.5] max-h-[40vh] w-full max-w-[400px] rounded-2xl object-cover"
              src={`/demo/${featured.art}-960.webp`}
              alt=""
            />
            <div>
              <p className="text-sm font-medium text-[#2548cf]">
                {searching ? "Top match" : "Next delivery"}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                {featured.item}
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                {featured.store} · {featured.due}
              </p>
            </div>
            <button
              onClick={() => {
                setOrigin(searching ? search : base);
                router.push(shipments + "/" + featured.id);
              }}
              className="cursor-pointer rounded-full bg-[#2548cf] px-6 py-3 text-sm font-semibold text-white"
            >
              Track shipment
            </button>
          </>
        ) : (
          <p>No matching deliveries</p>
        )}
      </section>
    </>
  );
}
export function Home() {
  return <Listing />;
}
export function Results() {
  return <Listing searching />;
}

const points = [
  [13, 69],
  [36, 48],
  [55, 39],
  [76, 31],
];
const events = [
  "Shipping label printed",
  "San Francisco sorting center",
  "Courier collected your parcel",
  "Delivered to the front desk",
];
export function Tracking({ order }: { order: Order }) {
  const { origin, committedRef, updates, setUpdates } = useParcel();
  const back = useDemoBack(origin);
  const x = useMotionValue(0);
  const [preview, showPreview] = useState(false);
  const reduce = useReducedMotion();
  const stage = updates[order.id] ?? order.stage;
  const panel = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const id = "PC-78" + order.id;
  const start = useRef<number | null>(null);
  const releasing = useRef(false);
  useLayoutEffect(() => {
    committedRef.current = false;
  }, [committedRef]);
  function release(cancel: boolean) {
    if (start.current === null || releasing.current) return;
    start.current = null;
    const width = panel.current?.clientWidth ?? 1;
    const accept = !cancel && x.get() > width * 0.36;
    releasing.current = true;
    const to = accept ? width : 0;
    animate(x, to, {
      type: "spring",
      stiffness: reduce ? 1400 : 385,
      damping: reduce ? 85 : 39,
      velocity: x.getVelocity(),
      onComplete: () => {
        if (accept) {
          committedRef.current = true;
          back();
        } else {
          releasing.current = false;
          showPreview(false);
        }
      },
    });
  }
  return (
    <div className="relative h-full overflow-hidden bg-white">
      {preview && (
        <div aria-hidden className="absolute inset-0 md:hidden">
          <Directory preview searching={origin === search} />
        </div>
      )}
      <motion.article
        ref={panel}
        data-container-enter-key={order.id}
        style={{ x }}
        className="scrollbar-hide relative h-full overflow-y-auto bg-white px-5 pb-safe md:px-[5vw]"
      >
        <div className="mx-auto max-w-[680px] pb-6">
          <header className="flex items-center justify-between gap-2 pb-3 md:pt-7">
            <DemoBackLink
              fallback={origin}
              className="flex items-center gap-2 py-3 text-sm text-[#2548cf]"
            >
              <ArrowLeft size={17} /> Orders
            </DemoBackLink>
            <button
              type="button"
              className="flex cursor-pointer items-center gap-2 py-3 font-mono text-xs text-[#596577]"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(id);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "Copied" : id}
              {copied ? <Check size={15} /> : <Copy size={15} />}
            </button>
          </header>
          <p className="text-sm font-medium text-[#2548cf]">
            {statuses[stage]}
          </p>
          <h1 className="mt-1 text-[27px] leading-tight font-semibold tracking-tight">
            {stage === 3 ? "Delivered" : order.due}
          </h1>
          <div className="relative my-4 h-[clamp(130px,22vh,300px)] overflow-hidden rounded-2xl bg-[url(/demo/rove/sf.webp)] bg-cover bg-center">
            <div
              style={{
                left: points[stage][0] + "%",
                top: points[stage][1] + "%",
              }}
              className="absolute grid size-10 -translate-1/2 place-items-center rounded-full bg-[#2548cf] text-white shadow-md ring-4 ring-white motion-safe:transition-[top,left] motion-safe:duration-500"
            >
              <Truck size={19} />
            </div>
            <MapPin
              fill="#14203c"
              stroke="white"
              className="absolute top-[14%] right-[11%]"
              size={28}
            />
          </div>
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <Image
              unoptimized
              alt=""
              width={54}
              height={54}
              src={`/demo/${order.art}-240.webp`}
              className="size-12 rounded-xl object-cover"
            />
            <div>
              <h2 className="text-[15px] font-semibold">{order.item}</h2>
              <p className="text-sm text-slate-500">{order.store}</p>
            </div>
          </div>
          <ol aria-live="polite" className="space-y-3 py-4">
            {events
              .slice(0, stage + 1)
              .reverse()
              .map((event, i) => (
                <li
                  key={event}
                  className={`flex items-center gap-3 text-sm ${i ? "text-slate-500" : "font-medium"}`}
                >
                  <PackageCheck size={17} />
                  {event}
                </li>
              ))}
          </ol>
          {order.stage < 3 && (
            <button
              type="button"
              className="min-h-11 cursor-pointer text-sm font-medium text-[#2548cf]"
              onClick={() =>
                setUpdates((current) => ({
                  ...current,
                  [order.id]: stage === 3 ? order.stage : stage + 1,
                }))
              }
            >
              {stage === 3
                ? "Reset delivery preview"
                : "Simulate tracking update"}
            </button>
          )}
        </div>
      </motion.article>
      <button
        aria-label="Drag to preview back or press to return"
        className="absolute top-1/4 bottom-1/4 left-0 z-10 flex w-6 touch-none items-center md:hidden"
        onClick={(e) => {
          if (!e.detail) back();
        }}
        onPointerDown={(e) => {
          if (releasing.current || !e.isPrimary || e.button !== 0) return;
          start.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (start.current === null || !e.isPrimary) return;
          const dx = e.clientX - start.current;
          if (dx > 2) showPreview(true);
          x.set(Math.min(panel.current?.clientWidth ?? 0, Math.max(0, dx)));
        }}
        onPointerUp={() => release(false)}
        onPointerCancel={() => release(true)}
      >
        <span className="ml-1 h-12 w-1 rounded-full bg-slate-300" />
      </button>
    </div>
  );
}
