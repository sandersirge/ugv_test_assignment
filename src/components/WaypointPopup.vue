<template>
    <div class="popup-overlay waypoint-popup">
        <div class="popup-content">
            <p>Waypoint at ({{ waypoint.lat.toFixed(5) }}, {{ waypoint.lng.toFixed(5) }})</p>
            <button @click="$emit('drive')">Drive</button>
            <button @click="$emit('save')">Save</button>
            <button @click="$emit('discard')">Discard</button>
        </div>
    </div>
</template>

<script lang="ts" setup>
import type { Waypoint } from '../ts/useWPManager';

defineProps<{ waypoint: Waypoint }>();
defineEmits<{ drive: []; save: []; discard: [] }>();
</script>

<style scoped>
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

.popup-content button {
    margin: 5px;
    padding: 8px 16px;
    cursor: pointer;
    border-radius: 4px;
    border: 1px solid #666;
    background: #555;
    color: #fff;
}

.popup-content button:hover {
    background: #777;
}
</style>
