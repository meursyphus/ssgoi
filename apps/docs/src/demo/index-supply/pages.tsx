"use client";

import Image from "next/image";
import { useContext, type KeyboardEvent } from "react";
import { ProjectContext } from "./layout";
import { projects } from "./archive";

function useSelection() {
  const { active, select } = useContext(ProjectContext)!;
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = event.currentTarget.querySelectorAll("button");
    const columns = getComputedStyle(
      event.currentTarget,
    ).gridTemplateColumns.split(" ").length;
    const move: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowDown: columns,
      ArrowUp: -columns,
      Home: -active,
      End: buttons.length - 1 - active,
    };
    if (!(event.key in move)) return;
    event.preventDefault();
    const next = (active + move[event.key] + buttons.length) % buttons.length;
    select(next);
    buttons[next].focus({ preventScroll: true });
  }
  return { active, select, onKeyDown };
}

export function ProjectList() {
  const { active, select, onKeyDown } = useSelection();
  const project = projects[active];
  return (
    <div className="grid h-full grid-rows-[40%_1fr] gap-4 md:grid-cols-[48%_1fr] md:grid-rows-1 md:gap-[4vw]">
      <div className="relative z-10">
        <Image
          key={project.path}
          alt={project.name}
          data-hero-exit-key={project.path}
          src={`/demo/${project.cover}.webp`}
          unoptimized
          priority
          fill
          className="object-cover"
          style={{ objectPosition: project.focus }}
        />
      </div>
      <div
        role="group"
        aria-label="Choose a project"
        onKeyDown={onKeyDown}
        className="grid grid-cols-1 grid-rows-6 divide-y divide-black/20"
      >
        {projects.map((item, i) => (
          <button
            key={item.path}
            type="button"
            aria-pressed={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => select(i)}
            className="group flex min-h-0 cursor-pointer items-center gap-3 text-left hover:text-[#2449ff] aria-pressed:text-[#2449ff] sm:gap-5"
          >
            <span className="font-mono text-[11px]">0{i + 1}</span>
            <span className="flex-1 whitespace-nowrap text-[clamp(18px,min(3.25vw,5.2vh),60px)] leading-none font-medium tracking-[-.065em] transition-transform group-hover:translate-x-1">
              {item.name}
            </span>
            <span className="hidden text-[clamp(12px,1vw,18px)] tracking-tight lg:inline">
              {item.type}
            </span>
            <span className="w-9 text-right font-mono text-[11px]">
              {active === i ? (
                <span
                  aria-hidden
                  className="inline-block size-3 rounded-full bg-current"
                />
              ) : (
                item.year
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProjectGrid() {
  const { active, select, onKeyDown } = useSelection();
  return (
    <div
      aria-label="Choose a project"
      role="group"
      onKeyDown={onKeyDown}
      className="grid h-full grid-cols-2 grid-rows-3 gap-4 md:grid-cols-3 md:grid-rows-2 md:gap-x-[2vw] md:gap-y-[3vh]"
    >
      {projects.map((item, i) => (
        <button
          key={item.path}
          type="button"
          aria-pressed={active === i}
          tabIndex={active === i ? 0 : -1}
          onClick={() => select(i)}
          className="relative flex min-h-0 cursor-pointer flex-col gap-2 text-left hover:text-[#2449ff] aria-pressed:z-10 aria-pressed:text-[#2449ff]"
        >
          <span className="relative w-full flex-1">
            {/* Only the selected thumbnail travels. The other five fade with their labels.
                It keeps the list's full-size file, so the hero shows one image
                at both ends; the rest load a 960px copy. */}
            <Image
              alt=""
              data-hero-enter-key={i === active ? item.path : undefined}
              src={`/demo/${item.cover}${i === active ? "" : "-960"}.webp`}
              unoptimized
              priority
              fill
              className="object-cover"
              style={{ objectPosition: item.focus }}
            />
          </span>
          <span className="flex w-full items-center gap-2 text-sm font-medium tracking-tight">
            <span className="font-mono text-[11px]">0{i + 1}</span>
            {item.name}
            {active === i && (
              <span
                aria-hidden
                className="ml-auto size-2.5 rounded-full bg-current"
              />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
