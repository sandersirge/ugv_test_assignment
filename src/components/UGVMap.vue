<template>
  <div class="map-wrapper">
    <div id="map" ref="mapContainer" class="map-container"></div>

    <EngineButton :started="engineStarted" @toggle="toggleEngine" />

    <DrivePad v-if="showDrivePad" @action="onPadAction" />

    <div v-if="showPopup" class="popup-overlay ui" data-ignore-longpress @click="hidePopup">
      <div class="popup-content" role="alert">
        <p>Please start the engine!</p>
      </div>
    </div>

    <WaypointPopup
      v-if="waypointManager.currentWaypoint.value"
      :waypoint="waypointManager.currentWaypoint.value"
      @drive="onDrive"
      @save="onSave"
      @discard="onDiscard"
    />

    <SavedWaypointsList
      :waypoints="waypointManager.savedWaypoints.value"
      :start-collapsed="isNarrowScreen"
      @select="openWaypointOptions"
      @clear-all="onClearAll"
    />

    <WaypointOptionsPopup
      v-if="selectedWaypoint"
      :key="selectedWaypoint.id"
      :waypoint="selectedWaypoint"
      @drive="onDriveToSaved"
      @rename="onRename"
      @delete="onDelete"
      @cancel="selectedWaypointId = null"
    />
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, computed, onBeforeUnmount } from 'vue';
import type L from 'leaflet';
import { useEngineControl } from '../ts/useEngineControl';
import { useUGVMap, TURN_DEGREES } from '../ts/useUGVMap';
import { useWaypointManager, type Waypoint } from '../ts/useWPManager';
import EngineButton from './EngineButton.vue';
import DrivePad, { type DriveAction } from './DrivePad.vue';
import WaypointPopup from './WaypointPopup.vue';
import SavedWaypointsList from './SavedWaypointsList.vue';
import WaypointOptionsPopup from './WaypointOptionsPopup.vue';

const mapContainer = ref<HTMLDivElement | null>(null);
const { engineStarted, showPopup, toggleEngine, displayPopup, hidePopup } = useEngineControl();
const initialPosition = { lat: 59.437, lng: 24.7536 };

const ugvMap = useUGVMap();
const waypointManager = useWaypointManager();

// Touch screens and narrow windows get on-screen drive controls and a collapsed list.
const touchQuery =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(pointer: coarse), (max-width: 768px)')
    : null;
const showDrivePad = ref(touchQuery?.matches ?? false);
const isNarrowScreen =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(max-width: 600px)').matches
    : false;
const onTouchQueryChange = (e: MediaQueryListEvent) => (showDrivePad.value = e.matches);

/** Every way of moving the UGV goes through here, so the engine rule applies to all of them. */
const requireEngine = (): boolean => {
  if (engineStarted.value) return true;
  displayPopup();
  return false;
};

const onMapLongPress = (latlng: L.LatLng) => {
  waypointManager.addWaypoint(latlng.lat, latlng.lng);
  ugvMap.setWaypointMarker(latlng.lat, latlng.lng);
};

const isControlKey = (event: KeyboardEvent) =>
  ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key);

/** Keys typed into a text field (e.g. renaming a waypoint) must not steer the UGV. */
const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const handleKeydown = (event: KeyboardEvent) => {
  if (!isControlKey(event) || isTypingTarget(event.target)) return;
  event.preventDefault();
  if (!requireEngine()) return;
  ugvMap.handleKeydown(event);
};

const onPadAction = (action: DriveAction) => {
  if (!requireEngine()) return;
  if (action === 'forward') ugvMap.moveUGV(true);
  else if (action === 'back') ugvMap.moveUGV(false);
  else ugvMap.turn(action === 'left' ? -TURN_DEGREES : TURN_DEGREES);
};

const onDrive = () => {
  const destination = waypointManager.driveToWaypoint();
  if (!destination || !requireEngine()) return;
  ugvMap.driveTo(destination);
  ugvMap.clearWaypointMarker();
  waypointManager.discardWaypoint();
};

const addSavedMarker = (wp: Waypoint) =>
  ugvMap.addSavedWaypointMarker(wp.id, wp.lat, wp.lng, wp.name, () => openWaypointOptions(wp.id));

const onSave = () => {
  ugvMap.clearWaypointMarker();
  const saved = waypointManager.saveWaypoint();
  if (saved) addSavedMarker(saved);
};

const onDiscard = () => {
  ugvMap.clearWaypointMarker();
  waypointManager.discardWaypoint();
};

const selectedWaypointId = ref<string | null>(null);

const selectedWaypoint = computed(() =>
  selectedWaypointId.value === null ? null : waypointManager.getWaypoint(selectedWaypointId.value),
);

const openWaypointOptions = (id: string) => {
  selectedWaypointId.value = id;
};

const onDriveToSaved = () => {
  const wp = selectedWaypoint.value;
  if (!wp || !requireEngine()) return;
  ugvMap.driveTo(wp);
  selectedWaypointId.value = null;
};

const onRename = (newName: string) => {
  const id = selectedWaypointId.value;
  if (id === null || !waypointManager.renameWaypoint(id, newName)) return;
  ugvMap.renameSavedWaypointMarker(id, waypointManager.getWaypoint(id)!.name);
};

const onClearAll = () => {
  ugvMap.clearAllSavedWaypointMarkers();
  waypointManager.clearStorage();
  selectedWaypointId.value = null;
};

const onDelete = () => {
  const id = selectedWaypointId.value;
  if (id === null) return;
  ugvMap.removeSavedWaypointMarker(id);
  waypointManager.deleteWaypoint(id);
  selectedWaypointId.value = null;
};

onMounted(() => {
  if (!mapContainer.value) return;
  ugvMap.initialize(mapContainer.value, initialPosition);
  ugvMap.addLongPressListener(onMapLongPress);
  window.addEventListener('keydown', handleKeydown);
  touchQuery?.addEventListener('change', onTouchQueryChange);

  // Show the waypoints saved in earlier sessions.
  waypointManager.savedWaypoints.value.forEach(addSavedMarker);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  touchQuery?.removeEventListener('change', onTouchQueryChange);
  ugvMap.destroy();
});
</script>

<style scoped>
.map-wrapper {
  position: relative;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
}

.map-container {
  width: 100%;
  height: 100%;
}

.popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}

.popup-content {
  background-color: #333;
  color: #fff;
  padding: 20px 30px;
  border-radius: 8px;
  text-align: center;
  font-size: 18px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}
</style>
