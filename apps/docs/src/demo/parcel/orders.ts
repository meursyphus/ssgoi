export const base = "/demo/parcel";
export const search = base + "/search";
export const shipments = base + "/shipment";
export const orders = [
  {
    id: "1042",
    store: "Prism",
    item: "Relay 01 speaker",
    art: "prism/relay",
    due: "Today, 4–6 PM",
    stage: 2,
  },
  {
    id: "1039",
    store: "Luma Lighting",
    item: "Sola table lamp",
    art: "luma/day",
    due: "Tomorrow",
    stage: 1,
  },
  {
    id: "1037",
    store: "Loom",
    item: "Knot lounge chair",
    art: "loom/knot",
    due: "Friday",
    stage: 0,
  },
  {
    id: "1036",
    store: "Tone Works",
    item: "Phase–16",
    art: "tone/synth",
    due: "Monday",
    stage: 0,
  },
  {
    id: "1032",
    store: "Orbit",
    item: "Alpine 01",
    art: "orbit/frame",
    due: "Dec 14",
    stage: 3,
  },
  {
    id: "1029",
    store: "Pleat",
    item: "Issue 08",
    art: "pleat/cover",
    due: "Dec 12",
    stage: 3,
  },
  {
    id: "1024",
    store: "Maré",
    item: "Eau de parfum",
    art: "mare/bottle",
    due: "Dec 10",
    stage: 3,
  },
  {
    id: "1023",
    store: "Studio Loom",
    item: "Velvet samples",
    art: "loom/velvet",
    due: "Dec 8",
    stage: 3,
  },
];
export type Order = (typeof orders)[number];
export const statuses = [
  "Label created",
  "In transit",
  "Out for delivery",
  "Delivered",
];

export function findOrders(query: string, updates: Record<string, number>) {
  const term = query.trim().toLowerCase();
  return orders.filter((o) =>
    [o.item, o.store, o.id, statuses[updates[o.id] ?? o.stage]]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
}
