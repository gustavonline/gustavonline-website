import { useEffect, useRef } from "react";

import { size, hi, codex as spot } from "./scene-layout.mjs";
import { animateBakery } from "./animateBakery";

type PetSet = { ground: number; frames: Int8Array[] };
type PetData = Record<string, PetSet>;

const CW = spot.w * hi;
const CH = spot.h * hi;
const INK = [
  [18, 18, 46],
  [35, 35, 95],
  [58, 91, 217],
  [85, 135, 251],
  [127, 163, 255],
  [143, 243, 240],
];
const BLINK = [0.2545, 0.3545, 0.4545, 0.5818, 0.7091, 1];
const STRIDE = 1.6;

let cachedPet: PetData | null = null;
let petPromise: Promise<PetData | null> | null = null;

function decodeRLE(str: string) {
  const cells = new Int8Array(CW * CH).fill(-1);
  let i = 0;
  let out = 0;
  while (i < str.length && out < cells.length) {
    const ch = str[i++];
    const v = ch === "_" ? -1 : ch.charCodeAt(0) - 97;
    let n = 0;
    while (
      i < str.length &&
      str.charCodeAt(i) >= 48 &&
      str.charCodeAt(i) <= 57
    ) {
      n = n * 10 + (str.charCodeAt(i++) - 48);
    }
    const count = n || 1;
    for (let k = 0; k < count && out < cells.length; k++) cells[out++] = v;
  }
  return cells;
}

export function loadCodexPet(): Promise<PetData | null> {
  if (cachedPet) return Promise.resolve(cachedPet);
  if (!petPromise) {
    petPromise = fetch("/assets/bakery/codex.json")
      .then(
        (r) =>
          r.json() as Promise<
            Record<string, { ground: number; frames: string[] }>
          >,
      )
      .then((raw: Record<string, { ground: number; frames: string[] }>) => {
        cachedPet = Object.fromEntries(
          Object.entries(raw).map(([name, d]) => [
            name,
            { ground: d.ground, frames: d.frames.map(decodeRLE) },
          ]),
        );
        return cachedPet;
      })
      .catch(() => null);
  }
  return petPromise;
}

function codexAt(t: number) {
  const idle = () => ({
    set: "idle",
    f: t === 0 ? 0 : BLINK.findIndex((end) => (t % 6.6) / 6.6 < end),
    dx: 0,
  });
  const c = t % 26;
  if (t === 0 || c < 7) return idle();
  if (c < 7 + STRIDE) {
    const u = (c - 7) / STRIDE;
    return {
      set: "right",
      f: Math.floor(u * 8) % 8,
      dx: Math.round(u * spot.walk * hi),
    };
  }
  if (c < 18) {
    return {
      set: "work",
      f: Math.floor((((c - 7 - STRIDE) % 1.64) / 1.64) * 6) % 6,
      dx: spot.walk * hi,
    };
  }
  if (c < 18 + STRIDE) {
    const u = (c - 18) / STRIDE;
    return {
      set: "left",
      f: Math.floor(u * 8) % 8,
      dx: Math.round((1 - u) * spot.walk * hi),
    };
  }
  return idle();
}

export function WalkInCounter({
  theme,
  prep = false,
}: {
  theme: "light" | "dark";
  prep?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ImageData === "undefined") return;

    const SW = size.w * hi;
    const canvases = Array.from(
      stage.querySelectorAll<HTMLCanvasElement>("canvas[data-crop]"),
    );
    const targets = canvases
      .map((canvas) => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        const [x, y, w, h] = (canvas.dataset.crop || "0,0,1,1")
          .split(",")
          .map(Number);
        return {
          canvas,
          ctx,
          x,
          y,
          w,
          h,
          image: new ImageData(w * hi, h * hi),
        };
      })
      .filter((t): t is NonNullable<typeof t> => t !== null);

    let pet: PetData | null = cachedPet;
    function stampCodex(d: Uint8ClampedArray, t: number, dark: boolean) {
      if (!pet) return;
      const at = codexAt(t);
      const { frames, ground } = pet[at.set];
      const cells = frames[at.f];
      const x0 = spot.x * hi + at.dx;
      const y0 = spot.y * hi - ground;

      for (let sy = 1; sy <= 3; sy++) {
        const k = sy === 1 ? 0.74 : sy === 2 ? 0.86 : 0.94;
        for (let tx = 8 + sy; tx < CW - 8 - sy; tx++) {
          const i = ((spot.y * hi + sy) * SW + x0 + tx) * 4;
          for (let c = 0; c < 3; c++) d[i + c] *= k;
        }
      }
      for (let ty = 0; ty < CH; ty++) {
        for (let tx = 0; tx < CW; tx++) {
          const k = cells[ty * CW + tx];
          if (k < 0) continue;
          let [r, g, b] = INK[k];
          if (dark && k !== 5) {
            r = r * 0.56 + 10;
            g = g * 0.49 + 7;
            b = b * 0.52 + 6;
          }
          const i = ((y0 + ty) * SW + x0 + tx) * 4;
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
        }
      }
    }

    const animation = animateBakery(
      canvases,
      theme,
      (pixels, time, visible) => {
        stampCodex(pixels, time, theme === "dark");
        for (const target of targets) {
          if (!visible.has(target.canvas)) continue;
          const out = target.image.data;
          const row = target.w * hi * 4;
          for (let j = 0; j < target.h * hi; j++) {
            const from = ((target.y * hi + j) * SW + target.x * hi) * 4;
            out.set(pixels.subarray(from, from + row), j * row);
          }
          target.ctx.putImageData(target.image, 0, 0);
        }
      },
    );

    if (!pet)
      void loadCodexPet().then((loaded) => {
        pet = loaded;
        animation.refresh();
      });
    return () => animation.stop();
  }, [theme, prep]);

  return (
    <figure
      className="storyboard"
      aria-label="Gustav reads a note at his desk, types it in and checks the plan his AI agent Loom prepares before approving it."
    >
      <div ref={stageRef} className="workbench" aria-hidden="true">
        <canvas
          key={theme}
          className="prep"
          data-crop="24,0,504,180"
          width={1008}
          height={360}
        />
      </div>
    </figure>
  );
}
