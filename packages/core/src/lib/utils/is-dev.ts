declare const process: { env: { NODE_ENV?: string } };

/**
 * Whether development-only diagnostics may run.
 *
 * Bundlers replace `process.env.NODE_ENV` statically, so a diagnostic behind
 * this check is dead code in a production build. Where nothing defines
 * `process` (a page that loads the modules without a bundler), reading it
 * throws and diagnostics stay off.
 */
export function isDev(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}
