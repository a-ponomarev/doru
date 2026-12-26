import { afterEach, describe, expect, it, vi } from 'vitest';
import { wheelDelta } from '../src/geometry';

const pixels = (deltaY: number, ctrlKey: boolean) => ({ deltaY, deltaMode: 0, ctrlKey });

describe('wheelDelta', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('amplifies small macOS pinch deltas', () => {
    vi.stubGlobal('navigator', { userAgent: 'Macintosh; Intel Mac OS X' });
    expect(wheelDelta(pixels(-4, true))).toBeCloseTo(0.08);
  });

  it('caps a ctrl+mouse-wheel notch in both directions', () => {
    vi.stubGlobal('navigator', { userAgent: 'Macintosh; Intel Mac OS X' });
    expect(wheelDelta(pixels(-100, true))).toBe(0.25);
    expect(wheelDelta(pixels(100, true))).toBe(-0.25);
  });

  it('leaves an ordinary modifier+wheel notch uncapped', () => {
    vi.stubGlobal('navigator', { userAgent: 'Windows NT 10.0' });
    expect(wheelDelta(pixels(-100, true))).toBeCloseTo(0.2);
  });
});
