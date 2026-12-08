import { describe, expect, it } from 'vitest'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

describe('Button padding=none', () => {
  it('takes the sides off small buttons and links, and nothing else', () => {
    for (const o of [{ size: 'sm' }, { variant: 'link' }, { variant: 'link', size: 'lg' }] as const) expect(cn(buttonVariants({ ...o, padding: 'none' }))).toContain('px-0')
    for (const size of ['icon', 'icon-lg'] as const) expect(cn(buttonVariants({ variant: 'link', size, padding: 'none' }))).toContain('w-auto')
    expect(cn(buttonVariants({ variant: 'ghost', size: 'lg', padding: 'none' }))).not.toContain('px-0')
  })
})
