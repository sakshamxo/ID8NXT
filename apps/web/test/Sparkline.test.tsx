// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Sparkline } from '../src/components/Sparkline.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('reserves space before measurement and keeps circular markers on resize', () => {
  let resize: (width: number, height: number) => void;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = (width, height) =>
          callback([{ contentRect: { width, height } } as ResizeObserverEntry], this);
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect;
    },
  );
  const { container, unmount } = render(
    <Sparkline
      label="Error rate"
      max={3}
      points={[
        { date: '2026-10-29', value: 1, weekend: false, flag: true },
        { date: '2026-10-30', value: 3, weekend: true, flag: true },
      ]}
    />,
  );
  expect(container.firstElementChild).toBeTruthy();
  expect(container.querySelector('svg')).toBeNull();
  for (const [width, height] of [
    [300, 40],
    [900, 32],
  ] as const) {
    act(() => resize(width, height));
    const svg = screen.getByRole('img', { name: 'Error rate' });
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${width} ${height}`);
    expect(svg.hasAttribute('preserveAspectRatio')).toBe(false);
    const markers = svg.querySelectorAll('circle.flagged');
    expect(markers).toHaveLength(2);
    for (const marker of markers) expect(marker.getAttribute('r')).toBe('2.5');
    expect(Number(markers[1]?.getAttribute('cx'))).toBeGreaterThan(width / 2);
    expect(Number(markers[1]?.getAttribute('cy'))).toBe(5);
    expect(svg.querySelector('path')?.getAttribute('vector-effect')).toBe('non-scaling-stroke');
    expect(svg.querySelector('path')?.getAttribute('stroke-width')).toBe('1.5');
    expect(svg.querySelector('rect')?.getAttribute('height')).toBe(String(height));
  }
  unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
