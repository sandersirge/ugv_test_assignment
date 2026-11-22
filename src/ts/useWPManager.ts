import { ref } from 'vue';

export interface Waypoint {
  /** Stable identity; names can repeat and change, so markers and the list key on this. */
  id: string;
  lat: number;
  lng: number;
  name: string;
}

export const STORAGE_KEY = 'ugv_saved_waypoints';
export const MAX_NAME_LENGTH = 40;

const AUTO_NAME = /^Waypoint (\d+)$/;

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Keeps only entries with real coordinates; older saves without an id get one. */
export function sanitizeWaypoints(data: unknown): Waypoint[] {
  if (!Array.isArray(data)) return [];
  const result: Waypoint[] = [];
  const seenIds = new Set<string>();
  for (const item of data) {
    if (typeof item !== 'object' || item === null) continue;
    const { lat, lng, name, id } = item as Record<string, unknown>;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90) continue;
    let safeId = typeof id === 'string' && id !== '' ? id : newId();
    if (seenIds.has(safeId)) safeId = newId();
    seenIds.add(safeId);
    const safeName = typeof name === 'string' && name.trim() !== '' ? name.trim() : 'Waypoint';
    result.push({ id: safeId, lat, lng, name: safeName.slice(0, MAX_NAME_LENGTH) });
  }
  return result;
}

/** Next free "Waypoint N" number, so a reload does not reuse a saved waypoint's name. */
export function nextWaypointNumber(waypoints: Waypoint[]): number {
  let highest = 0;
  for (const wp of waypoints) {
    const match = AUTO_NAME.exec(wp.name);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return highest + 1;
}

export function useWaypointManager() {
  function saveToStorage(waypoints: Waypoint[]): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(waypoints));
      return true;
    } catch {
      // Storage full or blocked (e.g. private mode): keep working with the in-memory list.
      return false;
    }
  }

  function loadFromStorage(): Waypoint[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? sanitizeWaypoints(JSON.parse(data)) : [];
    } catch {
      return [];
    }
  }

  const currentWaypoint = ref<Waypoint | null>(null);
  const savedWaypoints = ref<Waypoint[]>(loadFromStorage());

  let waypointCount = nextWaypointNumber(savedWaypoints.value);

  const findIndex = (id: string) => savedWaypoints.value.findIndex((w) => w.id === id);

  const getWaypoint = (id: string): Waypoint | null => savedWaypoints.value[findIndex(id)] ?? null;

  const addWaypoint = (lat: number, lng: number) => {
    currentWaypoint.value = { id: newId(), lat, lng, name: `Waypoint ${waypointCount++}` };
  };

  const deleteWaypoint = (id: string) => {
    const index = findIndex(id);
    if (index === -1) return;
    savedWaypoints.value.splice(index, 1);
    saveToStorage(savedWaypoints.value);
  };

  /** Renames a saved waypoint. Blank names are refused; returns whether the name changed. */
  const renameWaypoint = (id: string, newName: string): boolean => {
    const name = newName.trim().slice(0, MAX_NAME_LENGTH);
    const waypoint = getWaypoint(id);
    if (!waypoint || name === '') return false;
    waypoint.name = name;
    saveToStorage(savedWaypoints.value);
    return true;
  };

  const driveToWaypoint = () => currentWaypoint.value;

  /** Moves the current waypoint into the saved list and returns it. */
  const saveWaypoint = (): Waypoint | null => {
    const waypoint = currentWaypoint.value;
    if (!waypoint) return null;
    const saved = { ...waypoint };
    savedWaypoints.value.push(saved);
    saveToStorage(savedWaypoints.value);
    currentWaypoint.value = null;
    return saved;
  };

  const discardWaypoint = () => {
    currentWaypoint.value = null;
  };

  function clearStorage() {
    savedWaypoints.value = [];
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing stored to clear.
    }
  }

  return {
    currentWaypoint,
    savedWaypoints,
    getWaypoint,
    addWaypoint,
    driveToWaypoint,
    saveWaypoint,
    discardWaypoint,
    deleteWaypoint,
    renameWaypoint,
    clearStorage,
  };
}
