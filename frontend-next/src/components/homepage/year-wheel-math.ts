/*
 * The maths behind the year wheel. Angles are in degrees, 0 is straight up and clockwise is positive.
 * Year number i sits at i * step on the wheel, so turning the wheel by -i * step brings it to the top.
 */

/** Wraps a turn to the shortest way round, so a pointer crossing the top does not jump by 360. */
export function normalizeDelta(delta: number): number {
  const wrapped = ((((delta + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

/** Angle of a point around a centre. */
export function pointerAngle(x: number, y: number, centerX: number, centerY: number): number {
  return (Math.atan2(x - centerX, -(y - centerY)) * 180) / Math.PI;
}

/** The year number that is closest to the top for a given rotation. */
export function nearestIndex(rotation: number, step: number, count: number): number {
  if (count <= 0) return 0;
  return ((Math.round(-rotation / step) % count) + count) % count;
}

/** The rotation that puts year number `index` exactly at the top, picking the turn closest to `from`. */
export function rotationFor(index: number, step: number, from: number): number {
  const base = -index * step;
  return base + 360 * Math.round((from - base) / 360);
}

/** Slows a spin down to a stop: fast at first, gentle at the end. */
export const easeOutCubic = (progress: number): number => 1 - Math.pow(1 - progress, 3);
