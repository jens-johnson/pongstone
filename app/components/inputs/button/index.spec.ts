/* ===========================================================================
 * index.spec.ts — tests for the Button primitive
 * ========================================================================= */

// @vitest-environment nuxt

import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'

import { ButtonSize, ButtonVariant } from './enums'
import Button from './index.vue'

describe('Button', () => {
  it('renders the default slot', async () => {
    const wrapper = await mountSuspended(Button, { slots: { default: () => 'Save' } })
    expect(wrapper.text()).toContain('Save')
  })

  it('applies the variant + size classes', async () => {
    const wrapper = await mountSuspended(Button, {
      props: { variant: ButtonVariant.Outlined, size: ButtonSize.Lg },
    })
    const cls = wrapper.attributes('class') ?? ''
    expect(cls).toMatch(/border-accent/)
    expect(cls).toMatch(/text-lg/)
  })

  it('does not emit click while disabled', async () => {
    const wrapper = await mountSuspended(Button, { props: { disabled: true } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('does not emit click while loading and renders a spinner', async () => {
    const wrapper = await mountSuspended(Button, { props: { loading: true } })
    expect(wrapper.find('[role="presentation"]').exists()).toBe(true)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeFalsy()
  })

  it('emits click with the native event when interactive', async () => {
    const wrapper = await mountSuspended(Button)
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
