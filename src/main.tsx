import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { IconContext } from '@phosphor-icons/react'
import './index.css'
import { AuthGate } from '@/components/AuthGate'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AuthProvider } from '@/lib/auth'

// The signed-in app (map, GSAP, the rest) only loads once AuthGate actually renders it, so a
// signed-out visitor's first load — everyone's first load — never pays for it. Same for the two
// dev-only galleries: loaded only when their hash route is opened.
// Font smoothing links (owner, 2026-11-05): /?smoothing=auto|none|antialiased|subpixel-antialiased sets -webkit-font-smoothing on the page, so each option can be compared from its own link. Anything else is ignored. The CSS default (`auto`) applies without the parameter.
const smoothing = new URLSearchParams(location.search).get('smoothing')
if (smoothing && ['auto', 'none', 'antialiased', 'subpixel-antialiased'].includes(smoothing)) document.documentElement.style.setProperty('-webkit-font-smoothing', smoothing)

const CategoryIconGallery = lazy(() => import('@/components/CategoryIconGallery').then((m) => ({ default: m.CategoryIconGallery })))
const CategoryIconFamiliesGallery = lazy(() => import('@/components/CategoryIconFamiliesGallery').then((m) => ({ default: m.CategoryIconFamiliesGallery })))
const categoryFamilies = location.hash === '#category-families' // other duotone icon families for the category cards
const CoolIconsGallery = lazy(() => import('@/components/CategoryFamilyGallery').then((m) => ({ default: m.CoolIconsGallery })))
const LucideExtendedGallery = lazy(() => import('@/components/CategoryFamilyGallery').then((m) => ({ default: m.LucideExtendedGallery })))
const categoryCool = location.hash === '#category-coolicons' // one duotone family for the category cards: Coolicons
const categoryLucide = location.hash === '#category-lucide' // one duotone family for the category cards: Lucide Extended
const PhosphorGallery = lazy(() => import('@/components/PhosphorGallery').then((m) => ({ default: m.PhosphorGallery })))
const phosphor = location.hash === '#phosphor' // every Phosphor icon, searchable
const FiltersPanelGallery = lazy(() => import('@/components/FiltersPanelGallery').then((m) => ({ default: m.FiltersPanelGallery })))
const WarningHeightGallery = lazy(() => import('@/components/WarningHeightGallery').then((m) => ({ default: m.WarningHeightGallery })))
const warningGallery = location.hash === '#warning-gallery' // heights of the floating warning
const DumpingModelsGallery = lazy(() => import('@/components/DumpingModelsGallery').then((m) => ({ default: m.DumpingModelsGallery })))
const dumpingModels = location.hash === '#dumping-models' // the candidate 3D models for dumping, each in context
const ModuleStripQuiz = lazy(() => import('@/components/ModuleStripQuiz').then((m) => ({ default: m.ModuleStripQuiz })))
const moduleQuiz = location.hash === '#module-quiz' // the owner picks strip layouts
const CaseExitGallery = lazy(() => import('@/components/CaseExitGallery').then((m) => ({ default: m.CaseExitGallery })))
const caseExit = location.hash === '#case-exit' // the button that leaves a case
const ModuleStripGallery = lazy(() => import('@/components/ModuleStripGallery').then((m) => ({ default: m.ModuleStripGallery })))
const moduleStrip = location.hash === '#module-strip' // column content docked in the bottom strip
const ModulePreviewGallery = lazy(() => import('@/components/ModulePreviewGallery').then((m) => ({ default: m.ModulePreviewGallery })))
const modulePreviews = location.hash === '#module-previews' // where a shelf module shows its preview
const ModuleAuthorsGallery = lazy(() => import('@/components/ModuleAuthorsGallery').then((m) => ({ default: m.ModuleAuthorsGallery })))
const moduleAuthors = location.hash === '#module-authors' // who made a module, on the shelf's cards
const ModuleIdeasGallery = lazy(() => import('@/components/ModuleIdeasGallery').then((m) => ({ default: m.ModuleIdeasGallery })))
const moduleIdeas = location.hash === '#module-ideas' // ways My AI modules could show on the map
const ChartSidebarGallery = lazy(() => import('@/components/ChartSidebarGallery').then((m) => ({ default: m.ChartSidebarGallery })))
const chartSidebar = location.hash === '#chart-sidebar' // the Chart Sidebar of the landing, made-up numbers
const filtersPanel = location.hash === '#filters-panel' // the Filters side panel
const categoryIcons = location.hash === '#category-icons' // duotone icons for the category cards of the agent panel
const ConnectorGallery = lazy(() => import('@/components/ConnectorGallery').then((m) => ({ default: m.ConnectorGallery })))
const connectors = location.hash === '#connectors' // lines from an answer's places to the recurrence
const SolutionsGallery = lazy(() => import('@/components/SolutionsGallery').then((m) => ({ default: m.SolutionsGallery })))
const solutions = location.hash === '#solutions' // the three draft solutions drawn on the demo street
const CaseGallery = lazy(() => import('@/components/CaseGallery').then((m) => ({ default: m.CaseGallery })))
const caseGallery = location.hash === '#case' // the case the operator approves and sends
const SolutionsChatGallery = lazy(() => import('@/components/SolutionsChatGallery').then((m) => ({ default: m.SolutionsChatGallery })))
const solutionsChat = location.hash === '#solutions-chat' // the same three options inside the agent's conversation
const PlaceBlocksGallery = lazy(() => import('@/components/PlaceBlocksGallery').then((m) => ({ default: m.PlaceBlocksGallery })))
const placeBlocks = location.hash === '#place-blocks' // the block under an OSM place's stem in 16 tones and shadings
const OverviewIconGallery = lazy(() => import('@/components/OverviewIconGallery').then((m) => ({ default: m.OverviewIconGallery })))
const overviewIcons = location.hash === '#overview-icons' // icon options for the Reported and Vehicle rows of the Incident Overview
const App = lazy(() => import('./App.tsx'))
const Gallery = lazy(() => import('@/components/Gallery').then((m) => ({ default: m.Gallery })))
const ChartGallery = lazy(() => import('@/components/ChartGallery').then((m) => ({ default: m.ChartGallery })))
const ScrollGallery = lazy(() => import('@/components/ScrollGallery').then((m) => ({ default: m.ScrollGallery })))
const GlowGallery = lazy(() => import('@/components/GlowGallery').then((m) => ({ default: m.GlowGallery })))
const LocalityGallery = lazy(() => import('@/components/LocalityGallery').then((m) => ({ default: m.LocalityGallery })))
const HistoryGallery = lazy(() => import('@/components/HistoryGallery').then((m) => ({ default: m.HistoryGallery })))
const SidebarListGallery = lazy(() => import('@/components/SidebarListGallery').then((m) => ({ default: m.SidebarListGallery })))
const NotesGallery = lazy(() => import('@/components/NotesGallery').then((m) => ({ default: m.NotesGallery })))
const AgentCollapseGallery = lazy(() => import('@/components/AgentCollapseGallery').then((m) => ({ default: m.AgentCollapseGallery })))
const DockZonesGallery = lazy(() => import('@/components/DockZonesGallery').then((m) => ({ default: m.DockZonesGallery })))
const ModuleOptionGallery = lazy(() => import('@/components/ModuleOptionGallery').then((m) => ({ default: m.ModuleOptionGallery })))
const ModulesGallery = lazy(() => import('@/components/ModulesGallery').then((m) => ({ default: m.ModulesGallery })))
const ModulesAddedPreview = lazy(() => import('@/components/ModulesAddedPreview').then((m) => ({ default: m.ModulesAddedPreview })))
const PhotoCarouselGallery = lazy(() => import('@/components/PhotoCarouselGallery').then((m) => ({ default: m.PhotoCarouselGallery })))
const ReportExpandGallery = lazy(() => import('@/components/ReportExpandGallery').then((m) => ({ default: m.ReportExpandGallery })))
const HeaderGallery = lazy(() => import('@/components/HeaderGallery').then((m) => ({ default: m.HeaderGallery })))
const TimelineOptionsGallery = lazy(() => import('@/components/TimelineOptionsGallery').then((m) => ({ default: m.TimelineOptionsGallery })))
const OverviewChartGallery = lazy(() => import('@/components/OverviewChartGallery').then((m) => ({ default: m.OverviewChartGallery })))
const TimelineGallery = lazy(() => import('@/components/TimelineGallery').then((m) => ({ default: m.TimelineGallery })))

