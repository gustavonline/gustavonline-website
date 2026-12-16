// Logical coordinates shared by the renderer and the display canvases.
export const TOP = 118, TOPF = TOP + 8;
export const LEFT = 36, BAY = 114, PIER = 24, POST = 4, RIGHT = LEFT + BAY * 4 + PIER;
export const bayX = (n) => LEFT + n * BAY + (n > 1 ? PIER : 0);
export const bayC = (n) => bayX(n) + BAY / 2;
export const size = { w: 552, h: 315 };
export const hi = 2;
export const codex = { x: bayC(1) - 22, y: TOPF - 2, w: 22, h: 24, walk: 14 };
