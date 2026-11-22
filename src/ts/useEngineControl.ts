import { ref } from 'vue';

export const POPUP_MS = 2000;

export function useEngineControl() {
  const engineStarted = ref(false);
  const showPopup = ref(false);
  let hideTimer: ReturnType<typeof setTimeout> | null = null;

  function hidePopup() {
    if (hideTimer !== null) clearTimeout(hideTimer);
    hideTimer = null;
    showPopup.value = false;
  }

  const toggleEngine = () => {
    engineStarted.value = !engineStarted.value;
    if (engineStarted.value) hidePopup();
  };

  /** Shows the "start the engine" notice; showing it again restarts its timer. */
  const displayPopup = () => {
    if (hideTimer !== null) clearTimeout(hideTimer);
    showPopup.value = true;
    hideTimer = setTimeout(() => {
      showPopup.value = false;
      hideTimer = null;
    }, POPUP_MS);
  };

  return {
    engineStarted,
    showPopup,
    toggleEngine,
    displayPopup,
    hidePopup,
  };
}
