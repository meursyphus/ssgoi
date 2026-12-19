"use client";

import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import { base, destinations, useTrip } from "./trip";

export function RouteMap() {
  const { destination, chooseDestination, pickup, step, route } = useTrip();
  const pathname = usePathname();
  const directions = pathname === base + "/directions";
  const { x, y, routes } = destination;
  const points = (index: number) =>
    `${pickup.x},${pickup.y} ${routes[index].via} ${x},${y}`;
  const turn = routes[route].via.split(" ")[0].split(",").map(Number);
  const marker = [[pickup.x, pickup.y], turn, [x, y]][step];
  return (
    <div
      aria-label="San Francisco route map"
      role="group"
      className="absolute inset-0 bg-[#e8eae9] [container-type:size]"
    >
      <div className="absolute top-[clamp(48px-51cqw,23cqh-68.33cqw,36cqh-81.54cqw-50px)] aspect-[390/770] w-full bg-[url(/demo/rove/sf.webp)] bg-cover">
        <svg
          viewBox="0 -130 390 770"
          aria-hidden="true"
          className="absolute inset-0 size-full"
          strokeLinejoin="round"
          fill="none"
        >
          {directions && (
            <polyline
              points={points(1 - route)}
              stroke="#849cc4"
              strokeWidth="5"
            />
          )}
          <polyline points={points(route)} stroke="white" strokeWidth="7" />
          <polyline
            points={points(route)}
            stroke={directions ? "#165bc5" : "#131517"}
            strokeWidth="4"
          />
          {directions && (
            <circle
              cx={marker[0]}
              cy={marker[1]}
              r={15}
              fill="#1465eb"
              fillOpacity=".22"
              stroke="#1465eb"
              strokeWidth="1.25"
            />
          )}
          <circle
            cx={pickup.x}
            cy={pickup.y}
            r={7}
            fill="#0066ff"
            stroke="white"
            strokeWidth="2.5"
          />
          <rect
            x={x - 7}
            y={y - 7}
            width={14}
            height={14}
            fill="#141414"
            stroke="white"
            strokeWidth="2.5"
          />
          {pathname === base &&
            destinations.map((d) => (
              <line
                key={d.name}
                x1={d.x}
                y1={d.y}
                x2={d.x + d.offsetX}
                y2={d.y + d.offsetY}
                stroke="#657184"
                strokeWidth={1.5}
              />
            ))}
        </svg>
        {pathname === base ? (
          destinations.map((d) => (
            <button
              type="button"
              key={d.name}
              aria-pressed={d === destination}
              aria-label={"Set destination to " + d.name}
              onClick={() => chooseDestination(d)}
              className="group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full"
              style={{
                top: ((d.y + d.offsetY + 130) * 100) / 770 + "%",
                left: ((d.x + d.offsetX) * 100) / 390 + "%",
              }}
            >
              <span className="grid size-7 place-items-center rounded-full bg-white text-slate-700 shadow-md ring-1 ring-black/10 transition-colors group-aria-pressed:bg-black group-aria-pressed:text-white">
                <MapPin size={16} />
              </span>
            </button>
          ))
        ) : (
          <span
            style={{
              top: ((y + 130) * 100) / 770 + "%",
              left: (x * 100) / 390 + "%",
            }}
            className="absolute -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white shadow-md"
          >
            {destination.name}
          </span>
        )}
        <span
          className="pointer-events-none absolute -translate-x-1/2 translate-y-[13px] whitespace-nowrap rounded-lg bg-white px-3 py-2 text-xs font-semibold shadow-md"
          style={{
            left: (pickup.x * 100) / 390 + "%",
            top: ((pickup.y + 130) * 100) / 770 + "%",
          }}
        >
          {pickup.name}
        </span>
      </div>
      <div className="pointer-events-none absolute [@container(height<730px)]:hidden top-4 left-4 rounded-xl bg-black px-3 py-1.5 text-lg font-bold tracking-[-0.07em] text-white shadow-sm">
        Rove
      </div>
    </div>
  );
}
