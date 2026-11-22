import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import WaypointPopup from '../components/WaypointPopup.vue';
import type { Waypoint } from '../ts/useWPManager';

const testWaypoint: Waypoint = { id: 'wp-1', lat: 59.437, lng: 24.7536, name: 'Test WP' };

describe('WaypointPopup', () => {
  it('should display waypoint coordinates', () => {
    const wrapper = mount(WaypointPopup, { props: { waypoint: testWaypoint } });
    expect(wrapper.text()).toContain('59.43700');
    expect(wrapper.text()).toContain('24.75360');
  });

  it('should have Drive, Save, and Discard buttons', () => {
    const wrapper = mount(WaypointPopup, { props: { waypoint: testWaypoint } });
    const buttons = wrapper.findAll('button');
    const labels = buttons.map((b) => b.text());
    expect(labels).toContain('Drive');
    expect(labels).toContain('Save');
    expect(labels).toContain('Discard');
  });

  it('should emit drive on Drive click', async () => {
    const wrapper = mount(WaypointPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Drive')!
      .trigger('click');
    expect(wrapper.emitted('drive')).toHaveLength(1);
  });

  it('should emit save on Save click', async () => {
    const wrapper = mount(WaypointPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Save')!
      .trigger('click');
    expect(wrapper.emitted('save')).toHaveLength(1);
  });

  it('should emit discard on Discard click', async () => {
    const wrapper = mount(WaypointPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Discard')!
      .trigger('click');
    expect(wrapper.emitted('discard')).toHaveLength(1);
  });
});
