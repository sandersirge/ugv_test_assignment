import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  useWaypointManager,
  sanitizeWaypoints,
  nextWaypointNumber,
  type Waypoint,
} from '../ts/useWPManager';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get _store() {
      return store;
    },
  };
})();

Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock });

describe('useWaypointManager', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should start with no current waypoint', () => {
      const { currentWaypoint } = useWaypointManager();
      expect(currentWaypoint.value).toBeNull();
    });

    it('should start with empty saved waypoints when storage is empty', () => {
      const { savedWaypoints } = useWaypointManager();
      expect(savedWaypoints.value).toEqual([]);
    });

    it('should load saved waypoints from localStorage', () => {
      const stored: Waypoint[] = [{ id: 'one', lat: 59.437, lng: 24.7536, name: 'WP 1' }];
      localStorageMock.setItem('ugv_saved_waypoints', JSON.stringify(stored));

      const { savedWaypoints } = useWaypointManager();
      expect(savedWaypoints.value).toEqual(stored);
    });

    it('should handle corrupt localStorage data gracefully', () => {
      localStorageMock.setItem('ugv_saved_waypoints', 'not-valid-json{{{');

      const { savedWaypoints } = useWaypointManager();
      expect(savedWaypoints.value).toEqual([]);
    });

    it('should handle non-array localStorage data gracefully', () => {
      localStorageMock.setItem('ugv_saved_waypoints', JSON.stringify({ bad: 'data' }));

      const { savedWaypoints } = useWaypointManager();
      expect(savedWaypoints.value).toEqual([]);
    });
  });

  describe('addWaypoint', () => {
    it('should set current waypoint with coordinates', () => {
      const { currentWaypoint, addWaypoint } = useWaypointManager();
      addWaypoint(59.437, 24.7536);

      expect(currentWaypoint.value).not.toBeNull();
      expect(currentWaypoint.value!.lat).toBe(59.437);
      expect(currentWaypoint.value!.lng).toBe(24.7536);
    });

    it('should auto-name waypoints incrementally', () => {
      const { currentWaypoint, addWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      expect(currentWaypoint.value!.name).toBe('Waypoint 1');

      addWaypoint(60.0, 25.0);
      expect(currentWaypoint.value!.name).toBe('Waypoint 2');
    });

    it('should replace current waypoint when adding a new one', () => {
      const { currentWaypoint, addWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      addWaypoint(60.0, 25.0);

      expect(currentWaypoint.value!.lat).toBe(60.0);
      expect(currentWaypoint.value!.lng).toBe(25.0);
    });
  });

  describe('saveWaypoint', () => {
    it('should move current waypoint to saved list', () => {
      const { currentWaypoint, savedWaypoints, addWaypoint, saveWaypoint } = useWaypointManager();
      addWaypoint(59.437, 24.7536);
      saveWaypoint();

      expect(currentWaypoint.value).toBeNull();
      expect(savedWaypoints.value).toHaveLength(1);
      expect(savedWaypoints.value[0].lat).toBe(59.437);
    });

    it('should persist to localStorage on save', () => {
      const { addWaypoint, saveWaypoint } = useWaypointManager();
      addWaypoint(59.437, 24.7536);
      saveWaypoint();

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'ugv_saved_waypoints',
        expect.any(String),
      );
    });

    it('should do nothing when no current waypoint', () => {
      const { savedWaypoints, saveWaypoint } = useWaypointManager();
      saveWaypoint();
      expect(savedWaypoints.value).toHaveLength(0);
    });

    it('should save multiple waypoints', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      addWaypoint(60.0, 25.0);
      saveWaypoint();

      expect(savedWaypoints.value).toHaveLength(2);
    });
  });

  describe('discardWaypoint', () => {
    it('should clear current waypoint without saving', () => {
      const { currentWaypoint, savedWaypoints, addWaypoint, discardWaypoint } =
        useWaypointManager();
      addWaypoint(59.437, 24.7536);
      discardWaypoint();

      expect(currentWaypoint.value).toBeNull();
      expect(savedWaypoints.value).toHaveLength(0);
    });
  });

  describe('driveToWaypoint', () => {
    it('should return the current waypoint', () => {
      const { addWaypoint, driveToWaypoint } = useWaypointManager();
      addWaypoint(59.437, 24.7536);
      const wp = driveToWaypoint();

      expect(wp).not.toBeNull();
      expect(wp!.lat).toBe(59.437);
    });

    it('should return null when no current waypoint', () => {
      const { driveToWaypoint } = useWaypointManager();
      expect(driveToWaypoint()).toBeNull();
    });
  });

  describe('deleteWaypoint', () => {
    it('should remove waypoint at given index', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, deleteWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      addWaypoint(60.0, 25.0);
      saveWaypoint();

      deleteWaypoint(savedWaypoints.value[0].id);
      expect(savedWaypoints.value).toHaveLength(1);
      expect(savedWaypoints.value[0].lat).toBe(60.0);
    });

    it('should persist after deletion', () => {
      const { addWaypoint, saveWaypoint, deleteWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      const saved = saveWaypoint()!;
      deleteWaypoint(saved.id);

      expect(localStorageMock.setItem).toHaveBeenCalled();
    });
  });

  describe('renameWaypoint', () => {
    it('should update name of waypoint by id', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, renameWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();

      renameWaypoint(savedWaypoints.value[0].id, 'Home Base');
      expect(savedWaypoints.value[0].name).toBe('Home Base');
    });

    it('should not crash on an unknown id', () => {
      const { renameWaypoint } = useWaypointManager();
      expect(renameWaypoint('missing', 'Bad')).toBe(false);
    });

    it('should persist after rename', () => {
      const { addWaypoint, saveWaypoint, renameWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      const saved = saveWaypoint()!;
      vi.clearAllMocks();

      renameWaypoint(saved.id, 'New Name');
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });
  });

  describe('clearStorage', () => {
    it('should remove all saved waypoints', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, clearStorage } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      addWaypoint(60.0, 25.0);
      saveWaypoint();

      clearStorage();
      expect(savedWaypoints.value).toHaveLength(0);
    });

    it('should remove from localStorage', () => {
      const { addWaypoint, saveWaypoint, clearStorage } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();

      clearStorage();
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('ugv_saved_waypoints');
    });
  });

  describe('ids and names', () => {
    it('gives every waypoint its own id', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      const [a, b] = savedWaypoints.value;
      expect(a.id).toBeTruthy();
      expect(a.id).not.toBe(b.id);
    });

    it('continues numbering after a reload instead of reusing saved names', () => {
      const first = useWaypointManager();
      for (let i = 0; i < 3; i++) {
        first.addWaypoint(59.0, 24.0);
        first.saveWaypoint();
      }
      const second = useWaypointManager();
      second.addWaypoint(60.0, 25.0);
      expect(second.currentWaypoint.value!.name).toBe('Waypoint 4');
    });

    it('deletes only the waypoint with that id when names repeat', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, renameWaypoint, deleteWaypoint } =
        useWaypointManager();
      addWaypoint(59.0, 24.0);
      const a = saveWaypoint()!;
      addWaypoint(60.0, 25.0);
      const b = saveWaypoint()!;
      renameWaypoint(b.id, a.name);
      deleteWaypoint(a.id);
      expect(savedWaypoints.value.map((w) => w.id)).toEqual([b.id]);
    });

    it('refuses blank names and trims others', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, renameWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      const saved = saveWaypoint()!;
      expect(renameWaypoint(saved.id, '   ')).toBe(false);
      expect(savedWaypoints.value[0].name).toBe('Waypoint 1');
      expect(renameWaypoint(saved.id, '  Depot  ')).toBe(true);
      expect(savedWaypoints.value[0].name).toBe('Depot');
    });

    it('finds a waypoint by id', () => {
      const { addWaypoint, saveWaypoint, getWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      const saved = saveWaypoint()!;
      expect(getWaypoint(saved.id)?.lat).toBe(59.0);
      expect(getWaypoint('missing')).toBeNull();
    });
  });

  describe('stored data', () => {
    it('drops entries without real coordinates and adds missing ids', () => {
      const cleaned = sanitizeWaypoints([
        { lat: 59.1, lng: 24.1, name: 'Old save' },
        { lat: 'x', lng: 24, name: 'Bad' },
        { lat: 200, lng: 24, name: 'Off the globe' },
        null,
        { lat: 59.2, lng: 24.2, name: '   ', id: 'keep' },
      ]);
      expect(cleaned).toHaveLength(2);
      expect(cleaned[0].id).toBeTruthy();
      expect(cleaned[0].name).toBe('Old save');
      expect(cleaned[1]).toEqual({ id: 'keep', lat: 59.2, lng: 24.2, name: 'Waypoint' });
    });

    it('replaces duplicate ids', () => {
      const cleaned = sanitizeWaypoints([
        { id: 'same', lat: 1, lng: 1, name: 'A' },
        { id: 'same', lat: 2, lng: 2, name: 'B' },
      ]);
      expect(cleaned[0].id).not.toBe(cleaned[1].id);
    });

    it('works out the next auto-name number', () => {
      const wps = sanitizeWaypoints([
        { lat: 1, lng: 1, name: 'Waypoint 7' },
        { lat: 1, lng: 1, name: 'Depot' },
        { lat: 1, lng: 1, name: 'Waypoint 2' },
      ]);
      expect(nextWaypointNumber(wps)).toBe(8);
      expect(nextWaypointNumber([])).toBe(1);
    });

    it('keeps working when storage refuses writes', () => {
      localStorageMock.setItem.mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });
      const { savedWaypoints, addWaypoint, saveWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      expect(() => saveWaypoint()).not.toThrow();
      expect(savedWaypoints.value).toHaveLength(1);
    });
  });
});