// The gallery has no data, so it skips sign-in: open /#components.
// Native scrollbars show only while their area scrolls (owner, 2026-11-15): mark the scrolling element for 0.6 s after each scroll event; index.css reads data-scrolling. Scroll events do not bubble, so listen in the capture phase.
const scrollTimers = new WeakMap<Element, number>()
document.addEventListener('scroll', (e) => {
  const el = e.target instanceof Element ? e.target : document.documentElement
  el.setAttribute('data-scrolling', '')
  clearTimeout(scrollTimers.get(el))
  scrollTimers.set(el, window.setTimeout(() => el.removeAttribute('data-scrolling'), 600))
}, { capture: true, passive: true })

const gallery = location.hash === '#components'
const charts = location.hash === '#charts' // chart options for the agent's answers
const scroll = location.hash === '#scroll' // scrollbar styles on the shadcn ScrollArea
const glow = location.hash === '#glow' // glow options for the map's outlines, markers and dots
const locality = location.hash === '#locality' // locality outlines for the Stat Card
const history = location.hash === '#history' // the rows of the occurrences history as three columns
const sidebarLists = location.hash === '#sidebar' // ways to keep the sidebar's Recurrences and Incidents lists short
const notes = location.hash === '#notes' // ways to show the notes under an agent answer as rows
const agentCollapse = location.hash === '#agent-collapse' // ways to collapse the agent panel and bring it back
const dockZones = location.hash === '#dock-zones' // docking zones of different ratios and places
const moduleOptions = location.hash === '#module-options' // where the modules' apply-and-pin option lives
const modules = location.hash === '#modules' // agent-offered modules, the dock and the Modules library
const modulesAdded = location.hash.startsWith('#modules-added') // options for the moment a module is added to my AI modules (owner, 2026-12-03)
const photoCarousel = location.hash === '#photo-carousel' // ways to show a report's photos in its open card
const reportExpand = location.hash === '#report-expand' // opening a report from the map inside the recurrence
const header = location.hash === '#header' // ways to lay out the Recurrence Panel as a wide header
const timeline = location.hash === '#timeline' // ways to show a problem's history as a timeline
const timelineOptions = location.hash === '#timeline-options' // ways to show a recurrence's history, with the demo data
const overviewChart = location.hash === '#overview-chart' // a chart of reports over time for the recurrence overview

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Every Phosphor icon is the regular weight (owner, 2026-11-25; bold from 2026-10-30) unless it asks for another (fill, duotone). */}
    <IconContext.Provider value={{ weight: 'regular' }}>
      <ErrorBoundary>
        {caseExit ? <Suspense fallback={null}><CaseExitGallery /></Suspense> : moduleQuiz ? <Suspense fallback={null}><ModuleStripQuiz /></Suspense> : moduleStrip ? <Suspense fallback={null}><ModuleStripGallery /></Suspense> : modulePreviews ? <Suspense fallback={null}><ModulePreviewGallery /></Suspense> : moduleAuthors ? <Suspense fallback={null}><ModuleAuthorsGallery /></Suspense> : moduleIdeas ? <Suspense fallback={null}><ModuleIdeasGallery /></Suspense> : chartSidebar ? <Suspense fallback={null}><ChartSidebarGallery /></Suspense> : caseGallery ? <Suspense fallback={null}><CaseGallery /></Suspense> : solutionsChat ? <Suspense fallback={null}><SolutionsChatGallery /></Suspense> : solutions ? <Suspense fallback={null}><SolutionsGallery /></Suspense> : connectors ? <Suspense fallback={null}><ConnectorGallery /></Suspense> : dumpingModels ? <Suspense fallback={null}><DumpingModelsGallery /></Suspense> : warningGallery ? <Suspense fallback={null}><WarningHeightGallery /></Suspense> : filtersPanel ? (
          <Suspense fallback={null}>
            <FiltersPanelGallery />
          </Suspense>
        ) : phosphor ? (
          <Suspense fallback={null}>
            <PhosphorGallery />
          </Suspense>
        ) : categoryCool ? (
          <Suspense fallback={null}>
            <CoolIconsGallery />
          </Suspense>
        ) : categoryLucide ? (
          <Suspense fallback={null}>
            <LucideExtendedGallery />
          </Suspense>
        ) : categoryFamilies ? (
          <Suspense fallback={null}>
            <CategoryIconFamiliesGallery />
          </Suspense>
        ) : overviewIcons ? (
          <Suspense fallback={null}>
            <OverviewIconGallery />
          </Suspense>
        ) : categoryIcons ? (
          <Suspense fallback={null}>
            <CategoryIconGallery />
          </Suspense>
        ) : dockZones ? (
          <Suspense fallback={null}>
            <DockZonesGallery />
          </Suspense>
        ) : moduleOptions ? (
          <Suspense fallback={null}>
            <ModuleOptionGallery />
          </Suspense>
        ) : modulesAdded ? (
          <Suspense fallback={null}>
            <ModulesAddedPreview />
          </Suspense>
        ) : modules ? (
          <Suspense fallback={null}>
            <ModulesGallery />
          </Suspense>
        ) : photoCarousel ? (
          <Suspense fallback={null}>
            <PhotoCarouselGallery />
          </Suspense>
        ) : reportExpand ? (
          <Suspense fallback={null}>
            <ReportExpandGallery />
          </Suspense>
        ) : agentCollapse ? (
          <Suspense fallback={null}>
            <AgentCollapseGallery />
          </Suspense>
        ) : header ? (
          <Suspense fallback={null}>
            <HeaderGallery />
          </Suspense>
        ) : notes ? (
          <Suspense fallback={null}>
            <NotesGallery />
          </Suspense>
        ) : sidebarLists ? (
          <Suspense fallback={null}>
            <SidebarListGallery />
          </Suspense>
        ) : history ? (
          <Suspense fallback={null}>
            <HistoryGallery />
          </Suspense>
        ) : locality ? (
          <Suspense fallback={null}>
            <LocalityGallery />
          </Suspense>
        ) : glow ? (
          <Suspense fallback={null}>
            <GlowGallery />
          </Suspense>
        ) : scroll ? (
          <Suspense fallback={null}>
            <ScrollGallery />
          </Suspense>
        ) : placeBlocks ? (
          <Suspense fallback={null}>
            <PlaceBlocksGallery />
          </Suspense>
        ) : overviewChart ? (
          <Suspense fallback={null}>
            <OverviewChartGallery />
          </Suspense>
        ) : timelineOptions ? (
          <Suspense fallback={null}>
            <TimelineOptionsGallery />
          </Suspense>
        ) : timeline ? (
          <Suspense fallback={null}>
            <TimelineGallery />
          </Suspense>
        ) : charts ? (
          <Suspense fallback={null}>
            <ChartGallery />
          </Suspense>
        ) : gallery ? (
          <Suspense fallback={null}>
            <Gallery />
          </Suspense>
        ) : (
          <AuthProvider>
            <AuthGate>
              <App />
            </AuthGate>
          </AuthProvider>
        )}
      </ErrorBoundary>
    </IconContext.Provider>
  </StrictMode>,
)
