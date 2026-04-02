import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useWaypointManager, type Waypoint } from '../ts/useWPManager';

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
      const stored: Waypoint[] = [{ lat: 59.437, lng: 24.7536, name: 'WP 1' }];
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

      deleteWaypoint(0);
      expect(savedWaypoints.value).toHaveLength(1);
      expect(savedWaypoints.value[0].lat).toBe(60.0);
    });

    it('should persist after deletion', () => {
      const { addWaypoint, saveWaypoint, deleteWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      deleteWaypoint(0);

      expect(localStorageMock.setItem).toHaveBeenCalled();
    });
  });

  describe('renameWaypoint', () => {
    it('should update name of waypoint at index', () => {
      const { savedWaypoints, addWaypoint, saveWaypoint, renameWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();

      renameWaypoint(0, 'Home Base');
      expect(savedWaypoints.value[0].name).toBe('Home Base');
    });

    it('should not crash on invalid index', () => {
      const { renameWaypoint } = useWaypointManager();
      expect(() => renameWaypoint(999, 'Bad')).not.toThrow();
    });

    it('should persist after rename', () => {
      const { addWaypoint, saveWaypoint, renameWaypoint } = useWaypointManager();
      addWaypoint(59.0, 24.0);
      saveWaypoint();
      vi.clearAllMocks();

      renameWaypoint(0, 'New Name');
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
});
