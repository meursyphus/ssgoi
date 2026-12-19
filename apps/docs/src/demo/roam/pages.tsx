import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Footprints,
  Sunrise,
  Utensils,
  Train,
  CalendarDays,
  Compass,
} from "lucide-react";
import { Link } from "@/lib/link";
import { DemoBackLink } from "@/lib/components/demo-back-link";

const image = "bg-[url(/demo/roam/kyoto.jpg)] bg-cover bg-center";
export function Home() {
  return (
    <main className="h-full overflow-y-auto bg-[#f9f3e7] p-5 text-[#272925]">
      <header className="flex items-center justify-between pt-1 text-[#da4f22]">
        <b className="text-3xl tracking-[-.07em] italic">roam</b>
        <Compass />
      </header>
      <h1 className="mt-8 mb-5 font-serif text-4xl tracking-tight">My trips</h1>
      <Link
        href="/demo/roam/kyoto"
        className={
          image +
          " relative flex h-[53%] min-h-64 flex-col justify-between overflow-hidden rounded-[26px] p-5 text-white"
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10" />
        <div className="relative flex items-center justify-between">
          <span className="rounded-full bg-[#f9f3e7] px-3 py-1.5 text-xs font-medium text-black">
            Upcoming
          </span>
          <ArrowUpRight />
        </div>
        <div className="relative">
          <p className="text-xs tracking-widest uppercase">Japan</p>
          <p className="font-serif text-6xl tracking-[-.05em]">Kyoto</p>
          <p className="mt-2 flex items-center gap-2 text-sm">
            <CalendarDays size={16} /> Nov 12 – 16 &nbsp; · &nbsp; 5 days
          </p>
        </div>
      </Link>
      <section className="mt-5 flex items-center gap-4 rounded-2xl bg-[#f0e6d4] p-4">
        <Train className="text-[#da4f22]" />
        <div>
          <h2 className="font-semibold">Next departure</h2>
          <p className="text-sm">Tokyo → Kyoto &nbsp; · &nbsp; 07:12</p>
        </div>
      </section>
    </main>
  );
}
export function Detail() {
  return (
    <main className="h-full overflow-y-auto bg-[#f9f3e7] text-[#272925]">
      <div className={image + " h-[34%] min-h-40 p-5"}>
        <DemoBackLink
          aria-label="Back to trips"
          fallback="/demo/roam"
          className="grid size-10 place-items-center rounded-full bg-white"
        >
          <ArrowLeft size={19} />
        </DemoBackLink>
      </div>
      <section className="p-6">
        <h1 className="font-serif text-4xl tracking-tight">Kyoto, Japan</h1>
        <p className="mt-2 text-sm">
          Wednesday, Nov 12 &nbsp; / &nbsp; Day 1 of 5
        </p>
        <div className="mt-6 space-y-3">
          {[
            { icon: Train, text: "Arrive at Kyoto Station", time: "09:25" },
            { icon: Footprints, text: "Higashiyama walk", time: "10:00" },
            { icon: Utensils, text: "Lunch at Nishiki Market", time: "13:30" },
          ].map(({ icon: Icon, text, time }, i) => {
            const body = (
              <>
                <Icon size={22} />
                <div className="flex-1">
                  <p className="text-xs opacity-75">{time}</p>
                  <p className="font-medium">{text}</p>
                </div>
              </>
            );
            return i === 1 ? (
              <Link
                key={text}
                href="/demo/roam/kyoto/place"
                className="flex items-center gap-3 rounded-2xl bg-[#b4401c] p-4 text-white"
              >
                {body}
                <ArrowUpRight size={18} />
              </Link>
            ) : (
              <div
                key={text}
                className="flex items-center gap-3 rounded-2xl bg-white p-4"
              >
                {body}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
export function Place() {
  return (
    <article className={image + " flex h-full flex-col justify-between p-5"}>
      <DemoBackLink
        aria-label="Back to itinerary"
        fallback="/demo/roam/kyoto"
        className="grid size-10 place-items-center rounded-full bg-white text-black"
      >
        <ArrowLeft />
      </DemoBackLink>
      <section className="mb-safe rounded-3xl bg-[#f9f3e7] p-6 text-[#272925]">
        <span className="flex items-center gap-2 text-xs">
          <Sunrise size={17} /> 10:00 &nbsp; · &nbsp; 2.4 km on foot
        </span>
        <h1 className="my-4 font-serif text-4xl tracking-tight">Higashiyama</h1>
        <p className="text-sm leading-relaxed">
          Start at the hilltop temple and follow the stone lanes down to Yasaka
          Pagoda.
        </p>
        <p className="mt-5 flex items-center gap-2 text-sm font-medium">
          <MapPin size={17} /> Kiyomizu-dera
        </p>
      </section>
    </article>
  );
}
