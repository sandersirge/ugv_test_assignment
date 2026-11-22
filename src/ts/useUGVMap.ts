import type { Ref } from 'vue';
import { ref } from 'vue';
import L from 'leaflet';
import 'leaflet-rotatedmarker';

type RotatedMarker = L.Marker & { setRotationAngle: (angle: number) => void };
type LatLng = { lat: number; lng: number };

/** How long a press must last to place a waypoint. */
export const LONG_PRESS_MS = 1500;
/** Pointer travel (px) that turns a press into a drag and cancels the long-press. */
export const LONG_PRESS_TOLERANCE_PX = 8;
/** Distance of one arrow-key step. */
export const STEP_METERS = 5;
/** Degrees turned per arrow-key press. */
export const TURN_DEGREES = 3;

/** Selector for elements that should never start a long-press (buttons, panels, popups). */
const UI_SELECTOR = 'button, input, .ui, [data-ignore-longpress]';

/**
 * Time a drive to a waypoint takes: 0.4 s plus 3 ms per metre, at most 8 s, so a short hop is
 * quick and a long trip is visibly longer instead of every drive lasting the same time.
 */
export function driveDurationMs(distanceMeters: number): number {
  return Math.min(8000, Math.max(400, 400 + distanceMeters * 3));
}

/** Initial bearing in degrees (0 = north, clockwise) from one point to another. */
export function bearingDegrees(from: LatLng, to: LatLng): number {
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Point `meters` away from `from` along `headingDeg` (negative meters go backwards). */
export function offsetPosition(from: LatLng, meters: number, headingDeg: number): LatLng {
  const angle = (headingDeg * Math.PI) / 180;
  const latOffset = (meters / 111320) * Math.cos(angle);
  const lngOffset =
    (meters / ((40075000 * Math.cos((from.lat * Math.PI) / 180)) / 360)) * Math.sin(angle);
  return { lat: from.lat + latOffset, lng: from.lng + lngOffset };
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export interface UGVMap {
  heading: Ref<number>;
  isDriving: Ref<boolean>;
  initialize: (container: HTMLDivElement, initialPosition: LatLng) => void;
  destroy: () => void;
  getPosition: () => LatLng | null;
  moveUGV: (forward?: boolean) => void;
  turn: (degrees: number) => void;
  handleKeydown: (event: KeyboardEvent) => boolean;
  driveTo: (destination: LatLng) => number;
  addLongPressListener: (
    callback: (latlng: L.LatLng) => void,
    shouldHandle?: () => boolean,
  ) => void;
  removeLongPressListener: () => void;
  setWaypointMarker: (lat: number, lng: number) => void;
  clearWaypointMarker: () => void;
  addSavedWaypointMarker: (
    id: string,
    lat: number,
    lng: number,
    name: string,
    onClick?: () => void,
  ) => void;
  renameSavedWaypointMarker: (id: string, name: string) => void;
  removeSavedWaypointMarker: (id: string) => void;
  clearAllSavedWaypointMarkers: () => void;
}

export function useUGVMap(): UGVMap {
  let map: L.Map | null = null;
  let marker: RotatedMarker | null = null;
  let waypointMarker: L.Marker | null = null;
  const savedWaypointMarkers = new Map<string, L.Marker>();

  const heading = ref(0);
  const isDriving = ref(false);

  let waypointIcon: L.Icon | null = null;

  const initialize = (container: HTMLDivElement, initialPosition: LatLng) => {
    map = L.map(container, { keyboard: false }).setView(
      [initialPosition.lat, initialPosition.lng],
      15,
    );
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    waypointIcon = L.icon({
      iconUrl: new URL('../assets/waypoint.svg', import.meta.url).href,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      tooltipAnchor: [0, -36],
    });

    marker = L.marker([initialPosition.lat, initialPosition.lng], {
      rotationAngle: heading.value,
      rotationOrigin: 'center center',
      icon: L.icon({
        iconUrl: new URL('../assets/arrow.svg', import.meta.url).href,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      }),
      zIndexOffset: 1000,
    }) as RotatedMarker;
    marker.addTo(map).bindPopup('UGV Marker').openPopup();
    waypointMarker = null;
  };

  // ---- movement -------------------------------------------------------------------------

  let animationFrame: number | null = null;

  const cancelAnimation = () => {
    if (animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    isDriving.value = false;
  };

  /** Keeps the UGV on screen without locking the view: the map only follows near the edge. */
  const keepInView = (latlng: L.LatLngExpression) => {
    map?.panInside(latlng, { padding: [80, 80], animate: false });
  };

  const animateTo = (target: LatLng, durationMs: number) => {
    if (!marker || !map) return;
    cancelAnimation();
    const start = marker.getLatLng();
    const startTime = performance.now();
    isDriving.value = true;

    const frame = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const k = easeInOut(t);
      const pos = L.latLng(
        start.lat + (target.lat - start.lat) * k,
        start.lng + (target.lng - start.lng) * k,
      );
      marker!.setLatLng(pos);
      keepInView(pos);
      if (t < 1) {
        animationFrame = requestAnimationFrame(frame);
      } else {
        animationFrame = null;
        isDriving.value = false;
      }
    };
    animationFrame = requestAnimationFrame(frame);
  };

  const destroy = () => {
    cancelAnimation();
    removeLongPressListener();
    map?.remove();
    map = null;
    marker = null;
    savedWaypointMarkers.clear();
  };

  const getPosition = (): LatLng | null => {
    if (!marker) return null;
    const { lat, lng } = marker.getLatLng();
    return { lat, lng };
  };

  const moveUGV = (forward = true) => {
    if (!marker || !map) return;
    const target = offsetPosition(
      marker.getLatLng(),
      forward ? STEP_METERS : -STEP_METERS,
      heading.value,
    );
    animateTo(target, 160);
  };

  const turn = (degrees: number) => {
    heading.value = (((heading.value + degrees) % 360) + 360) % 360;
    marker?.setRotationAngle(heading.value);
  };

  /** Handles the arrow keys; returns true when the key was used. */
  const handleKeydown = (event: KeyboardEvent): boolean => {
    if (!map) return false;
    switch (event.key) {
      case 'ArrowUp':
        moveUGV(true);
        return true;
      case 'ArrowDown':
        moveUGV(false);
        return true;
      case 'ArrowLeft':
        turn(-TURN_DEGREES);
        return true;
      case 'ArrowRight':
        turn(TURN_DEGREES);
        return true;
      default:
        return false;
    }
  };

  /** Turns towards the destination and drives there; returns the drive's duration in ms. */
  const driveTo = (destination: LatLng): number => {
    if (!marker || !map) return 0;
    const current = marker.getLatLng();
    heading.value = bearingDegrees(current, destination);
    marker.setRotationAngle(heading.value);
    const duration = driveDurationMs(current.distanceTo([destination.lat, destination.lng]));
    animateTo(destination, duration);
    return duration;
  };

  // ---- long-press -------------------------------------------------------------------------

  let pressTimer: number | null = null;
  let pressStart: { x: number; y: number } | null = null;
  const detachers: Array<() => void> = [];

  const cancelPress = () => {
    if (pressTimer !== null) clearTimeout(pressTimer);
    pressTimer = null;
    pressStart = null;
  };

  const addLongPressListener = (
    callback: (latlng: L.LatLng) => void,
    shouldHandle: () => boolean = () => true,
  ) => {
    if (!map) return;
    removeLongPressListener();
    const leafletMap = map;
    const element = leafletMap.getContainer();

    const startPress = (clientX: number, clientY: number, target: EventTarget | null) => {
      cancelPress();
      if (!shouldHandle() || (target instanceof Element && target.closest(UI_SELECTOR))) return;
      pressStart = { x: clientX, y: clientY };
      pressTimer = window.setTimeout(() => {
        pressTimer = null;
        const start = pressStart;
        pressStart = null;
        if (!start || !shouldHandle()) return;
        // Positions inside the map container, so this works wherever the map sits on the page.
        const rect = element.getBoundingClientRect();
        const point = L.point(start.x - rect.left, start.y - rect.top);
        callback(leafletMap.containerPointToLatLng(point));
      }, LONG_PRESS_MS);
    };

    const movedTooFar = (clientX: number, clientY: number) =>
      pressStart !== null &&
      Math.hypot(clientX - pressStart.x, clientY - pressStart.y) > LONG_PRESS_TOLERANCE_PX;

    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (e: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      element.addEventListener(type, handler, options);
      detachers.push(() => element.removeEventListener(type, handler, options));
    };

    listen('mousedown', (e) => {
      if (e.button === 0) startPress(e.clientX, e.clientY, e.target);
    });
    listen('mousemove', (e) => {
      if (movedTooFar(e.clientX, e.clientY)) cancelPress();
    });
    listen('mouseup', cancelPress);
    listen('mouseleave', cancelPress);
    listen(
      'touchstart',
      (e) => {
        // A second finger means pinch-zoom, not a long-press.
        if (e.touches.length !== 1) return cancelPress();
        startPress(e.touches[0].clientX, e.touches[0].clientY, e.target);
      },
      { passive: true },
    );
    listen(
      'touchmove',
      (e) => {
        const touch = e.touches[0];
        if (e.touches.length !== 1 || (touch && movedTooFar(touch.clientX, touch.clientY))) {
          cancelPress();
        }
      },
      { passive: true },
    );
    listen('touchend', cancelPress);
    listen('touchcancel', cancelPress);
    // A long touch would otherwise open the browser's context menu over the map.
    listen('contextmenu', (e) => {
      if (!(e.target instanceof Element && e.target.closest(UI_SELECTOR))) e.preventDefault();
    });

    leafletMap.on('dragstart zoomstart', cancelPress);
    detachers.push(() => leafletMap.off('dragstart zoomstart', cancelPress));
  };

  function removeLongPressListener() {
    cancelPress();
    while (detachers.length) detachers.pop()!();
  }

  // ---- waypoint markers ---------------------------------------------------------------------

  const setWaypointMarker = (lat: number, lng: number) => {
    if (!map || !waypointIcon) return;
    if (!waypointMarker) {
      waypointMarker = L.marker([lat, lng], { icon: waypointIcon, opacity: 0.7 }).addTo(map);
    } else {
      waypointMarker.setLatLng([lat, lng]);
    }
  };

  const clearWaypointMarker = () => {
    if (waypointMarker) {
      map?.removeLayer(waypointMarker);
      waypointMarker = null;
    }
  };

  const addSavedWaypointMarker = (
    id: string,
    lat: number,
    lng: number,
    name: string,
    onClick?: () => void,
  ) => {
    if (!map || !waypointIcon) return;
    const existing = savedWaypointMarkers.get(id);
    if (existing) {
      existing.setLatLng([lat, lng]).setTooltipContent(name);
      return;
    }
    const m = L.marker([lat, lng], { icon: waypointIcon, title: name }).addTo(map);
    m.bindTooltip(name, { direction: 'top' });
    if (onClick) m.on('click', onClick);
    savedWaypointMarkers.set(id, m);
  };

  const renameSavedWaypointMarker = (id: string, name: string) => {
    const m = savedWaypointMarkers.get(id);
    if (!m) return;
    m.setTooltipContent(name);
    m.getElement()?.setAttribute('title', name);
  };

  const removeSavedWaypointMarker = (id: string) => {
    const m = savedWaypointMarkers.get(id);
    if (m) {
      map?.removeLayer(m);
      savedWaypointMarkers.delete(id);
    }
  };

  const clearAllSavedWaypointMarkers = () => {
    savedWaypointMarkers.forEach((m) => map?.removeLayer(m));
    savedWaypointMarkers.clear();
  };

  return {
    heading,
    isDriving,
    initialize,
    destroy,
    getPosition,
    moveUGV,
    turn,
    handleKeydown,
    driveTo,
    addLongPressListener,
    removeLongPressListener,
    setWaypointMarker,
    clearWaypointMarker,
    addSavedWaypointMarker,
    renameSavedWaypointMarker,
    removeSavedWaypointMarker,
    clearAllSavedWaypointMarkers,
  };
}
