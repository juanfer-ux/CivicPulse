import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Icon sizes match the Figma icon sets: 16, 20, 24, 32, 48 px (Tailwind size-4/5/6/8/12).
const OK = new Set(['size-4', 'size-4!', 'size-5', 'size-6', 'size-8', 'size-12', 'size={16}', 'size={20}', 'size={24}', 'size={32}', 'size={48}'])
const PENDING: string[] = []

it('sizes every Phosphor icon in the app on the Figma icon grid', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx'))
  const bad = files.flatMap((f) => {
    const src = readFileSync(`src/${f}`, 'utf8')
    const names = src.match(/import \{([^}]*)\} from '@phosphor-icons\/react'/)?.[1].split(',').map((n) => n.trim().split(' as ').pop()!).filter((n) => n && n !== 'IconContext') ?? [] // IconContext is a provider, not an icon
    return names.flatMap((n) =>
      [...src.matchAll(new RegExp(`<${n}\\b([^>]*?)/?>`, 'gs'))].flatMap((t) => {
        const sizes = t[1].match(/(?<![\w-])(?:size-\S+?(?=[\s"'`}]|$)|size=\{\d+\})/g) ?? []
        const viaConst = /className=\{(\w+)\}/.exec(t[1])?.[1] // a class held in a const that starts with its size
        if (!sizes.length && !(viaConst && new RegExp(`${viaConst} = \`size-`).test(src)) && !/\bwidth=\{(16|20|24|32|48)\}/.test(t[1])) return [`${f} <${n}> has no size`]
        return sizes.filter((s) => !OK.has(s)).map((s) => `${f} ${s}`)
      }),
    )
  })
  expect([...new Set(bad)].sort()).toEqual(PENDING.sort())
})

it('draws the warning triangle\'s outside stroke: fill-stroke-out must outrank fill-stroke\'s 0.2 px', () => {
  expect(readFileSync('src/index.css', 'utf8')).toMatch(/@utility fill-stroke-out \{[^}]*&\.fill-stroke path/) // as plain `& path` it lost by source order and no triangle had the stroke
})
