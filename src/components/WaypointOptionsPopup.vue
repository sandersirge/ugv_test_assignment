<template>
  <div class="popup-overlay waypoint-popup ui" data-ignore-longpress @keydown.esc="$emit('cancel')">
    <div class="popup-content" role="dialog" aria-modal="true" :aria-label="waypoint.name">
      <h4>{{ waypoint.name }}</h4>
      <p class="coords">({{ waypoint.lat.toFixed(5) }}, {{ waypoint.lng.toFixed(5) }})</p>
      <button type="button" @click="$emit('drive')">Drive</button>
      <button type="button" @click="startRename">Rename</button>
      <button type="button" @click="$emit('delete')">Delete</button>
      <button type="button" @click="$emit('cancel')">Cancel</button>

      <form v-if="renaming" class="rename-form" @submit.prevent="onConfirmRename">
        <input
          ref="renameInput"
          v-model="renameText"
          placeholder="New name"
          :maxlength="MAX_NAME_LENGTH"
          aria-label="New name"
        />
        <button type="submit" :disabled="!canConfirm">Confirm</button>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref } from 'vue';
import { MAX_NAME_LENGTH, type Waypoint } from '../ts/useWPManager';

const props = defineProps<{ waypoint: Waypoint }>();
const emit = defineEmits<{ drive: []; rename: [name: string]; delete: []; cancel: [] }>();

const renaming = ref(false);
const renameText = ref(props.waypoint.name);
const renameInput = ref<HTMLInputElement | null>(null);

const canConfirm = computed(() => renameText.value.trim() !== '');

async function startRename() {
  renameText.value = props.waypoint.name;
  renaming.value = true;
  await nextTick();
  renameInput.value?.focus();
  renameInput.value?.select();
}

const onConfirmRename = () => {
  if (!canConfirm.value) return;
  emit('rename', renameText.value.trim());
  renaming.value = false;
};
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
  max-width: calc(100vw - 32px);
  background-color: #333;
  color: #fff;
  padding: 20px 30px;
  border-radius: 8px;
  text-align: center;
  font-size: 18px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  overflow-wrap: anywhere;
}

.coords {
  margin: 4px 0 10px;
  font-size: 14px;
  opacity: 0.8;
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

.popup-content button:hover:not(:disabled) {
  background: #777;
}

.popup-content button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.rename-form {
  margin-top: 10px;
}

.rename-form input {
  padding: 6px 10px;
  border-radius: 4px;
  border: 1px solid #666;
  background: #444;
  color: #fff;
  margin-right: 5px;
}
</style>
