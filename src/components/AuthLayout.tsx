import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pause, Play } from '@phosphor-icons/react'
import authImage from '@/assets/auth-aura-still.jpg'
import authVideo from '@/assets/auth-aura.mp4'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/** Value proposition next to the card on desktop (Figma Auth_Image container). The picture is the looping src/assets/auth-aura.mp4 over its own first frame, src/assets/auth-aura-still.jpg (shown before it loads and for reduced motion), at every screen width: re-export the still when the video changes (decision 0021). */
const HEADLINE = 'Street incidents,\nturned into decisions.'
const SUBTITLE = 'AI agents connect scattered incidents into patterns and recommend an intervention, with the evidence behind it.'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

/** Page shared by Sign in and Set up your account (Figma: Auth Panel + Auth_Image container). Children go inside the centered Auth Card; `footer` is the small line under the card on desktop (sign in only in Figma). */
export function AuthLayout({ children, footer }: { children: ReactNode; footer?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  // Never autoplays when the system asks for reduced motion.
  const [playing, setPlaying] = useState(() => !window.matchMedia(REDUCED_MOTION).matches)
  const toggle = () => (video.current?.paused ? video.current.play() : video.current?.pause())
  // iPhone Low Power Mode blocks autoplay: keep the still and let the button say Play.
  // The video's `src` is set here, after first paint, rather than in the markup, so the browser
  // fetches the sign-in form's own CSS/fonts first instead of racing them against a 1.6 MB video
  // on the one page every visitor loads first.
  useEffect(() => {
    if (!video.current) return
    video.current.src = authVideo
    if (!window.matchMedia(REDUCED_MOTION).matches) video.current.play().catch(() => setPlaying(false))
  }, [])
  const pauseButton = (className: string) => (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={playing ? 'Pause background animation' : 'Play background animation'} className={cn('absolute text-muted-foreground', className)}>
      {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
    </Button>
  )

  return (
    <main className={cn('relative isolate flex min-h-svh flex-col items-center justify-center gap-4 bg-[radial-gradient(circle_farthest-corner_at_0%_0%,var(--neutral-700)_0%,#000_115%)] px-4 desk:flex-row desk:gap-0 desk:p-10', 'py-4')}>
      <img src={authImage} alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover object-top" />
      <video
        ref={video}
        poster={authImage}
        autoPlay={playing}
        loop
        muted
        playsInline
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 -z-10 size-full object-cover object-top"
      />
      {/* TRY (owner, 2026-12-05): the Sign in gradient (Figma's frame fill: neutral-700 at 0 % straight to black at 115 %, no middle stop, from the top-left corner; the page background below uses the same, the shared `--screen-gradient` is unchanged) above the video, to see how it looks. At 65 % opacity (`opacity-65`, change the number to taste) so the video shows through; delete this line to go back. */}
      <div aria-hidden className="absolute inset-0 -z-[5] bg-[radial-gradient(circle_farthest-corner_at_0%_0%,var(--neutral-700)_0%,#000_115%)] opacity-65" />
      {/* The form comes first in the page order (keyboard and screen readers reach it first); `order` puts the picture column back on the left on desktop. */}
      <div className={cn('relative flex w-full max-w-[640px] flex-col items-center overflow-hidden rounded-xl py-6 desk:order-2 desk:min-w-[450px] desk:flex-1 desk:self-stretch desk:bg-background/25 desk:px-4 desk:py-8 desk:backdrop-blur-[12px]')}>
        <Card className="w-full max-w-[460px] flex-1 justify-center gap-0 border-0 bg-transparent">{children}</Card>
        {footer && <p className="hidden text-center text-caption-medium text-closed desk:block">{footer}</p>}
        {/* Figma Star on Sign in (owner's Figma, 2026-12-05): it now lives INSIDE the Auth Panel, which clips it. The same 917 px star as the New Investigation landing (turned 180 degrees, neutral-900 0 % / #3c6fdd 28.7 % / indigo-500 57.4 %, 20 % opacity (owner, 2026-12-07; cobalt, orange and yellow at 15 % before), blur 70), its box 473.5 px left of the panel and 380 px above its top (-41.3 % of the 920 px panel, Figma's vertical constraint is scale; owner moved it and set 15 % opacity, 2026-12-06), so only its lower right arms show inside the panel. Still, no animation. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          <svg viewBox="0 0 502 502" className="absolute -left-[473.5px] -top-[41.3%] size-[917px] rotate-180 opacity-20 blur-[70px]">
            <defs>
              <linearGradient id="auth-star" x1="0.144" y1="0.061" x2="0.849" y2="0.909">
                <stop offset="0" stopColor="var(--neutral-900)" />
                <stop offset="0.287" stopColor="#3c6fdd" />
                <stop offset="0.574" stopColor="var(--indigo-500)" />
              </linearGradient>
            </defs>
            <path fill="url(#auth-star)" d="M 0 0 L 70.65 41.67 C 181.92 107.31 320.07 107.31 431.34 41.67 L 502 0 L 460.32 70.65 C 394.68 181.92 394.68 320.07 460.32 431.34 L 502 502 L 431.34 460.32 C 320.07 394.68 181.92 394.68 70.65 460.32 L 0 502 L 41.67 431.34 C 107.31 320.07 107.31 181.92 41.67 70.65 L 0 0 Z" />
          </svg>
        </div>
      </div>
      <section className="relative hidden min-w-[850px] flex-1 flex-col justify-between self-stretch p-0.5 desk:order-1 desk:flex">
        <Logo />
        <div className="flex max-w-[740px] flex-col gap-8 px-2.5 py-8">
          <p className="whitespace-pre-line font-display text-display-lg text-muted-foreground">{HEADLINE}</p>
          <p className="text-title-regular text-muted-foreground">{SUBTITLE}</p>
        </div>
        {pauseButton('right-0.5 bottom-0.5')}
      </section>
      {pauseButton('top-1 right-1 desk:hidden')}
    </main>
  )
}
