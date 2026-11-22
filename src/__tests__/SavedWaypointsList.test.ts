import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import SavedWaypointsList from '../components/SavedWaypointsList.vue';
import type { Waypoint } from '../ts/useWPManager';

const waypoints: Waypoint[] = [
  { id: 'a', lat: 59.437, lng: 24.7536, name: 'Alpha' },
  { id: 'b', lat: 60.0, lng: 25.0, name: 'Beta' },
];

describe('SavedWaypointsList', () => {
  it('should display heading', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints: [] } });
    expect(wrapper.find('h3').text()).toBe('Saved Waypoints (0)');
  });

  it('should render all waypoints', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints } });
    const items = wrapper.findAll('li');
    expect(items).toHaveLength(2);
  });

  it('should display waypoint names', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints } });
    expect(wrapper.text()).toContain('Alpha');
    expect(wrapper.text()).toContain('Beta');
  });

  it('should display coordinates', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints } });
    expect(wrapper.text()).toContain('59.4370');
    expect(wrapper.text()).toContain('24.7536');
  });

  it('should render empty list when no waypoints', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints: [] } });
    expect(wrapper.findAll('li')).toHaveLength(0);
  });

  it('should emit select with the waypoint id on item click', async () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints } });
    await wrapper.findAll('li')[1].find('button').trigger('click');
    expect(wrapper.emitted('select')).toEqual([['b']]);
  });

  it('should emit clearAll on Clear All click', async () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints } });
    await wrapper.find('button.clear').trigger('click');
    expect(wrapper.emitted('clearAll')).toHaveLength(1);
  });

  it('should show the count and a hint when empty', () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints: [] } });
    expect(wrapper.text()).toContain('Long-press the map');
    expect(wrapper.find('button.clear').exists()).toBe(false);
  });

  it('should collapse and expand from the header', async () => {
    const wrapper = mount(SavedWaypointsList, { props: { waypoints, startCollapsed: true } });
    const hidden = () => (wrapper.find('.body').element as HTMLElement).style.display === 'none';
    expect(hidden()).toBe(true);
    await wrapper.find('button.header').trigger('click');
    expect(hidden()).toBe(false);
    expect(wrapper.find('button.header').attributes('aria-expanded')).toBe('true');
  });
});
