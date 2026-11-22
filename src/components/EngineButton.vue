<template>
  <button
    type="button"
    class="engine-btn ui"
    data-ignore-longpress
    :aria-pressed="started"
    @click="$emit('toggle')"
  >
    <span class="icon">{{ started ? '🛑' : '✅' }}</span>
    {{ started ? 'Turn Off Engine' : 'Start Engine' }}
  </button>
</template>

<script lang="ts" setup>
defineProps<{ started: boolean }>();
defineEmits<{ toggle: [] }>();
</script>

<style scoped>
.engine-btn {
  position: absolute;
  bottom: 20px;
  left: 20px;
  background-color: rgba(128, 128, 128, 0.85);
  border: 2px solid black;
  color: white;
  padding: 14px 22px;
  cursor: pointer;
  font-size: 20px;
  border-radius: 6px;
  z-index: 1000;
}

.engine-btn .icon {
  margin-right: 10px;
  font-size: 22px;
}
</style>
