<template>
    <div class="popup-overlay waypoint-popup">
        <div class="popup-content">
            <h4>{{ waypoint.name }}</h4>
            <button @click="$emit('drive')">Drive</button>
            <button @click="renaming = true">Rename</button>
            <button @click="$emit('delete')">Delete</button>
            <button @click="$emit('cancel')">Cancel</button>

            <div v-if="renaming" class="rename-form">
                <input v-model="renameText" placeholder="New name" @keyup.enter="onConfirmRename" />
                <button @click="onConfirmRename">Confirm</button>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import type { Waypoint } from '../ts/useWPManager';

const props = defineProps<{ waypoint: Waypoint }>();
const emit = defineEmits<{ drive: []; rename: [name: string]; delete: []; cancel: [] }>();

const renaming = ref(false);
const renameText = ref(props.waypoint.name);

const onConfirmRename = () => {
    emit('rename', renameText.value);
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
