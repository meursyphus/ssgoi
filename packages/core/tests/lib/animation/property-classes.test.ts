import { describe, expect, it } from "vitest";
import { splitByPropertyClass } from "../../../src/lib/animation/property-classes";

describe("splitByPropertyClass", () => {
  it("returns keyframes of one class as they are", () => {
    const keyframes: Keyframe[] = [
      { transform: "translateX(0px)", opacity: 0 },
      { transform: "translateX(10px)", opacity: 1 },
    ];
    const lists = splitByPropertyClass(keyframes);
    expect(lists).toHaveLength(1);
    expect(lists[0]).toBe(keyframes);
  });

  it("keeps movement apart from what only the main thread can animate", () => {
    const lists = splitByPropertyClass([
      { transform: "scale(1)", opacity: 1, clipPath: "inset(0px)" },
      { transform: "scale(2)", opacity: 0.5, clipPath: "inset(10px)" },
    ]);
    expect(lists).toEqual([
      [
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(2)", opacity: 0.5 },
      ],
      [{ clipPath: "inset(0px)" }, { clipPath: "inset(10px)" }],
    ]);
  });

  it("puts the class every engine composites first", () => {
    const lists = splitByPropertyClass([
      { "--radius": "0", clipPath: "inset(0px)", translate: "0px" },
      { "--radius": "1", clipPath: "inset(4px)", translate: "8px" },
    ]);
    expect(lists.map((list) => Object.keys(list[0]!))).toEqual([
      ["translate"],
      ["--radius", "clipPath"],
    ]);
  });

  it("keeps what a transform is measured against with the transform", () => {
    const lists = splitByPropertyClass([
      {
        transform: "scale(1)",
        transformOrigin: "10px 20px",
        clipPath: "inset(0px)",
      },
      {
        transform: "scale(2)",
        transformOrigin: "10px 20px",
        clipPath: "inset(4px)",
      },
    ]);
    expect(lists.map((list) => Object.keys(list[0]!))).toEqual([
      ["transform", "transformOrigin"],
      ["clipPath"],
    ]);
  });

  it("gives a filter its own list, so one that moves pixels cannot hold transform back", () => {
    const lists = splitByPropertyClass([
      { transform: "none", filter: "blur(0px)" },
      { transform: "scale(0.9)", filter: "blur(8px)" },
    ]);
    expect(lists.map((list) => Object.keys(list[0]!))).toEqual([
      ["transform"],
      ["filter"],
    ]);
  });

  it("keeps both spellings of the backdrop filter together", () => {
    const lists = splitByPropertyClass([
      {
        opacity: 0,
        backdropFilter: "blur(0px)",
        WebkitBackdropFilter: "blur(0px)",
      },
      {
        opacity: 1,
        backdropFilter: "blur(9px)",
        WebkitBackdropFilter: "blur(9px)",
      },
    ]);
    expect(lists.map((list) => Object.keys(list[1]!))).toEqual([
      ["opacity"],
      ["backdropFilter", "WebkitBackdropFilter"],
    ]);
  });

  it("keeps one keyframe per frame in every list, with its controls", () => {
    const lists = splitByPropertyClass([
      {
        offset: 0,
        easing: "linear",
        transform: "none",
        clipPath: "inset(0px)",
      },
      // A frame that leaves one class out still holds its place in the list.
      { offset: 0.4, transform: "scale(1.1)" },
      { offset: 1, transform: "scale(2)", clipPath: "inset(8px)" },
    ]);
    expect(lists).toEqual([
      [
        { offset: 0, easing: "linear", transform: "none" },
        { offset: 0.4, transform: "scale(1.1)" },
        { offset: 1, transform: "scale(2)" },
      ],
      [
        { offset: 0, easing: "linear", clipPath: "inset(0px)" },
        { offset: 0.4 },
        { offset: 1, clipPath: "inset(8px)" },
      ],
    ]);
  });
});
