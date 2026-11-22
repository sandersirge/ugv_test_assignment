import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  useUGVMap,
  driveDurationMs,
  bearingDegrees,
  offsetPosition,
  LONG_PRESS_MS,
  type UGVMap,
} from '../ts/useUGVMap';

const TALLINN = { lat: 59.437, lng: 24.7536 };

describe('map helpers', () => {
  it('drive time grows with distance within 0.4-8 s', () => {
    expect(driveDurationMs(0)).toBe(400);
    expect(driveDurationMs(100)).toBe(700);
    expect(driveDurationMs(1000)).toBe(3400);
    expect(driveDurationMs(50_000)).toBe(8000);
  });

  it('bearing points north, east, south and west', () => {
    expect(bearingDegrees(TALLINN, { lat: 59.5, lng: 24.7536 })).toBeCloseTo(0, 5);
    expect(bearingDegrees(TALLINN, { lat: 59.437, lng: 24.8 })).toBeCloseTo(90, 0);
    expect(bearingDegrees(TALLINN, { lat: 59.4, lng: 24.7536 })).toBeCloseTo(180, 5);
    expect(bearingDegrees(TALLINN, { lat: 59.437, lng: 24.7 })).toBeCloseTo(270, 0);
  });

  it('offsets a position by metres along a heading', () => {
    const north = offsetPosition(TALLINN, 5, 0);
    expect((north.lat - TALLINN.lat) * 111320).toBeCloseTo(5, 5);
    expect(north.lng).toBeCloseTo(TALLINN.lng, 10);
    const back = offsetPosition(TALLINN, -5, 90);
    expect(back.lng).toBeLessThan(TALLINN.lng);
  });
});

describe('useUGVMap', () => {
  let container: HTMLDivElement;
  let ugv: UGVMap;
  let pressed: Array<{ lat: number; lng: number }>;

  const fire = (type: string, init: MouseEventInit = {}, target: Element = container) =>
    target.dispatchEvent(
      new MouseEvent(type, { bubbles: true, clientX: 50, clientY: 50, ...init }),
    );

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    container.style.width = '400px';
    container.style.height = '400px';
    document.body.appendChild(container);
    ugv = useUGVMap();
    ugv.initialize(container, TALLINN);
    pressed = [];
    ugv.addLongPressListener((latlng) => pressed.push(latlng));
  });

  afterEach(() => {
    ugv.destroy();
    container.remove();
    vi.useRealTimers();
  });

  describe('long-press', () => {
    it('places a waypoint after holding still', () => {
      fire('mousedown');
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(1);
    });

    it('is cancelled by releasing early', () => {
      fire('mousedown');
      vi.advanceTimersByTime(LONG_PRESS_MS - 100);
      fire('mouseup');
      vi.advanceTimersByTime(500);
      expect(pressed).toHaveLength(0);
    });

    it('is cancelled by dragging the map', () => {
      fire('mousedown');
      fire('mousemove', { clientX: 80, clientY: 50 });
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(0);
    });

    it('tolerates a small wobble', () => {
      fire('mousedown');
      fire('mousemove', { clientX: 53, clientY: 52 });
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(1);
    });

    it('is cancelled when the pointer leaves the map', () => {
      fire('mousedown');
      fire('mouseleave');
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(0);
    });

    it('ignores presses on buttons and panels', () => {
      const button = document.createElement('button');
      container.appendChild(button);
      fire('mousedown', {}, button);
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(0);
    });

    it('ignores two-finger touches (pinch zoom)', () => {
      const touch = (x: number) => ({ clientX: x, clientY: 50 }) as Touch;
      const event = new Event('touchstart', { bubbles: true }) as TouchEvent;
      Object.defineProperty(event, 'touches', { value: [touch(50), touch(120)] });
      container.dispatchEvent(event);
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(0);
    });

    it('stops listening after removal', () => {
      ugv.removeLongPressListener();
      fire('mousedown');
      vi.advanceTimersByTime(LONG_PRESS_MS);
      expect(pressed).toHaveLength(0);
    });
  });

  describe('steering', () => {
    it('turns left and right, wrapping around 0/360', () => {
      ugv.turn(-3);
      expect(ugv.heading.value).toBe(357);
      ugv.turn(6);
      expect(ugv.heading.value).toBe(3);
    });

    it('uses only the arrow keys', () => {
      expect(ugv.handleKeydown(new KeyboardEvent('keydown', { key: 'ArrowRight' }))).toBe(true);
      expect(ugv.heading.value).toBe(3);
      expect(ugv.handleKeydown(new KeyboardEvent('keydown', { key: 'a' }))).toBe(false);
    });

    it('faces the destination and takes longer for longer drives', () => {
      const near = ugv.driveTo({ lat: TALLINN.lat + 0.0005, lng: TALLINN.lng });
      expect(ugv.heading.value).toBeCloseTo(0, 3);
      expect(ugv.isDriving.value).toBe(true);
      const far = ugv.driveTo({ lat: TALLINN.lat, lng: TALLINN.lng + 0.05 });
      expect(ugv.heading.value).toBeCloseTo(90, 0);
      expect(far).toBeGreaterThan(near);
    });
  });

  describe('saved waypoint markers', () => {
    const markers = () => container.querySelectorAll('.leaflet-marker-icon').length;

    it('keeps one marker per id even when names repeat', () => {
      const ugvOnly = markers();
      ugv.addSavedWaypointMarker('a', 59.44, 24.75, 'Waypoint 1');
      ugv.addSavedWaypointMarker('b', 59.45, 24.76, 'Waypoint 1');
      expect(markers()).toBe(ugvOnly + 2);
    });

    it('removes the right marker after a rename', () => {
      const ugvOnly = markers();
      ugv.addSavedWaypointMarker('a', 59.44, 24.75, 'Waypoint 1');
      ugv.renameSavedWaypointMarker('a', 'Depot');
      ugv.removeSavedWaypointMarker('a');
      expect(markers()).toBe(ugvOnly);
    });

    it('clears all saved markers but not the UGV', () => {
      const ugvOnly = markers();
      ugv.addSavedWaypointMarker('a', 59.44, 24.75, 'A');
      ugv.addSavedWaypointMarker('b', 59.45, 24.76, 'B');
      ugv.clearAllSavedWaypointMarkers();
      expect(markers()).toBe(ugvOnly);
    });
  });
});
