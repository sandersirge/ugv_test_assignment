<template>
  <div class="drive-pad ui" data-ignore-longpress role="group" aria-label="Drive controls">
    <button
      v-for="control in controls"
      :key="control.action"
      type="button"
      :class="['pad-btn', control.action]"
      :aria-label="control.label"
      :title="control.label"
      @pointerdown.prevent="start(control.action, $event)"
      @pointerup="stop"
      @pointerleave="stop"
      @pointercancel="stop"
      @contextmenu.prevent
    >
      {{ control.symbol }}
    </button>
  </div>
</template>

<script lang="ts" setup>
import { onBeforeUnmount } from 'vue';

export type DriveAction = 'forward' | 'back' | 'left' | 'right';

const emit = defineEmits<{ action: [action: DriveAction] }>();

const controls: { action: DriveAction; symbol: string; label: string }[] = [
  { action: 'forward', symbol: '▲', label: 'Forward' },
  { action: 'left', symbol: '⟲', label: 'Turn left' },
  { action: 'right', symbol: '⟳', label: 'Turn right' },
  { action: 'back', symbol: '▼', label: 'Reverse' },
];

/** Holding a button repeats its action, like holding an arrow key. */
const REPEAT_MS = 120;
let repeatTimer: number | null = null;

function start(action: DriveAction, event: PointerEvent) {
  stop();
  (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  emit('action', action);
  repeatTimer = window.setInterval(() => emit('action', action), REPEAT_MS);
}

function stop() {
  if (repeatTimer !== null) clearInterval(repeatTimer);
  repeatTimer = null;
}

onBeforeUnmount(stop);
</script>

<style scoped>
.drive-pad {
  position: absolute;
  right: 16px;
  bottom: 28px;
  z-index: 1000;
  display: grid;
  grid-template-areas:
    '. forward .'
    'left . right'
    '. back .';
  grid-template-columns: repeat(3, 56px);
  grid-template-rows: repeat(3, 56px);
  gap: 6px;
  touch-action: none;
  user-select: none;
}

.pad-btn {
  border: 2px solid rgba(0, 0, 0, 0.6);
  border-radius: 12px;
  background: rgba(40, 40, 40, 0.8);
  color: #fff;
  font-size: 24px;
  cursor: pointer;
  touch-action: none;
}

.pad-btn:active {
  background: rgba(25, 118, 210, 0.9);
}

.forward {
  grid-area: forward;
}
.back {
  grid-area: back;
}
.left {
  grid-area: left;
}
.right {
  grid-area: right;
}
</style>
