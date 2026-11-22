import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useEngineControl } from '../ts/useEngineControl';

describe('useEngineControl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should start with engine off', () => {
    const { engineStarted } = useEngineControl();
    expect(engineStarted.value).toBe(false);
  });

  it('should start with popup hidden', () => {
    const { showPopup } = useEngineControl();
    expect(showPopup.value).toBe(false);
  });

  it('should toggle engine on', () => {
    const { engineStarted, toggleEngine } = useEngineControl();
    toggleEngine();
    expect(engineStarted.value).toBe(true);
  });

  it('should toggle engine off after being on', () => {
    const { engineStarted, toggleEngine } = useEngineControl();
    toggleEngine();
    toggleEngine();
    expect(engineStarted.value).toBe(false);
  });

  it('should toggle multiple times correctly', () => {
    const { engineStarted, toggleEngine } = useEngineControl();
    toggleEngine(); // on
    toggleEngine(); // off
    toggleEngine(); // on
    expect(engineStarted.value).toBe(true);
  });

  it('should show popup when displayPopup is called', () => {
    const { showPopup, displayPopup } = useEngineControl();
    displayPopup();
    expect(showPopup.value).toBe(true);
  });

  it('should auto-hide popup after 2 seconds', () => {
    const { showPopup, displayPopup } = useEngineControl();
    displayPopup();
    expect(showPopup.value).toBe(true);

    vi.advanceTimersByTime(1999);
    expect(showPopup.value).toBe(true);

    vi.advanceTimersByTime(1);
    expect(showPopup.value).toBe(false);
  });

  it('should allow multiple popup triggers', () => {
    const { showPopup, displayPopup } = useEngineControl();
    displayPopup();
    vi.advanceTimersByTime(2000);
    expect(showPopup.value).toBe(false);

    displayPopup();
    expect(showPopup.value).toBe(true);
  });

  it('should restart the timer when shown again', () => {
    const { showPopup, displayPopup } = useEngineControl();
    displayPopup();
    vi.advanceTimersByTime(1500);
    displayPopup();
    vi.advanceTimersByTime(1500);
    expect(showPopup.value).toBe(true);
    vi.advanceTimersByTime(500);
    expect(showPopup.value).toBe(false);
  });

  it('should hide the notice when the engine starts', () => {
    const { showPopup, displayPopup, toggleEngine } = useEngineControl();
    displayPopup();
    toggleEngine();
    expect(showPopup.value).toBe(false);
  });
});
