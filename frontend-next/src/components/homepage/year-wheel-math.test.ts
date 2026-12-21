import { describe, expect, it } from 'vitest';
import { easeOutCubic, nearestIndex, normalizeDelta, pointerAngle, rotationFor } from './year-wheel-math';

describe('normalizeDelta', () => {
  it('keeps small turns and takes the short way round', () => {
    expect(normalizeDelta(10)).toBe(10);
    expect(normalizeDelta(-10)).toBe(-10);
    expect(normalizeDelta(350)).toBe(-10);
    expect(normalizeDelta(-350)).toBe(10);
    expect(normalizeDelta(180)).toBe(180);
    expect(normalizeDelta(-180)).toBe(180);
  });
});

describe('pointerAngle', () => {
  it('measures clockwise from straight up', () => {
    expect(pointerAngle(100, 0, 100, 100)).toBeCloseTo(0);
    expect(pointerAngle(200, 100, 100, 100)).toBeCloseTo(90);
    expect(pointerAngle(100, 200, 100, 100)).toBeCloseTo(180);
    expect(pointerAngle(0, 100, 100, 100)).toBeCloseTo(-90);
  });
});

describe('nearestIndex', () => {
  it('finds the year closest to the top', () => {
    // four years, 90 degrees apart
    expect(nearestIndex(0, 90, 4)).toBe(0);
    expect(nearestIndex(-90, 90, 4)).toBe(1);
    expect(nearestIndex(-100, 90, 4)).toBe(1);
    expect(nearestIndex(-135.1, 90, 4)).toBe(2);
    expect(nearestIndex(-360, 90, 4)).toBe(0);
  });

  it('wraps in both directions', () => {
    expect(nearestIndex(90, 90, 4)).toBe(3);
    expect(nearestIndex(-450, 90, 4)).toBe(1);
    expect(nearestIndex(-720.0, 90, 4)).toBe(0);
  });

  it('copes with one year and with none', () => {
    expect(nearestIndex(123, 360, 1)).toBe(0);
    expect(nearestIndex(5, 360, 0)).toBe(0);
  });
});

describe('rotationFor', () => {
  it('puts a year at the top by the shortest turn from where the wheel is', () => {
    expect(rotationFor(1, 90, 0)).toBe(-90);
    expect(rotationFor(0, 90, -350)).toBe(-360);
    expect(rotationFor(3, 90, 0)).toBe(90); // the short way is a quarter turn the other direction
    expect(rotationFor(2, 90, -170)).toBe(-180);
  });

  it('lands on a multiple of the step that maps back to the same year', () => {
    for (let index = 0; index < 5; index++) {
      const target = rotationFor(index, 72, 1234);
      expect(nearestIndex(target, 72, 5)).toBe(index);
    }
  });
});

describe('easeOutCubic', () => {
  it('starts at 0, ends at 1 and slows down', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5) - easeOutCubic(0.4)).toBeGreaterThan(easeOutCubic(1) - easeOutCubic(0.9));
  });
});
