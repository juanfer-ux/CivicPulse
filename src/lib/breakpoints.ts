/** The desktop tiers (owner, 2026-11-30): Standard from 1,440 (the `desk:` variant in index.css), Large from LARGE, Extra large from XLARGE. */
export const LARGE = 1800
export const XLARGE = 2560

/** A Stat Card is never narrower than this in a row of four (owner's Figma, 2026-11-30). */
export const STAT_MIN_W = 190
/** The Stat Cards follow the width of the map column they sit in, not the window: four to a row once four of at least STAT_MIN_W fit with 12 px between them (796; 900 until 2026-11-30), else two; six from 1,600. */
export const statColumns = (columnW: number) => (columnW >= 1600 ? 6 : columnW >= 4 * STAT_MIN_W + 3 * 12 ? 4 : 2)
