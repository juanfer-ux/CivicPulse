import type { ReactNode } from 'react'
import type { ModuleType } from '@/lib/modules'

/** A module's thumbnail on the shelf: a blueprint, not a preview (rule in docs/ai-agent.md, AI modules; owner, 2026-12-08, style W2). Shapes only, no text or data, 138 x 124 drawn 8 px inside its 140 px box. */
// Every shape is one of three roles: `m` the thing the module is about, `s` what supports it, `a` the one to look at.
const R = (x: number, y: number, w: number, h: number, c = 's', r = 2) => <rect key={`r${x}-${y}`} x={x} y={y} width={w} height={h} rx={r} className={c} />
const C = (x: number, y: number, r: number, c = 's') => <circle key={`c${x}-${y}-${r}`} cx={x} cy={y} r={r} className={c} />
const WIRES: Record<ModuleType, ReactNode> = {
  held: [6, 50, 94].flatMap((y, i) => [C(10, y + 10, 8, i ? 'm' : 'a'), R(26, y + 2, 70, 5), R(108, y + 2, 28, 5, 'm'), R(26, y + 13, [44, 106, 20][i], 8, i === 1 ? 'a' : 'm', 4)]),
  nearby: [<path key="road" d="M2 46 L136 18 M40 2 L68 66" className="line" />, C(60, 34, 18, 'ring'), C(60, 34, 6, 'a'), C(30, 22, 4, 'm'), C(102, 48, 4, 'm'), C(92, 10, 4, 'm'), ...[76, 94, 112].flatMap((y, i) => [C(6, y + 4, 4, 'm'), R(18, y, [78, 62, 70][i], 8), R(112, y, 24, 8, 'm')])],
  'timeline-calendar': [R(2, 2, 52, 7, 'm'), ...Array.from({ length: 35 }, (_, i) => R(2 + (i % 7) * 19.4, 18 + Math.floor(i / 7) * 18, 16, 14, [9, 17, 24].includes(i) ? 'a' : [3, 10, 16, 23, 31].includes(i) ? 'm' : 's', 3)), R(2, 112, 8, 8, 'a'), R(16, 113, 30, 6), R(60, 112, 8, 8, 'm'), R(74, 113, 30, 6)],
  'timeline-time': [R(2, 2, 66, 7, 'm'), ...[10, 16, 13, 38, 55, 29, 25, 43, 86, 70, 35, 19].map((h, i) => R(3 + i * 11.2, 108 - h, 8, h, i === 8 ? 'a' : 'm')), <path key="axis" d="M2 110 H136" className="line" />, ...[4, 48, 92].map((x) => R(x, 116, 22, 5))],
  'timeline-vehicles': [R(2, 2, 60, 7, 'm'), ...[22, 48, 74, 100].flatMap((y, i) => [R(2, y, 34, 14, 'm', 3), <path key={`v${y}`} d={`M44 ${y + 7} H136`} className="line" />, ...[[56, 70, 96, 124], [64, 110], [88, 100, 130], [76]][i].map((x) => C(x, y + 7, 5, i ? 's' : 'a'))])],
}

const PAINT = '[&_.s]:fill-(--neutral-500) [&_.m]:fill-(--neutral-300) [&_.a]:fill-(--cobalt-300) [&_.line]:fill-none [&_.line]:stroke-(--neutral-500) [&_.ring]:fill-(--cobalt-300)/20'

export function ModuleThumbnail({ type }: { type: ModuleType }) {
  return <svg viewBox="0 0 138 124" fill="none" aria-hidden data-thumbnail={type} className={`size-full ${PAINT}`}>{WIRES[type]}</svg>
}
