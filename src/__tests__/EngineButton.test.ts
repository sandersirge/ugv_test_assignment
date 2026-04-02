import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import EngineButton from '../components/EngineButton.vue';

describe('EngineButton', () => {
  it('should render "Start Engine" when not started', () => {
    const wrapper = mount(EngineButton, { props: { started: false } });
    expect(wrapper.text()).toContain('Start Engine');
  });

  it('should render "Turn Off Engine" when started', () => {
    const wrapper = mount(EngineButton, { props: { started: true } });
    expect(wrapper.text()).toContain('Turn Off Engine');
  });

  it('should show ✅ icon when engine is off', () => {
    const wrapper = mount(EngineButton, { props: { started: false } });
    expect(wrapper.find('.icon').text()).toBe('✅');
  });

  it('should show 🛑 icon when engine is on', () => {
    const wrapper = mount(EngineButton, { props: { started: true } });
    expect(wrapper.find('.icon').text()).toBe('🛑');
  });

  it('should emit toggle event on click', async () => {
    const wrapper = mount(EngineButton, { props: { started: false } });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('toggle')).toHaveLength(1);
  });

  it('should have data-ignore-longpress attribute', () => {
    const wrapper = mount(EngineButton, { props: { started: false } });
    expect(wrapper.find('button').attributes('data-ignore-longpress')).toBeDefined();
  });
});
