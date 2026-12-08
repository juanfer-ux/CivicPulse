import { useEffect, useRef, useState } from 'react'
import { CaretLeft, CaretRight, Image, VideoCamera } from '@phosphor-icons/react'
import { supabase } from '@/lib/supabase'

interface Media {
  id: string
  kind: 'photo' | 'video'
  duration_seconds: number | null
  is_placeholder: boolean
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Evidence for one incident: photos and videos. Files will arrive from the future Citizen Agent; until
 * then every row is a placeholder tile. Nothing here has been visually inspected by anyone or anything.
 */
const PROTOTYPE_PLACEHOLDERS = true
const placeholderPhotos = (incidentId: string, have: Media[]): Media[] => {
  const n = 2 + ([...incidentId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 97, 7) % 4) // 2 to 5
  return Array.from({ length: n }, (_, k) => have[k] ?? { id: `placeholder-${incidentId}-${k}`, kind: 'photo' as const, duration_seconds: null, is_placeholder: true })
}
const CAROUSEL_MAX = 6 // a report card shows at most six items (owner, 2026-11-09)
const COVER_MAX = 3

/** `carousel` (owner, 2026-11-09, the report card in the Occurrences History): 168 px tiles (Figma Opened Report, 2026-11-29; 246 from 2026-11-26) at the full width, at most six, one at a time. The strip's own scrollbar is hidden because the arrows and the dots do its job. */
export function MediaGallery({ incidentId, carousel: asStrip = false, cover = false, example }: { incidentId: string; carousel?: boolean; cover?: boolean; example?: string /* an illustrative picture for the first tile while it has no file */ }) {
  const carousel = asStrip || cover // `cover` (owner, 2026-11-27, the Overview card): the same carousel, photos only, three at most, 180 px high
  const [loaded, setLoaded] = useState<{ id: string; rows: Media[] } | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)

  useEffect(() => {
    let stale = false
    supabase
      .from('incident_media')
      .select('id, kind, duration_seconds, is_placeholder')
      .eq('incident_id', incidentId)
      .order('kind')
      .order('created_at')
      .then(({ data }) => {
        if (!stale) setLoaded({ id: incidentId, rows: (data ?? []) as Media[] })
      })
    return () => {
      stale = true
    }
  }, [incidentId])

  if (loaded?.id !== incidentId) return <div className={`${asStrip && !cover ? 'h-[182px]' : 'aspect-video'} rounded-md bg-muted/40`} aria-hidden /> // a report card reserves the carousel's height (tile, dots, note), so its opening animation ends at the right size

  const photos = loaded.rows.filter((m) => m.kind === 'photo')
  // The seed gives a report at most one placeholder photo, so the carousel would never show (owner, 2026-11-09): until real files exist, a report with fewer than two items shows two to five placeholder tiles, a number fixed by its id. Set PROTOTYPE_PLACEHOLDERS to false to show only what the database has.
  const rows = carousel && PROTOTYPE_PLACEHOLDERS && loaded.rows.length < 2 ? placeholderPhotos(incidentId, loaded.rows) : loaded.rows
  const wanted = cover ? rows.filter((m) => m.kind === 'photo') : rows
  const tiles = (wanted.length ? wanted : [null]).slice(0, cover ? COVER_MAX : carousel ? CAROUSEL_MAX : undefined)

  if (carousel) {
    const shown = tiles
    const tile = (m: Media | null, className: string, k: number) => (
      <div key={m?.id ?? 'none'} className={`relative ${cover ? 'h-[180px]' : 'h-[168px]'} rounded-md bg-(--neutral-800) text-muted-foreground ${cover ? '' : 'border border-dashed border-(--neutral-500)'} ${className}`} title={m?.is_placeholder === false ? 'File stored' : 'Placeholder: no file yet'}>
        {example && k === 0 && m?.is_placeholder !== false && <img src={example} alt="Example photo of a vehicle parked on a sidewalk, not from this report" className="size-full rounded-[inherit] object-cover" />}
        <span className={`absolute bottom-2 left-2 text-caption-medium ${example && k === 0 && m?.is_placeholder !== false ? 'rounded-sm bg-(--neutral-900)/80 px-1 text-(--fg-primary)' : ''}`}>
          {m?.kind === 'video' ? `Video${m.duration_seconds ? ` ${clock(m.duration_seconds)}` : ''}` : example && k === 0 && m?.is_placeholder !== false ? 'Example photo' : m ? `Photo ${k + 1}` : 'No file'}
        </span>
      </div>
    )
    const arrow = (dir: 1 | -1, onClick: () => void, disabled: boolean) => (
      <button type="button" aria-label={dir === 1 ? 'Next' : 'Previous'} disabled={disabled} onClick={onClick} className={`absolute top-1/2 ${dir === 1 ? 'right-1' : 'left-1'} grid size-7 -translate-y-1/2 place-items-center rounded-full bg-(--neutral-900) text-(--neutral-200) disabled:opacity-0`}>
        {dir === 1 ? <CaretRight className="size-4" /> : <CaretLeft className="size-4" />}
      </button>
    )
    const i = Math.min(at, shown.length - 1)
    // one full-width photo at a time in a snapping strip, dots under it (owner's pick, 2026-11-09; the thumbnails option was dropped)
    const go = (k: number) => strip.current?.scrollTo({ left: k * (strip.current.clientWidth + 8), behavior: 'smooth' })
    return (
      <div className="flex flex-col gap-2">
        <div className="relative">
          <div ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth + 8 || 1)))} className="flex snap-x snap-mandatory gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {shown.map((m, k) => tile(m, 'w-full shrink-0 snap-start', k))}
          </div>
          {shown.length > 1 && (
            <>
              {arrow(-1, () => go(i - 1), i === 0)}
              {arrow(1, () => go(i + 1), i >= shown.length - 1)}
            </>
          )}
        </div>
        {shown.length > 1 && (
          <div className="flex justify-center gap-1.5" aria-hidden>
            {shown.map((m, k) => (
              <span key={m?.id ?? k} className={`size-1.5 rounded-full ${k === i ? 'bg-(--neutral-100)' : 'bg-(--neutral-500)'}`} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((m) => (
          <div
            key={m?.id ?? 'none'}
            className="relative grid aspect-video place-items-center rounded-md border border-dashed bg-inset text-muted-foreground"
            title={m?.is_placeholder === false ? 'File stored' : 'Placeholder: no file yet'}
          >
            {m?.kind === 'video' ? <VideoCamera className="size-5" aria-hidden /> : <Image className="size-5" aria-hidden />}
            <span className="absolute bottom-1 left-1.5 text-caption-medium">
              {m?.kind === 'video'
                ? `Video${m.duration_seconds ? ` ${clock(m.duration_seconds)}` : ''}`
                : m
                  ? `Photo ${photos.indexOf(m) + 1}`
                  : 'No file'}
            </span>
          </div>
        ))}
      </div>
      <p className="text-meta text-muted-foreground">
        {loaded.rows.length
          ? 'Placeholder media: no files attached yet, so nothing has been visually inspected.'
          : 'No evidence attached yet.'}
      </p>
    </div>
  )
}
