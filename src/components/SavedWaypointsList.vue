<template>
  <div class="saved-waypoints ui" data-ignore-longpress>
    <button
      type="button"
      class="header"
      :aria-expanded="!collapsed"
      aria-controls="saved-waypoints-body"
      @click="collapsed = !collapsed"
    >
      <h3>Saved Waypoints ({{ waypoints.length }})</h3>
      <span class="chevron" aria-hidden="true">{{ collapsed ? '▸' : '▾' }}</span>
    </button>

    <div v-show="!collapsed" id="saved-waypoints-body" class="body">
      <p v-if="waypoints.length === 0" class="empty">Long-press the map to add one.</p>
      <ul v-else>
        <li v-for="wp in waypoints" :key="wp.id">
          <button type="button" class="item" @click="$emit('select', wp.id)">
            📍 {{ wp.name }} — ({{ wp.lat.toFixed(4) }}, {{ wp.lng.toFixed(4) }})
          </button>
        </li>
      </ul>
      <button v-if="waypoints.length > 0" type="button" class="clear" @click="$emit('clearAll')">
        Clear All
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import type { Waypoint } from '../ts/useWPManager';

const props = withDefaults(defineProps<{ waypoints: Waypoint[]; startCollapsed?: boolean }>(), {
  startCollapsed: false,
});
defineEmits<{ select: [id: string]; clearAll: [] }>();

const collapsed = ref(props.startCollapsed);
</script>

<style scoped>
.saved-waypoints {
  position: absolute;
  top: 20px;
  right: 20px;
  width: min(360px, calc(100vw - 80px));
  max-height: min(500px, calc(100vh - 140px));
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.75);
  color: white;
  border-radius: 10px;
  z-index: 1000;
  overflow: hidden;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 14px 20px;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  font: inherit;
}

.header h3 {
  font-size: 18px;
}

.body {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  padding: 0 16px 16px;
  overflow-y: auto;
}

.empty {
  font-size: 14px;
  opacity: 0.8;
  text-align: center;
}

ul {
  list-style: none;
}

li + li {
  margin-top: 6px;
}

.item {
  width: 100%;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 6px;
  color: inherit;
  cursor: pointer;
  font-size: 15px;
  text-align: left;
  overflow-wrap: anywhere;
  transition: background 0.2s;
}

.item:hover,
.item:focus-visible {
  background: rgba(255, 255, 255, 0.25);
}

.clear {
  align-self: center;
  margin-top: 10px;
  padding: 8px 16px;
  cursor: pointer;
  border-radius: 6px;
  border: 1px solid #666;
  background: #555;
  color: #fff;
  font-size: 15px;
}

@media (max-width: 600px) {
  .saved-waypoints {
    top: 12px;
    right: 12px;
  }

  .header {
    padding: 10px 14px;
  }

  .header h3 {
    font-size: 16px;
  }
}
</style>
