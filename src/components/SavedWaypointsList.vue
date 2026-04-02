<template>
    <div class="saved-waypoints">
        <h3>Saved Waypoints</h3>
        <ul>
            <li
                v-for="(wp, index) in waypoints"
                :key="index"
                @click="$emit('select', index)"
            >
                📍 {{ wp.name || `WP ${index + 1}` }} — ({{ wp.lat.toFixed(4) }}, {{ wp.lng.toFixed(4) }})
            </li>
        </ul>
        <button @click="$emit('clearAll')">Clear All</button>
    </div>
</template>

<script lang="ts" setup>
import type { Waypoint } from '../ts/useWPManager';

defineProps<{ waypoints: Waypoint[] }>();
defineEmits<{ select: [index: number]; clearAll: [] }>();
</script>

<style scoped>
.saved-waypoints {
    position: absolute;
    top: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.75);
    padding: 20px 24px;
    color: white;
    border-radius: 10px;
    max-height: 500px;
    min-width: 360px;
    overflow-y: auto;
    z-index: 1000;
    font-size: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
}

.saved-waypoints h3 {
    margin: 0 0 10px 0;
    font-size: 20px;
}

.saved-waypoints ul {
    list-style: none;
    padding: 0;
    margin: 0;
}

.saved-waypoints li {
    margin: 6px 0;
    cursor: pointer;
    padding: 8px 10px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    transition: background 0.2s;
    font-size: 15px;
}

.saved-waypoints li:hover {
    background: rgba(255, 255, 255, 0.25);
}

.saved-waypoints button {
    margin-top: 10px;
    padding: 8px 16px;
    cursor: pointer;
    border-radius: 6px;
    border: 1px solid #666;
    background: #555;
    color: #fff;
    font-size: 15px;
}
</style>
