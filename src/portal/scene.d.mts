export { hi, size, codex } from "./scene-layout.mjs";

export function paintFine(
  data: Uint8ClampedArray,
  opts?: {
    theme?: "light" | "dark";
    t?: number;
    slices?: boolean;
    architect?: boolean;
    cards?: boolean;
    noMelt?: boolean;
  },
): void;

export function prebuild(opts?: {
  theme?: "light" | "dark";
  slices?: boolean;
  architect?: boolean;
  cards?: boolean;
  noMelt?: boolean;
}): void;
