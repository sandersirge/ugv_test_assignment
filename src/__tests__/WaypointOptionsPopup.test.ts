import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import WaypointOptionsPopup from '../components/WaypointOptionsPopup.vue';
import type { Waypoint } from '../ts/useWPManager';

const testWaypoint: Waypoint = { id: 'wp-1', lat: 59.437, lng: 24.7536, name: 'Test WP' };

describe('WaypointOptionsPopup', () => {
  it('should display waypoint name', () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    expect(wrapper.find('h4').text()).toBe('Test WP');
  });

  it('should have Drive, Rename, Delete, and Cancel buttons', () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    const buttons = wrapper.findAll('button');
    const labels = buttons.map((b) => b.text());
    expect(labels).toContain('Drive');
    expect(labels).toContain('Rename');
    expect(labels).toContain('Delete');
    expect(labels).toContain('Cancel');
  });

  it('should emit drive on Drive click', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Drive')!
      .trigger('click');
    expect(wrapper.emitted('drive')).toHaveLength(1);
  });

  it('should emit delete on Delete click', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Delete')!
      .trigger('click');
    expect(wrapper.emitted('delete')).toHaveLength(1);
  });

  it('should emit cancel on Cancel click', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Cancel')!
      .trigger('click');
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });

  it('should show rename input after clicking Rename', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Rename')!
      .trigger('click');
    expect(wrapper.find('input').exists()).toBe(true);
  });

  it('should emit rename with new name on confirm', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Rename')!
      .trigger('click');

    const input = wrapper.find('input');
    await input.setValue('  New Name  ');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('rename')).toEqual([['New Name']]);
  });

  it('should pre-fill rename input with current name', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Rename')!
      .trigger('click');

    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe('Test WP');
  });

  it('should not allow a blank name', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Rename')!
      .trigger('click');
    await wrapper.find('input').setValue('   ');
    const confirm = wrapper.findAll('button').find((b) => b.text() === 'Confirm')!;
    expect(confirm.attributes('disabled')).toBeDefined();
    await wrapper.find('form').trigger('submit');
    expect(wrapper.emitted('rename')).toBeUndefined();
  });

  it('should emit cancel on Escape', async () => {
    const wrapper = mount(WaypointOptionsPopup, { props: { waypoint: testWaypoint } });
    await wrapper.find('.popup-overlay').trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('cancel')).toHaveLength(1);
  });
});
