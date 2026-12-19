export const base = "/demo/daymark";
export function dateKey(d: Date) {
  return [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function parseDay(day: string) {
  return new Date(day + "T12:00:00");
}
export function formatDay(day: string) {
  return parseDay(day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
export const themes = {
  Studio: { bg: "#edf0ff", accent: "#304ed2" },
  Personal: { bg: "#fff0e6", accent: "#b94712" },
  Wellness: { bg: "#e6f6ef", accent: "#09795e" },
};
export type Appointment = {
  id: string;
  title: string;
  day: string;
  start: string;
  end: string;
  location: string;
  notes: string;
  category: keyof typeof themes;
};
export function sampleEvents(today: string): Appointment[] {
  const day = (delta: number) => {
    const d = parseDay(today);
    d.setDate(d.getDate() + delta);
    return dateKey(d);
  };
  return [
    {
      id: "review",
      day: today,
      title: "Design review",
      start: "09:30",
      end: "10:30",
      location: "Studio A · 3rd floor",
      notes:
        "Walk through the new library and agree on the cover treatment for the spring issue.",
      category: "Studio",
    },
    {
      id: "lunch",
      day: today,
      title: "Lunch with Mina",
      start: "12:15",
      end: "13:15",
      location: "Café de Flore",
      notes: "Table for two by the window.",
      category: "Personal",
    },
    {
      id: "run",
      day: today,
      title: "Evening run",
      start: "18:00",
      end: "18:45",
      location: "Riverside trail",
      notes: "Easy pace along the river.",
      category: "Wellness",
    },
    ...[-11, -8, -6, -4, -2, 1, 3, 5, 8, 9, 12, 17, 23, 31, 34].map(
      (offset, i) => ({
        id: "slot" + i,
        day: day(offset),
        title: [
          "Editorial sync",
          "Morning swim",
          "Dinner with Leo",
          "Type study",
        ][i % 4],
        start: ["11:00", "08:00", "19:30", "14:00"][i % 4],
        end: ["11:30", "09:00", "21:00", "15:00"][i % 4],
        category: (["Studio", "Wellness", "Personal", "Studio"] as const)[
          i % 4
        ],
        location: ["Studio B", "City pool", "Bistro Nord", "Studio A"][i % 4],
        notes: "",
      }),
    ),
  ];
}
