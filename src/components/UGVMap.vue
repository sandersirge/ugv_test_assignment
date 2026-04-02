<template>
    <div class="map-wrapper">
        <div id="map" ref="mapContainer" class="map-container"></div>

        <EngineButton :started="engineStarted" @toggle="toggleEngine" />

        <div v-if="showPopup" class="popup-overlay">
            <div class="popup-content">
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
            :waypoints="validSavedWaypoints"
            @select="openWaypointOptions"
            @clear-all="onClearAll"
        />

        <WaypointOptionsPopup
            v-if="selectedWaypoint"
            :waypoint="selectedWaypoint"
            @drive="onDriveToSaved"
            @rename="onRename"
            @delete="onDelete"
            @cancel="selectedWaypointIndex = null"
        />
    </div>
</template>

<script lang="ts" setup>
    import { onMounted, ref, computed, onBeforeUnmount } from 'vue';
    import { useEngineControl } from '../ts/useEngineControl';
    import { useUGVMap } from '../ts/useUGVMap';
    import { useWaypointManager } from '../ts/useWPManager';
    import EngineButton from './EngineButton.vue';
    import WaypointPopup from './WaypointPopup.vue';
    import SavedWaypointsList from './SavedWaypointsList.vue';
    import WaypointOptionsPopup from './WaypointOptionsPopup.vue';

    const mapContainer = ref<HTMLDivElement | null>(null);
    const { engineStarted, showPopup, toggleEngine, displayPopup } = useEngineControl();
    const initialPosition = { lat: 59.437, lng: 24.7536 };

    const ugvMap = useUGVMap();
    const waypointManager = useWaypointManager();

    const validSavedWaypoints = computed(() =>
        waypointManager.savedWaypoints.value.filter(
            w => typeof w.lat === 'number' && typeof w.lng === 'number'
        )
    );

    const onMapLongPress = (e: L.LeafletMouseEvent) => {
        waypointManager.addWaypoint(e.latlng.lat, e.latlng.lng);
        ugvMap.setWaypointMarker(e.latlng.lat, e.latlng.lng);
    };

    const isControlKey = (event: KeyboardEvent) => {
        return ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key);
    };

    const handleKeydown = (event: KeyboardEvent) => {
        if (!engineStarted.value && isControlKey(event)) {
            displayPopup();
            return;
        }
        if (engineStarted.value) ugvMap.handleKeydown(event);
    };

    const onDrive = () => {
        const destination = waypointManager.driveToWaypoint();
        if (destination) {
            ugvMap.driveTo(destination);
            ugvMap.clearWaypointMarker();
            waypointManager.discardWaypoint();
        }
    };

    const onSave = () => {
        const wp = waypointManager.currentWaypoint.value;
        ugvMap.clearWaypointMarker();
        waypointManager.saveWaypoint();
        if (wp) {
            ugvMap.addSavedWaypointMarker(wp.name, wp.lat, wp.lng);
        }
    };

    const onDiscard = () => {
        ugvMap.clearWaypointMarker();
        waypointManager.discardWaypoint();
    };

    const selectedWaypointIndex = ref<number | null>(null);

    const selectedWaypoint = computed(() => {
        if (selectedWaypointIndex.value === null) return null;
        return waypointManager.savedWaypoints.value[selectedWaypointIndex.value] ?? null;
    });

    const openWaypointOptions = (index: number) => {
        selectedWaypointIndex.value = index;
    };

    const onDriveToSaved = () => {
        const wp = waypointManager.savedWaypoints.value[selectedWaypointIndex.value!];
        ugvMap.driveTo(wp);
        selectedWaypointIndex.value = null;
    };

    const onRename = (newName: string) => {
        waypointManager.renameWaypoint(selectedWaypointIndex.value!, newName);
    };

    const onClearAll = () => {
        ugvMap.clearAllSavedWaypointMarkers();
        waypointManager.clearStorage();
    };

    const onDelete = () => {
        const wp = waypointManager.savedWaypoints.value[selectedWaypointIndex.value!];
        if (wp) ugvMap.removeSavedWaypointMarker(wp.name);
        waypointManager.deleteWaypoint(selectedWaypointIndex.value!);
        selectedWaypointIndex.value = null;
    };

    onMounted(() => {
        if (mapContainer.value) {
            ugvMap.initialize(mapContainer.value, initialPosition);
            ugvMap.addLongPressListener(onMapLongPress);
            window.addEventListener('keydown', handleKeydown);

            // Render saved waypoints from storage on the map
            for (const wp of waypointManager.savedWaypoints.value) {
                if (typeof wp.lat === 'number' && typeof wp.lng === 'number') {
                    ugvMap.addSavedWaypointMarker(wp.name, wp.lat, wp.lng);
                }
            }
        }
    });

    onBeforeUnmount(() => {
        window.removeEventListener('keydown', handleKeydown);
        ugvMap.removeLongPressListener();
        ugvMap.destroy();
    });
</script>

<style scoped>
    .map-wrapper {
        position: relative;
        width: 100vw;
        height: 100vh;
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
        z-index: 2000;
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
  