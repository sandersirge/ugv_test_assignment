import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import UGVMap from '../components/UGVMap.vue';
import { LONG_PRESS_MS } from '../ts/useUGVMap';

/** Places a new waypoint with a long-press, as a user would. */
async function longPress(wrapper: VueWrapper) {
  const map = wrapper.find('#map').element;
  map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 60, clientY: 60 }));
  vi.advanceTimersByTime(LONG_PRESS_MS);
  map.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  await wrapper.vm.$nextTick();
}

const button = (wrapper: VueWrapper, label: string) =>
  wrapper.findAll('button').find((b) => b.text().includes(label))!;

const pressKey = (key: string, target: EventTarget = window) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

describe('UGVMap', () => {
  let wrapper: VueWrapper;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    wrapper = mount(UGVMap, { attachTo: document.body });
  });

  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('asks to start the engine when steering with the engine off', async () => {
    pressKey('ArrowLeft');
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('Please start the engine!');
  });

  it('refuses to drive to a new waypoint with the engine off', async () => {
    await longPress(wrapper);
    expect(wrapper.find('.waypoint-popup').exists()).toBe(true);
    await button(wrapper, 'Drive').trigger('click');
    expect(wrapper.text()).toContain('Please start the engine!');
    // The waypoint stays, so it can be driven to once the engine runs.
    expect(wrapper.find('.waypoint-popup').exists()).toBe(true);
  });

  it('drives once the engine is on', async () => {
    await button(wrapper, 'Start Engine').trigger('click');
    await longPress(wrapper);
    await button(wrapper, 'Drive').trigger('click');
    expect(wrapper.find('.waypoint-popup').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Please start the engine!');
  });

  it('does not steer while typing a waypoint name', async () => {
    await longPress(wrapper);
    await button(wrapper, 'Save').trigger('click');
    await wrapper.find('.saved-waypoints li button').trigger('click');
    await button(wrapper, 'Rename').trigger('click');
    const input = wrapper.find('.rename-form input').element;
    pressKey('ArrowLeft', input);
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain('Please start the engine!');
  });

  it('removes the marker of a renamed waypoint when it is deleted', async () => {
    const markers = () => wrapper.findAll('.leaflet-marker-icon').length;
    const ugvOnly = markers();
    await longPress(wrapper);
    await button(wrapper, 'Save').trigger('click');
    expect(markers()).toBe(ugvOnly + 1);

    await wrapper.find('.saved-waypoints li button').trigger('click');
    await button(wrapper, 'Rename').trigger('click');
    await wrapper.find('.rename-form input').setValue('Depot');
    await wrapper.find('.rename-form').trigger('submit');
    await button(wrapper, 'Delete').trigger('click');

    expect(wrapper.findAll('.saved-waypoints li')).toHaveLength(0);
    expect(markers()).toBe(ugvOnly);
  });
});
