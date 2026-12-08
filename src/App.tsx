import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { gsap } from 'gsap'
import { ViewportBadge } from '@/components/ViewportBadge'
import { mockChats } from '@/lib/mockChats'
import { drawsOnMap, editChat, investigationsOf, moveLastTurn, type Chat } from '@/lib/chats'
import { DEMO_ADDRESS } from '@/lib/demoScript'
import { caseLink, parseCaseLink } from '@/lib/caseLink'
import { Dashboard } from '@/components/Dashboard'
import type { Area, PlacesShown } from '@/lib/agent'
import type { PickedSolution } from '@/lib/solutions'
import { XLARGE } from '@/lib/breakpoints'
import { AGENT_FLOOR, agentDefaultFor, agentMaxFor, AgentResizer } from '@/components/AgentResizer'
import { AppHeader, CaseTitleRow } from '@/components/AppHeader'
import { InvestigatePanel, type Turn } from '@/components/InvestigatePanel'
import { ModulesProvider } from '@/components/modules/ModulesProvider'
import { useAuth } from '@/lib/auth'
import { CASE_MAP_W } from '@/lib/modules'
import { Sidebar, type SidebarIncident, type SidebarRecurrence, type SidebarSelection } from '@/components/Sidebar'

/** The agent panel's width on desktop: its maximum until the handle is dragged, then that width for this visit only (owner, 2026-11-16: nothing is saved, so every load starts at the maximum). */
const useAgentWidth = () => useState<number | null>(null)

const CASE_NARROW_DELAY = 700 // ms a case waits, with the panel still wide, before the panel glides to its narrower width

