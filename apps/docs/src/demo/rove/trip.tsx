"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export const base = "/demo/rove";
// The map uses the DataSF basemap's 390 × 770 projection. Offset close pins
// so the touch targets remain distinct even on narrow phones.
export const destinations = [
  {
    name: "Ferry Building",
    address: "1 Ferry Building",
    street: "Steuart St",
    minutes: 8,
    baseFare: 1280,
    x: 292,
    y: 73,
    offsetX: 0,
    offsetY: -8,
    routes: [
      { name: "Kearny St", via: "158,179 147,108 267,88 268,96" },
      { name: "Market St", via: "183,175 182,182 268,96" },
    ],
  },
  {
    name: "Dragon Gate",
    address: "Chinatown · Bush & Grant",
    street: "Grant Ave",
    minutes: 4,
    baseFare: 860,
    x: 130,
    y: 147,
    offsetX: 16,
    offsetY: 4,
    routes: [
      { name: "Powell St", via: "87,190 81,155" },
      { name: "Grant Ave", via: "135,182" },
    ],
  },
  {
    name: "Embarcadero Station",
    address: "BART · 298 Market St",
    street: "Market St",
    minutes: 7,
    baseFare: 1140,
    x: 252,
    y: 112,
    offsetX: -5,
    offsetY: 14,
    routes: [
      { name: "Market St", via: "183,175 182,182" },
      { name: "Kearny St", via: "158,179 150,126 214,116 217,144" },
    ],
  },
  {
    name: "Transamerica Pyramid",
    address: "600 Montgomery St",
    street: "Montgomery St",
    minutes: 6,
    baseFare: 1020,
    x: 166,
    y: 69,
    offsetX: 25,
    offsetY: -5,
    routes: [
      { name: "Montgomery St", via: "183,175" },
      { name: "Kearny St", via: "158,179 141,73" },
    ],
  },
  {
    name: "Portsmouth Square",
    address: "Chinatown · 733 Kearny St",
    street: "Kearny St",
    minutes: 5,
    baseFare: 990,
    x: 142,
    y: 81,
    offsetX: -35,
    offsetY: -5,
    routes: [
      { name: "Kearny St", via: "158,179" },
      { name: "Grant Ave", via: "135,182 119,84" },
    ],
  },
];

export const pickups = [
  { name: "Union Square", street: "Post St", x: 99, y: 188 },
  { name: "West entrance", street: "Powell & Post", x: 87, y: 190 },
  { name: "East entrance", street: "Stockton & Post", x: 111, y: 186 },
  { name: "Northwest corner", street: "Powell & Sutter", x: 84, y: 172 },
  { name: "Northeast corner", street: "Stockton & Sutter", x: 108, y: 168 },
];

export const tiers = [
  { name: "Standard", seats: 4, wait: 3, extra: 0 },
  { name: "Black", seats: 4, wait: 5, extra: 960 },
  { name: "XL", seats: 6, wait: 7, extra: 640 },
];
type Destination = (typeof destinations)[number];
export function fareFor(
  destination: Destination,
  tier: (typeof tiers)[number],
  rideMinutes: number,
) {
  const minutes = 41 + tier.wait + rideMinutes;
  const arrival =
    (minutes >= 60 ? 10 : 9) + ":" + String(minutes % 60).padStart(2, "0");
  const price = "$" + ((destination.baseFare + tier.extra) / 100).toFixed(2);
  return { arrival, price };
}

function useTripState() {
  const [destination, setDestination] = useState(destinations[0]);
  const [tier, chooseTier] = useState(0);
  const [pickup, choosePickup] = useState(pickups[0]);
  const [route, setRoute] = useState(0);
  const [step, showStep] = useState(0);
  function chooseRoute(index: number) {
    setRoute(index);
    showStep(0);
  }
  function chooseDestination(place: Destination) {
    setDestination(place);
    chooseRoute(0);
  }
  const minutes = destination.minutes + 2 * route;
  return {
    destination,
    chooseDestination,
    tier,
    chooseTier,
    pickup,
    choosePickup,
    route,
    chooseRoute,
    step,
    showStep,
    minutes,
  };
}
const TripContext = createContext<ReturnType<typeof useTripState> | null>(null);
export function TripProvider({ children }: { children: ReactNode }) {
  const value = useTripState();
  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}
export function useTrip() {
  return useContext(TripContext)!;
}
