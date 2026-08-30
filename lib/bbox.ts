import type { BBox } from "./schemas";
import { clamp } from "./utils";

const GRID_MAX = 1000;
const MIN_SIZE = 20;

export function sanitizeBbox(raw: BBox): BBox {
  let [x0, y0, x1, y1] = raw.map((v) => clamp(v, 0, GRID_MAX)) as [number, number, number, number];
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (y1 < y0) [y0, y1] = [y1, y0];

  if (x1 - x0 < MIN_SIZE) {
    const mid = (x0 + x1) / 2;
    x0 = clamp(mid - MIN_SIZE / 2, 0, GRID_MAX - MIN_SIZE);
    x1 = x0 + MIN_SIZE;
  }
  if (y1 - y0 < MIN_SIZE) {
    const mid = (y0 + y1) / 2;
    y0 = clamp(mid - MIN_SIZE / 2, 0, GRID_MAX - MIN_SIZE);
    y1 = y0 + MIN_SIZE;
  }

  return [x0, y0, x1, y1];
}
