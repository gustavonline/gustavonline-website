import { hi, size } from "./scene-layout.mjs";

// One buffer travels back and forth. Never queue work behind an unfinished frame.
export function animateBakery(
  canvases: HTMLCanvasElement[],
  theme: "light" | "dark",
  display: (pixels: Uint8ClampedArray, seconds: number, visible: Set<Element>) => void,
) {
  const architect = canvases.some(canvas => canvas.classList.contains("prep"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set<Element>();
  const start = performance.now();
  let stopped = false;
  let busy = false;
  let dirty = false;
  let timer = 0;
  let worker: Worker | undefined;
  let pixels: Uint8ClampedArray<ArrayBuffer> | undefined;

  function refresh() {
    if (stopped) return;
    clearTimeout(timer);
    if (busy) {
      dirty = true;
      return;
    }
    if (!visible.size || document.hidden) return;
    const time = reduced.matches ? 0 : (performance.now() - start) / 1000;
    const slices = !Array.from(visible).some(canvas => canvas.classList.contains("room"));
    busy = true;
    dirty = false;

    function finish(frame: Uint8ClampedArray<ArrayBuffer>) {
      if (stopped) return;
      pixels = frame;
      busy = false;
      if (dirty) return refresh();
      if (!visible.size || document.hidden) return;
      display(frame, time, visible);
      if (!reduced.matches) timer = window.setTimeout(refresh, 100);
    }

    if (worker) {
      worker.onmessage = event => finish(event.data);
      worker.postMessage({ theme, architect, slices, t: time, pixels }, pixels ? [pixels.buffer] : []);
      pixels = undefined;
    } else {
      // Keep the illustration available when the browser disallows workers.
      void import("./scene.mjs").then(({ paintFine }) => {
        if (stopped) return;
        const frame = pixels ?? new Uint8ClampedArray(size.w * size.h * hi * hi * 4);
        paintFine(frame, { theme, architect, slices, t: time, noMelt: true });
        finish(frame);
      });
    }
  }

  try {
    worker = new Worker(new URL("./scene-worker.ts", import.meta.url), { type: "module" });
    worker.onerror = () => {
      worker?.terminate();
      worker = undefined;
      busy = false;
      refresh();
    };
  } catch {
    // The fallback above also handles browsers without Worker support.
  }

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    refresh();
  }, { rootMargin: "160px" });
  canvases.forEach(canvas => observer.observe(canvas));
  document.addEventListener("visibilitychange", refresh);
  reduced.addEventListener("change", refresh);

  return {
    refresh,
    stop() {
      stopped = true;
      clearTimeout(timer);
      worker?.terminate();
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", refresh);
    },
  };
}
