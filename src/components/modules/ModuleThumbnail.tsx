import type { ReactNode } from 'react'
import type { ModuleType } from '@/lib/modules'

/** A module's thumbnail on the shelf: a blueprint, not a preview (rule in docs/ai-agent.md, AI modules; owner, 2026-12-08, style W2). Shapes only, no text or data, 138 x 174 drawn 8 px inside its box. */
// Every shape is one of three roles: `m` the thing the module is about, `s` what supports it, `a` the one to look at.
const R = (x: number, y: number, w: number, h: number, c = 's', r = 2) => <rect key={`r${x}-${y}`} x={x} y={y} width={w} height={h} rx={r} className={c} />
const C = (x: number, y: number, r: number, c = 's') => <circle key={`c${x}-${y}-${r}`} cx={x} cy={y} r={r} className={c} />
const WIRES: Record<ModuleType, ReactNode> = {
  held: [20, 76, 132].flatMap((y, i) => [C(10, y + 6, 8, i ? 'm' : 'a'), R(26, y, 70, 5), R(108, y, 28, 5, 'm'), R(26, y + 14, [44, 106, 20][i], 8, i === 1 ? 'a' : 'm', 4)]),
  nearby: [<path key="road" d="M2 62 L136 30 M40 2 L74 90" className="line" />, C(64, 48, 20, 'ring'), C(64, 48, 6, 'a'), C(32, 34, 4, 'm'), C(104, 62, 4, 'm'), C(92, 20, 4, 'm'), ...[108, 132, 156].flatMap((y, i) => [C(6, y + 4, 4, 'm'), R(18, y, [78, 62, 70][i], 8), R(112, y, 24, 8, 'm')])],
  'timeline-calendar': [R(2, 8, 52, 7, 'm'), ...Array.from({ length: 35 }, (_, i) => R(2 + (i % 7) * 19.4, 28 + Math.floor(i / 7) * 24, 16, 20, [9, 17, 24].includes(i) ? 'a' : [3, 10, 16, 23, 31].includes(i) ? 'm' : 's', 3)), R(2, 158, 8, 8, 'a'), R(16, 159, 30, 6), R(60, 158, 8, 8, 'm'), R(74, 159, 30, 6)],
  'timeline-time': [R(2, 8, 66, 7, 'm'), ...[14, 22, 18, 52, 76, 40, 34, 60, 118, 96, 48, 26].map((h, i) => R(3 + i * 11.2, 154 - h, 8, h, i === 8 ? 'a' : 'm')), <path key="axis" d="M2 156 H136" className="line" />, ...[4, 48, 92].map((x) => R(x, 163, 22, 5))],
  'timeline-vehicles': [R(2, 8, 60, 7, 'm'), ...[36, 70, 104, 138].flatMap((y, i) => [R(2, y, 34, 14, 'm', 3), <path key={`v${y}`} d={`M44 ${y + 7} H136`} className="line" />, ...[[56, 70, 96, 124], [64, 110], [88, 100, 130], [76]][i].map((x) => C(x, y + 7, 5, i ? 's' : 'a'))])],
}

const PAINT = '[&_.s]:fill-(--neutral-500) [&_.m]:fill-(--neutral-300) [&_.a]:fill-(--cobalt-300) [&_.line]:fill-none [&_.line]:stroke-(--neutral-500) [&_.ring]:fill-(--cobalt-300)/20'

export function ModuleThumbnail({ type }: { type: ModuleType }) {
  return <svg viewBox="0 0 138 174" fill="none" aria-hidden data-thumbnail={type} className={`size-full ${PAINT}`}>{WIRES[type]}</svg>
}
