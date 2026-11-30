/** A Stat Card's graph: reports in the 30 days up to five moments, a week and a half apart, ending at `end` (the newest report; the data is a fixed set, not live), oldest first. The first point is the 30 days before and the last the last 30 days, the two counts `trendOf` compares, so the line ends higher than it starts exactly when the arrow can point up (owner, 2026-11-30: five separate 12-day counts could fall while the arrow said "above"). */
export function rolling30(times: number[], end: number, points = 5): number[] {
  const DAY = 86_400_000
  return Array.from({ length: points }, (_, i) => {
    const back = ((points - 1 - i) * 30) / (points - 1)
    return times.filter((t) => { const age = (end - t) / DAY - back; return age >= 0 && age < 30 }).length
  })
}

/** The graph's points in a w x h box (owner, 2026-11-20: the line fills the box like Figma's Vector 1, its lowest point on the bottom edge and its peak on the top, 1 px in each way for the 2 px stroke; it used to put a zero at the bottom, so a series that never reaches zero floated above it) and the index of the peak (the last one wins a tie, it is the newest). A flat series sits at the bottom. */
export function sparkPoints(series: number[], w: number, h: number) {
  const min = Math.min(...series)
  const max = Math.max(...series)
  // The box stands for at least half of the peak, so a change of one report in 26 stays nearly flat, in the middle (owner, 2026-11-30: "about usual" looked like a steep fall).
  const span = Math.max(max - min, max / 2)
  const lo = min - (span - (max - min)) / 2
  const pts = series.map((v, i) => [(i / Math.max(1, series.length - 1)) * w, span ? h - 1 - ((v - lo) / span) * (h - 2) : h - 1] as const)
  return { pts, peak: series.lastIndexOf(Math.max(...series)) }
}

/** A smooth SVG path through the points, the same curve as recharts `type="monotone"` (d3's curveMonotoneX: it never overshoots, so a peak stays a peak but without a sharp corner; owner, 2026-11-24). */
export function smoothPath(pts: readonly (readonly [number, number])[]): string {
  const n = pts.length
  if (n < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  const dx = (i: number) => pts[i + 1][0] - pts[i][0]
  const sl = (i: number) => (dx(i) === 0 ? 0 : (pts[i + 1][1] - pts[i][1]) / dx(i)) // slope of segment i
  const t = pts.map((_, i) => {
    if (i === 0) return sl(0)
    if (i === n - 1) return sl(n - 2)
    const a = sl(i - 1)
    const b = sl(i)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b) // harmonic mean: flat at every local peak, so no overshoot
  })
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx(i) / 3
    d += `C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`
  }
  return d
}
