// Each saved home belongs to one private list. The demo stores changes only
// for this browser session. Nothing is written until the user picks a list.
const lists = [
  { key: "saved", title: "Summer in Korea", ids: ["l-002"] },
  { key: "weekends", title: "Weekend escapes", ids: ["l-006"] },
  { key: "dream-stays", title: "Dream stays", ids: [] as string[] },
];

export const data = {
  lists,
  savedIds: () => lists.flatMap((list) => list.ids),
  toggle(id: string, key = "saved") {
    const current = lists.find((list) => list.ids.includes(id));
    const list = current ?? lists.find((item) => item.key === key);
    if (!list) throw new Error("Unknown wishlist");
    if (current) list.ids.splice(list.ids.indexOf(id), 1);
    else list.ids.unshift(id);
    return {
      saved: !current,
      message: current
        ? `Removed from ${list.title}`
        : `Saved to ${list.title}`,
    };
  },
};
