// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// SvelteKit 3 keeps `$app/stores` only as a stub that throws
// `app_stores_removed` on first use, so one import turns a route into a 500.
const root = fileURLToPath(new URL("../../..", import.meta.url));
const STORES_IMPORT =
  /\bfrom\s*["']\$app\/stores["']|\bimport\(\s*["']\$app\/stores["']/;

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(svelte|ts|js)$/.test(entry.name) ? [path] : [];
  });
}

it.each(["packages/svelte/src", "templates/sveltekit/src"])(
  "%s never imports $app/stores, which SvelteKit 3 removed",
  (directory) => {
    const files = sources(join(root, directory));
    expect(files.length).toBeGreaterThan(0);
    const offenders = files
      .filter((path) => STORES_IMPORT.test(readFileSync(path, "utf8")))
      .map((path) => relative(root, path));
    expect(offenders).toEqual([]);
  },
);
