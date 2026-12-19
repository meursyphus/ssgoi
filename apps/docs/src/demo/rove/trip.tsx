"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export const base = "/demo/rove";
export const destinations = [
  {
    name: "Ferry Building",
    address: "1 Ferry Building",
    street: "Steuart St",
    minutes: 8,
    baseFare: 1280,
    via: "158,179 147,108 267,88 268,96",
    x: 292,
    y: 73,
  },
  {
    name: "Dragon Gate",
    address: "Chinatown · Bush & Grant",
    street: "Grant Ave",
    minutes: 4,
    baseFare: 860,
    via: "87,190 81,155",
    x: 130,
    y: 147,
  },
  {
    name: "Embarcadero Station",
    address: "BART · 298 Market St",
    street: "Market St",
    minutes: 7,
    baseFare: 1140,
    via: "183,175 182,182",
    x: 252,
    y: 112,
  },
  {
    name: "Transamerica Pyramid",
    address: "600 Montgomery St",
    street: "Montgomery St",
    minutes: 6,
    baseFare: 1020,
    via: "183,175",
    x: 166,
    y: 69,
  },
  {
    name: "Portsmouth Square",
    address: "Chinatown · 733 Kearny St",
    street: "Kearny St",
    minutes: 5,
    baseFare: 990,
    via: "158,179",
    x: 142,
    y: 81,
  },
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
) {
  const minutes = 41 + tier.wait + destination.minutes;
  const arrival =
    (minutes >= 60 ? 10 : 9) + ":" + String(minutes % 60).padStart(2, "0");
  const price = "$" + ((destination.baseFare + tier.extra) / 100).toFixed(2);
  return { arrival, price };
}

const TripContext = createContext<{
  destination: Destination;
  chooseDestination: (place: Destination) => void;
  tier: number;
  chooseTier: (tier: number) => void;
} | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const [destination, chooseDestination] = useState(destinations[0]);
  const [tier, chooseTier] = useState(0);
  return (
    <TripContext.Provider
      value={{ destination, chooseDestination, tier, chooseTier }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  return useContext(TripContext)!;
}