export default function App() {
  const [agentW, setAgentW] = useAgentWidth()
  const [vw, setVw] = useState(window.innerWidth)
  const [sidebarW, setSidebarW] = useState(0) // the sidebar's width right now (0 collapsed): the agent panel leaves the map at least half the viewport
  useEffect(() => {
    const on = () => {
      setVw(window.innerWidth)
      setSidebarW(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-now')) || 0)
    }
    on()
    window.addEventListener('resize', on)
    window.addEventListener('sidebar-now', on) // sent by Sidebar when it opens, closes or is resized
    return () => (window.removeEventListener('resize', on), window.removeEventListener('sidebar-now', on))
  }, [])
  const { profile } = useAuth() // the name on the byline of a module this person adds
  const [selection, setSelection] = useState<SidebarSelection | null>(null)
  const caseOpen = selection?.kind === 'recurrence' || selection?.kind === 'incident'
  const [narrow, setNarrow] = useState(false) // the panel narrows for an open case only after the case has loaded: a beat after it opens (owner, 2026-12-04); it widens again at once when the case closes
  useEffect(() => {
    if (!caseOpen) return setNarrow(false)
    const t = window.setTimeout(() => setNarrow(true), CASE_NARROW_DELAY)
    return () => window.clearTimeout(t)
  }, [caseOpen])
  const maxW = agentMaxFor(vw, sidebarW, narrow && selection?.kind === 'recurrence' ? CASE_MAP_W : 0) // 920 under 1,800 px, 1,100 up to 2,560, 1,250 from there, never so wide that the map is under 45 % of the viewport (owner, 2026-11-17) or too narrow for an open recurrence's top line (2026-11-28)
  // The agent panel's width (`--agent-w` on <main>) moves with GSAP (owner, 2026-11-13): when the window or the sidebar change what it may be, it glides to the new width (0.3 s, power2.out, the sidebar's curve); while the handle is dragged it follows the pointer at once.
  const mainRef = useRef<HTMLElement>(null)
  const instant = useRef(true)
  useEffect(() => {
    const on = () => { instant.current = true } // resizing the window moves the panel at once, no glide (owner, 2026-12-02)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const [held, setHeld] = useState<number | null>(null) // while the map is cleared the panel keeps the width it had, so the space of what stepped aside goes to the map (owner, 2026-11-29)
  const k = narrow && vw < XLARGE ? 0.85 : 1 // Extra large (2,560 px and up) keeps the panel as it is with a case open (owner, 2026-12-04) // an open case takes the panel to 85 % of its width (owner, 2026-12-02; 80 % for part of that day)
  const target = Math.min(maxW, held ?? agentW ?? Math.max(AGENT_FLOOR, Math.min(maxW, narrow && vw >= XLARGE && selection?.kind === 'recurrence' ? 900 /* owner's Figma, 2026-12-08: Extra large with a recurrence open */ : agentDefaultFor(vw)) * k)) // the automatic width is 85 % with a case open; a width the person dragged, or the one held while the map is cleared, is the visible width as it is, up to the map's room (owner, 2026-12-02). No dragged width yet: it opens at 555, 650 or 900 by desktop tier every time (owner, 2026-12-05; the 85 % of a case never goes under the 480 floor) the page loads (owner, 2026-11-17; tiers 2026-11-30)
  const targetNow = useRef(target)
  useLayoutEffect(() => {
    targetNow.current = target
  }, [target])
  useEffect(() => {
    const on = (e: Event) => setHeld((e as CustomEvent<boolean>).detail ? targetNow.current : null)
    window.addEventListener('map-clear', on) // sent by Dashboard, before the sidebar and the AI modules have moved
    return () => window.removeEventListener('map-clear', on)
  }, [])
  useLayoutEffect(() => {
    const el = mainRef.current!
    const was = parseFloat(el.style.getPropertyValue('--agent-w'))
    if (instant.current || !was || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      instant.current = false
      gsap.killTweensOf(el)
      const root = document.documentElement
      root.dataset.resizing = '' // the panel's width follows at once, so the map reads its true edge
      el.style.setProperty('--agent-w', `${target}px`)
      window.dispatchEvent(new Event('agent-w')) // the map keeps what it shows centered in the room that is left (owner, 2026-12-02)
      requestAnimationFrame(() => delete root.dataset.resizing)
      return
    }
    const root = document.documentElement
    root.dataset.resizing = '' // no CSS transition runs behind the tween (the map's chips and filters follow it every frame)
    gsap.to(el, { '--agent-w': `${target}px`, duration: narrow && caseOpen ? 0.6 : 0.3, ease: 'power2.out', overwrite: true, onUpdate: () => window.dispatchEvent(new Event('agent-w')), onComplete: () => delete root.dataset.resizing })
  }, [target]) // eslint-disable-line react-hooks/exhaustive-deps -- `narrow` only picks the glide's length
  const drag = (px: number | null) => { instant.current = px !== null; setHeld(null); setAgentW(px) }
  const [highlightIds, setHighlightIds] = useState<string[]>([])
  const [placesFor, setPlacesFor] = useState<PlacesShown | null>(null) // the recurrence whose OpenStreetMap places the person asked the agent to draw on the map (owner, 2026-11-23)
  const [solution, setSolution] = useState<PickedSolution | null>(null) // the option of the agent's three drawn on the map (owner, 2026-11-29)
  const [clearFor, setClearFor] = useState<string | null>(null) // the recurrence whose map is cleared of panels, from its cause question on (owner, 2026-11-29)
  // The map draws one of the two, never both: the places an answer lists, or a picked option.
  const showPlaces = useCallback((p: PlacesShown | null) => { setPlacesFor(p); if (p) setSolution(null) }, [])
  const showSolution = useCallback((s: PickedSolution | null) => { setSolution(s); if (s) setPlacesFor(null) }, [])
  const [areas, setAreas] = useState<Area[]>([])
  const [spots, setSpots] = useState<string[][]>([]) // the answer is about specific spots (the incident ids of each): one radius around each, no locality outlines
  const show = (ids: string[], a: Area[] = [], s: string[][] = []) => {
    setHighlightIds(ids)
    setAreas(a)
    setSpots(s)
  }
  const [focusCode, setFocusCode] = useState<number | null>(null) // a bar of the answer is under the pointer: its locality lights up on the map
  const [zoomTo, setZoomTo] = useState<{ code: number | null; n: number } | null>(null) // a bar was clicked: the map zooms to that locality (n makes a second click on the same bar count)
  // The conversations with Investigate and Ask (the sidebar's Investigations): each keeps its own questions and answers. They live in memory, like the single conversation did before.
  const [chats, setChats] = useState<Chat<Turn>[]>([{ id: 1, turns: [] }])
  const [activeId, setActiveId] = useState(1)
  const active = chats.find((c) => c.id === activeId) ?? chats[0]
  const editTurns = (id: number, edit: (t: Turn[]) => Turn[], caseOpen: boolean) => setChats((cs) => cs.map((c) => (c.id === id ? editChat(c, edit, caseOpen) : c)))
  const pick = (id: number) => {
    setChats((cs) => cs.filter((c) => c.id === id || c.turns.length)) // an empty new investigation you leave is dropped
    setActiveId(id)
    setLanding((n) => n + 1) // an investigation is just a chat: opening one closes the open recurrence or incident (owner, 2026-11-28)
    const last = chats.find((c) => c.id === id)?.turns.findLast((t) => t.result)?.result
    if (last && drawsOnMap(last)) show(last.highlightIds, last.areas, last.spots) // the map shows the answer of the last question of that conversation, if it is about where
    else show([])
  }
  const [landing, setLanding] = useState(0) // a new number closes the open recurrence or incident
  const newInvestigation = () => { freshChat(); setLanding((n) => n + 1) } // the New investigation row also closes the open recurrence or incident, so the panel shows "Welcome back"
  const freshChat = () => {
    if (active.turns.length) {
      const id = Math.max(...chats.map((c) => c.id)) + 1
      setChats((cs) => [...cs, { id, turns: [] }])
      setActiveId(id)
    }
    show([])
  }
  // Recurrences (sidebar): the plus adds one to the list; there is no page for it yet.
  const [cases, setCases] = useState<{ id: number; title: string }[]>([])
  const newCase = () => setCases((cs) => [{ id: (cs[0]?.id ?? 0) + 1, title: `New recurrence ${(cs[0]?.id ?? 0) + 1}` }, ...cs])
  const zoomArea = (code: number | null) => setZoomTo((z) => ({ code, n: (z?.n ?? 0) + 1 }))
  const [rows, setRows] = useState<{ recurrences: SidebarRecurrence[]; incidents: SidebarIncident[] }>({ recurrences: [], incidents: [] })
  const [focus, setFocus] = useState<{ kind: 'recurrence' | 'incident'; id: string; n: number } | null>(null)
  // What each conversation touched (owner, 2026-11-08): the incidents behind its answers, plus whatever was opened from the map or the menu. The sidebar lists only these.
  const [opened, setOpened] = useState<Record<number, string[]>>({}) // opened from the map or the menu, kept with the conversation that was open at the time
  useEffect(() => {
    if (selection && !(opened[active.id] ?? []).includes(selection.id)) setOpened((o) => ({ ...o, [active.id]: [...(o[active.id] ?? []), selection.id] })) // eslint-disable-line react-hooks/set-state-in-effect
  }, [selection, opened, active.id])
  // The mocked conversations for the demo (src/lib/mockChats.ts): seeded once the rows are loaded, so clicking one opens a real conversation in the agent panel.
  const [mockIds, setMockIds] = useState<Record<number, string[]>>({})
  const [mockTimes, setMockTimes] = useState<Record<number, { created: number; updated: number }>>({}) // when each mocked conversation started and last changed, for the Investigations sort
  const [loadedAt] = useState(() => Date.now()) // real conversations are newer than every mock one: loaded time + their number
  const seededWith = useRef<number | null>(null) // how many recurrences the mock conversations were built with; null = not built yet
  useEffect(() => {
    // Built as soon as the incidents are in (owner, 2026-11-17: the Incidents list waited for the slower recurrences and took very long), and built once more when the recurrences arrive, so the Recurrences list fills too.
    const n = rows.recurrences.length
    if (!rows.incidents.length || (seededWith.current !== null && (seededWith.current > 0 || n === 0))) return
    seededWith.current = n
    const mocks = mockChats(rows.recurrences, rows.incidents)
    const first = 1001
    const turnsOf = new Map(mocks.map((m, k) => [first + k, m.turns]))
    setChats((cs) => {
      const have = new Set(cs.map((c) => c.id))
      return [...cs.map((c) => (turnsOf.has(c.id) ? { ...c, turns: turnsOf.get(c.id)! } : c)), ...[...turnsOf].filter(([id]) => !have.has(id)).map(([id, turns]) => ({ id, turns }))]
    })
    setMockIds(Object.fromEntries(mocks.map((m, k) => [first + k, m.ids])))
    setMockTimes(Object.fromEntries(mocks.map((m, k) => [first + k, { created: m.created, updated: m.updated }])))
  }, [rows])
  // The sidebar always lists every conversation's items (owner, 2026-11-08: switching conversations must not change the lists); what was opened from the map belongs to the conversation that was open then.
  const idsOf = (c: { id: number; turns: Turn[] }) => [...new Set([...(mockIds[c.id] ?? []), ...(opened[c.id] ?? []), ...c.turns.flatMap((t) => t.result?.highlightIds ?? [])])]
  // A row of the sidebar opens the item on the map and its conversation in the agent panel (owner, 2026-11-08): the open conversation if it holds the item, else the newest one that does. Items no conversation holds leave the panel as it is.
  const open = (kind: 'recurrence' | 'incident') => (id: string) => {
    setFocus((f) => ({ kind, id, n: (f?.n ?? 0) + 1 })) // its conversation is chosen by the effect below (recurrences and incidents alike), for a click on the map and in the menu
  }
  // A link to the open case (owner, 2026-12-05): read once when the lists arrive, then kept in step with the selection. A link to a case that is not in the lists is dropped.
  const linkRead = useRef(false)
  const linkOpening = useRef(false) // the linked case was asked for and has not shown up in `selection` yet
  useEffect(() => {
    if (!linkRead.current) {
      const ref = parseCaseLink(location.hash)
      if (!ref) { linkRead.current = true; return }
      if (!rows.recurrences.length && !rows.incidents.length) return // the lists are not loaded yet
      linkRead.current = true
      if ((ref.kind === 'recurrence' ? rows.recurrences : rows.incidents).some((r) => r.id === ref.id)) { linkOpening.current = true; open(ref.kind)(ref.id); return }
    }
    if (selection) linkOpening.current = false
    else if (linkOpening.current) return
    const next = caseLink(selection)
    if (location.hash !== next) history.replaceState(null, '', next || location.pathname + location.search)
  }, [selection, rows]) // eslint-disable-line react-hooks/exhaustive-deps -- `open` only sets state
  // A recurrence or an incident has its own conversation: the one started while it was open; with none, the agent panel shows an empty one. An investigation never becomes a case's conversation, even if its answers mention the case (owner, 2026-11-28; before, since 2026-11-23, it did). Typing makes the case ongoing: row 1 of its list.
  const [convOf, setConvOf] = useState<Record<string, number>>({})
  const [ongoing, setOngoing] = useState<string[]>([])
  // DEMO (owner, 2026-11-28): this recurrence sits in row 1 of the Recurrences list, because the cause question has the most to say about it; one the person types on goes above it.
  const featured = rows.recurrences.find((r) => DEMO_ADDRESS.test(r.address ?? r.title))?.id
  const holderOf = (id: string) => (chats.some((c) => c.id === convOf[id]) ? convOf[id] : undefined)
  const leftCase = useRef<string | undefined>(undefined)
  useEffect(() => {
    // Closing a case, or going to another, wipes that case's conversation: reopening it starts from the beginning (owner, 2026-12-04). Last in each branch, after the new chat is made or the last turn moved out.
    const gone = leftCase.current
    leftCase.current = selection?.id
    const wipe = () => {
      const h = gone && gone !== selection?.id ? convOf[gone] : undefined
      if (h === undefined) return
      setChats((cs) => cs.filter((c) => c.id !== h))
      setConvOf((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== gone)))
    }
    setPlacesFor((p) => (p && p.problemId !== selection?.id ? null : p)) // leaving the recurrence takes its places off the map, so reopening it does not redraw them on its own // eslint-disable-line react-hooks/set-state-in-effect
    setSolution((p) => (p && p.problemId !== selection?.id ? null : p)) // eslint-disable-line react-hooks/set-state-in-effect
    setClearFor((p) => (p && p !== selection?.id ? null : p))
    if (!selection) {
      // A city-wide question asked inside a case closes it by drawing on the map: that question and its answer move to a new investigation (owner, 2026-12-01)
      if (active.onCase && highlightIds.length && active.turns.at(-1)?.result?.highlightIds.length) {
        const id = Date.now() // unique beside the counted ids
        setChats((cs) => moveLastTurn(cs, active.id, id)) // eslint-disable-line react-hooks/set-state-in-effect
        setActiveId(id) // eslint-disable-line react-hooks/set-state-in-effect
      } else if (active.onCase) freshChat() // closing a case leaves its conversation with it: the next question is a new investigation (owner, 2026-11-28)
      wipe()
      return
    }
    const h = holderOf(selection.id)
    // Only the conversation changes: `pick` would also put that conversation's last answer on the map (its incidents), and the open recurrence would turn into highlighted incidents (owner, 2026-11-24)
    if (h === undefined) { if (active.turns.length) freshChat() } else if (h !== activeId) { setChats((cs) => cs.filter((c) => c.id === h || c.turns.length)); setActiveId(h) }
    wipe()
  }, [selection?.kind, selection?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const typed = (id: number, edit: (t: Turn[]) => Turn[]) => {
    editTurns(id, edit, !!selection)
    if (selection) { const rid = selection.id; setConvOf((m) => ({ ...m, [rid]: id })); setOngoing((o) => [rid, ...o.filter((x) => x !== rid)]) }
  }
  const chatItems = [
    ...chats
      .map((c) => ({ title: c.turns[0]?.question ?? 'Opened on the map', ids: idsOf(c) }))
      .filter((c) => c.ids.length),
  ]
  const openRecurrence = selection?.kind === 'recurrence' ? rows.recurrences.find((r) => r.id === selection.id) ?? null : null
  const openIncident = selection?.kind === 'incident' ? rows.incidents.find((r) => r.id === selection.id) ?? null : null
  const [inspecting, setInspecting] = useState(false) // an incident or problem is open: the sidebar collapses (the 360 px panel overlays the map, which keeps its size; see Dashboard)

  return (
    <ModulesProvider conversation={active.id} by={profile?.full_name ?? undefined}>
    <div className="flex h-svh overflow-hidden bg-(image:--screen-gradient)">
      {import.meta.env.DEV && <ViewportBadge />}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-sm focus:bg-card focus:px-3 focus:py-2 focus:text-body-sm focus:text-foreground focus:outline focus:outline-2 focus:outline-ring">
        Skip to main content
      </a>
      {/* Flush layout (owner, 2026-10-30): no screen padding, no gaps, square panels divided by a right-side line. */}
      <Sidebar pinnedIds={new Set(Object.values(mockIds).flat())} ongoingIds={featured && !ongoing.includes(featured) ? [...ongoing, featured] : ongoing} chatItems={chatItems} recurrences={rows.recurrences} incidents={rows.incidents} onOpenRecurrence={open('recurrence')} onOpenIncident={open('incident')} selected={selection} chats={investigationsOf(chats).reverse().map((c) => ({ id: c.id, title: c.turns[0].question, ...(mockTimes[c.id] ?? { created: loadedAt + c.id, updated: loadedAt + c.id }) }))} activeId={active.id} exploring={active.turns.length === 0} onPick={pick} onNew={newInvestigation} cases={cases} onNewCase={newCase} />
      {/* The agent panel is always 30 % of the browser window width (30vw), no minimum or maximum (owner, 2026-11-08; it was clamp(550px, 38%, 680px), which kept the cards and the composer from breaking on narrow windows). */}
      <main ref={mainRef} id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col" style={{ '--map-left': `calc(var(--agent-w) + var(--panel-gap)${inspecting ? ' + 360px + var(--panel-gap)' : ''})` } as CSSProperties}>
        <AppHeader recurrence={openRecurrence} incident={openIncident} />
        <div className="relative min-h-0 flex-1"> {/* everything floating on the map is placed inside this box, so it starts under the header */}
        <AgentResizer max={maxW} onChange={drag} />
        {/* The map is always the page; the sidebar's conversations only change what the Investigate and Ask panel shows. (The Users page has no entry in the menu for now.) */}
        <div className="contents">
          <Dashboard caseTitle={<CaseTitleRow recurrence={openRecurrence} incident={openIncident} />} closeCase={landing} placesFor={placesFor} solution={solution} clearFor={clearFor} highlightIds={highlightIds} areas={areas} spots={spots} focusCode={focusCode} zoomTo={zoomTo} onZoomLocality={zoomArea} onClearHighlight={() => show([])} onInspect={setInspecting} focus={focus} onRows={setRows} onSelection={setSelection}>
            <div className="contents">
              <InvestigatePanel placesFor={placesFor} onPlaces={showPlaces} solution={solution} onSolution={showSolution} onClearMap={setClearFor} chatId={active.id} turns={active.turns} onTurns={typed} onHighlight={show} highlightIds={highlightIds} onFocusArea={setFocusCode} onZoomArea={zoomArea} recurrenceId={selection?.kind === 'recurrence' ? selection.id : null} recurrence={openRecurrence} incident={openIncident} emptyFor={selection?.kind ?? null} onOpenRecurrence={open('recurrence')} />
            </div>
          </Dashboard>
        </div>
        </div>
      </main>
    </div>
    </ModulesProvider>
  )
}
